import fs from 'node:fs';
import { ActorNotesFileSchema, CollectibleEntrySchema, isValidAssetOutput } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { ROOMS } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
import { superMarioRpgExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { GraphicsStore, paintRoom, SQUARE_PX } from './graphics.js';
import { groundOf } from './ground.js';
import { placeOf, type Mark } from './marks.js';
import { MOVES_OF } from './moves.js';
import { PLACES } from './places.js';
import { goalSpot } from './room-pins.js';
import { floorsOf, roomOf, thingsOf, waysOf } from './rooms.js';
import { marksSetBy } from './scripts.js';
import { SIDES } from './side-quests.js';
import { STEPS } from './steps.js';
import { nameAt, thingNameOf } from './text.js';
import { THING_NAMES } from './things.js';
import { leadsOf } from './scripts.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SMRPG_ROM;
/* hundreds of rooms are drawn: no time budget is under test */
const ALL_MS = 600_000;

/* by the cartridge's own addresses: 15 letters for each move, and who learns what from level 2 on */
const ROM_AT = { spellNames: 0xfa137f, learned: 0xfa42f5 };

/* the last one is empty, and runs on into what is no script */
const EVENTS = 4095;

const HEADER_AT = 0x7fc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0x7fdb;
const CHECKSUM_AT = 0x7fde;
/* the last two have no end in the lists */
const LISTED = ROOMS - 2;
/* two with no way in or out, and nothing drawn */
const EMPTY = [50, 293];

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));

describe.runIf(ROM)('the real cartridge', () => {
    it('SMRPG-01: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('SMRPG-02: every list of every room is whole, and leads to rooms there are', () => {
        const rom = new Cartridge(read(), hirom);
        for (let room = 0; room < LISTED; room++) {
            const { left, top, right, bottom } = roomOf(rom, room);
            expect(left <= right && top <= bottom).toBe(true);
            thingsOf(rom, room);
            const leads = floorsOf(rom, room).flatMap(({ event }) => leadsOf(rom, event));
            for (const { to } of [...waysOf(rom, room), ...leads])
                expect(to.number).toBeLessThan(to.kind === 'room' ? LISTED : 0x100);
        }
    });

    it(
        'SMRPG-02: every room of the game draws, but two that nothing leads to',
        () => {
            const rom = new Cartridge(read(), hirom);
            const store = new GraphicsStore(rom);
            const empty = Array.from({ length: LISTED }, (_, n) => roomOf(rom, n)).filter(
                room => !paintRoom(store.of(room), room).drawn.includes(1),
            );
            expect(empty.map(({ number }) => number)).toEqual(EMPTY);
        },
        ALL_MS,
    );

    it('SMRPG-04: a spot is as high as the ground there, by the cartridge itself', () => {
        const rom = new Cartridge(read(), hirom);
        const store = new GraphicsStore(rom);
        /* where every way of the game sets him down, but for those on level 0, which tell nothing */
        const heights = Array.from({ length: LISTED }, (_, n) => waysOf(rom, n))
            .flat()
            .flatMap(({ to, arrives }) => {
                if (to.kind !== 'room' || !arrives || arrives.level === 0) return [];
                const cells = groundOf(rom, store, store.of(roomOf(rom, to.number)), [arrives]);
                const cell = cells.find(({ column, row }) => column === arrives.x && row === arrives.y);
                return cell?.kind === 'ground' ? [cell.floors.includes(arrives.level)] : [];
            });
        expect(heights.length).toBeGreaterThan(50);
        expect(heights.filter(isThere => isThere).length / heights.length).toBeGreaterThan(0.8);
    }, ALL_MS);

    it(
        'SMRPG-04: every place builds, with every mark on or beside its picture',
        () => {
            const file = fileOf(read());
            for (const { id } of PLACES) {
                const outputs = superMarioRpgExtractor().buildAsset(id, [file]);
                expect(outputs.filter(o => !isValidAssetOutput(o))).toEqual([]);
                const place = outputs.find(o => o.kind === 'location');
                if (place?.kind !== 'location') throw new Error('no place');
                for (const { affine, viewBox, landmarks, name } of need(place.location.map, 'a map')
                    .layers)
                    for (const { label, world } of landmarks) {
                        const [wide, high] = need(viewBox, 'a size');
                        const [x, y] = [world[0] + affine[2], -world[2] + affine[5]];
                        const isThere =
                            x >= -SQUARE_PX &&
                            y >= -SQUARE_PX &&
                            x <= wide + SQUARE_PX &&
                            y <= high + SQUARE_PX;
                        expect([name, label, isThere]).toEqual([name, label, true]);
                    }
            }
        },
        ALL_MS,
    );

    it('SMRPG-27: every step and side quest has its own spot in its own room', () => {
        const rom = new Cartridge(read(), hirom);
        for (const { id, room, event } of [...STEPS, ...SIDES]) {
            if (event !== undefined) expect(goalSpot(rom, { room, event }), id).toBeDefined();
        }
    });

    it('SMRPG-28: no scene ends a step and one after it, but where the later one is played', () => {
        const rom = new Cartridge(read(), hirom);
        /* these mark an earlier step again, and end none after the one they belong to */
        const PLAYED_AT = new Map<number, string>([
            [375, 'step-advice'],
            [1809, 'step-cliff'],
            [3320, 'step-volcano'],
        ]);
        /* the makers' own: nobody starts it */
        const NEVER_PLAYED = 1536;
        const stepsOf = (event: number): string[] => {
            const marks = marksSetBy(rom, event);
            const isAmong = (mark: Mark): boolean => {
                const { index, mask } = placeOf(mark);
                return marks.some(m => m.index === index && m.mask === mask);
            };
            return STEPS.filter(({ over }) => over.some(isAmong)).map(({ id }) => id);
        };
        const several = Array.from({ length: EVENTS }, (_, event) => ({ event, ends: stepsOf(event) }))
            .filter(
                ({ event, ends }) =>
                    event !== NEVER_PLAYED &&
                    ends.length > 1 &&
                    ends.at(-1) !== PLAYED_AT.get(event),
            );
        expect(several).toEqual([]);
        /* and each is set by some scene */
        const set = new Set(
            Array.from({ length: EVENTS }, (_, event) => stepsOf(event)).flat(),
        );
        expect(STEPS.filter(s => s.over.length > 0 && !set.has(s.id)).map(s => s.id)).toEqual([]);
    });

    it('SMRPG-24: every enemy named is one the game uses, and everything has a line of its own', () => {
        const json = (id: string): string => {
            const [output] = superMarioRpgExtractor().buildAsset(id, [fileOf(read())]);
            return output?.kind === 'notes' ? output.json : 'null';
        };
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(json('enemies')));
        const foes = Object.values(actors);
        expect(foes.length).toBeGreaterThan(150);
        /* those nobody made use of have 10 HP and give nothing */
        const bare = foes.filter(f => (f.hp ?? 0) === 10 && !f.weakTo && !f.drops);
        expect(bare.map(f => f.name)).toEqual(['Terrapin', 'Eggbert', 'Hangin’ Shy']);
        expect(foes.filter(f => /[^A-Za-z0-9 ’.,()-]/.test(f.name ?? '?')).map(f => f.name)).toEqual([]);
        const Lists = z.object({
            things: z.array(CollectibleEntrySchema),
            moves: z.array(CollectibleEntrySchema),
        });
        const { things, moves } = Lists.parse(JSON.parse(json('lists')));
        expect(things.filter(t => !t.reward).map(t => t.name)).toEqual(['S’Crow Bomb']);
        expect(moves.filter(m => !/^\d+ FP\. \S/.test(typeof m.reward === 'string' ? m.reward : ''))).toEqual([]);
        expect(moves).toHaveLength(27);
    });

    it('SMRPG-24: things and moves are called what the cartridge calls them', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (text: string): string => text.replaceAll(/[^A-Za-z0-9]/g, '');
        /* two that share a name with another thing have one of ours */
        const OURS = ['Lucky Hammer', 'Full Beetle Box', 'Odd Mushroom'];
        for (const [number, name] of THING_NAMES)
            if (!OURS.includes(name)) expect(plain(thingNameOf(rom, number))).toBe(plain(name));
        for (const { number, name } of MOVES_OF.flat())
            expect(nameAt(rom, ROM_AT.spellNames + number * 15 + 1, 14)).toBe(name);
    });

    it('SMRPG-23: each move is learned at the level the cartridge says', () => {
        const rom = new Cartridge(read(), hirom);
        for (const [who, moves] of MOVES_OF.entries()) {
            const learned = Array.from({ length: 29 }, (_, i) => ({
                level: i + 2,
                move: rom.byte(ROM_AT.learned + i * 5 + who),
            })).filter(({ move }) => move !== 0xff);
            expect(
                moves.flatMap(({ number, level }) =>
                    level === undefined ? [] : [{ level, move: number }],
                ),
            ).toEqual(learned);
        }
    });
});
