import fs from 'node:fs';
import { ActorNotesFileSchema, Bytes, CollectibleEntrySchema, createEvaluationContext, evaluate, isValidAssetOutput } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { ROM as AT, ROOMS } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
import { superMarioRpgExtractor } from './extractor.js';
import { FIGHTS_AT_A_TOUCH, foeAt, FOE_SPRITES } from './around.js';
import { FOE_NAMES } from './foe-names.js';
import { BOSS_FOES, BOSSES, MET_IN, TOLD_FOES, VAULT_PASSED } from './foe-places.js';
import { foeName, TOLD } from './foes.js';
import { US_BUILD } from './game-id.js';
import { GraphicsStore, paintRoom, SQUARE_PX } from './graphics.js';
import { groundOf } from './ground.js';
import { placeOf, type Mark } from './marks.js';
import { MOVES_OF } from './moves.js';
import { pack } from './pack.js';
import { foesOfPack } from './packs.js';
import { NAMED_PEOPLE, PEOPLE_SPRITES, personName } from './people.js';
import { BOSS_LOOKS } from './boss-pins.js';
import { CAST_LOOKS } from './manual.js';
import { AT as AT_SCREEN, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { onScreenPicture } from './on-screen-picture.js';
import { lookId, looksOf, OF_STEP, TAB_ICONS } from './looks.js';
import { floorWith, PLACES } from './places.js';
import { goalSpot } from './room-pins.js';
import { floorsOf, roomOf, thingsOf, waysOf } from './rooms.js';
import { firstChestOf } from './rooms.js';
import { chestsEmptiedBy, hiddenThingOf, isHiddenChest, leadsOf, marksSetBy, ordersOf, type StoryMark } from './scripts.js';
import { CHESTS } from './chest-numbers.js';
import { LIKE_A_CHEST, thingHeldBy } from './held-by.js';
import { FROM_SIDES, ON_FOES, whereOf } from './item-guide.js';
import { CARRIED_BYTES, readCarried } from './carried.js';
import { LEVELS_AT, nextLevel } from './levels.js';
import { ONCE, SELLERS, SHOPS, STANDS, STOCKS, type StandPin } from './shops.js';
import { pinsOf, TICKED_BY } from './room-pins.js';
import {
    eventOfPoint,
    eventOnEntry,
    eventsIn,
    eventsFrom,
    fights,
    givenWith,
    packsSentBy,
    puttings,
    runOf,
    settersOf,
    worldPaths,
} from './scripts.fixtures.js';
import { spritePicture } from './sprites.js';
import { SIDES } from './side-quests.js';
import { STEPS, stepWith } from './steps.js';
import { MAY_SAY, moments, SAVE_PLACES, stateWith } from './story.fixtures.js';
import { nameAt, thingNameOf } from './text.js';
import { THING_NAMES } from './things.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SMRPG_ROM;
/* hundreds of rooms are drawn: no time budget is under test */
const ALL_MS = 600_000;

/* by the cartridge's own addresses: 15 letters for each move, and who learns what from level 2 on */
const ROM_AT = { spellNames: 0xfa137f, learned: 0xfa42f5, levels: 0xfa1aff, stocks: 0xfa44df, newGame: 0xfa002c, rewards: 0xf9142a };
const OPENS_A_SHOP = 0x4c;
const NOTHING = 0xff;
/* the scripts' number for the first thing of a room's list */
const FIRST_THING = 20;
const WORLD = AT.fromWorld;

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

    describe('what says he has been in a place', () => {
        const EVERY = Array.from({ length: EVENTS }, (_, event) => event).filter(event => event !== 1536);
        const roomsOf = (id: string) => need(PLACES.find(p => p.id === id), id).floors.flatMap(({ rooms }) => rooms);
        const setters = (rom: Cartridge, mark: Mark) => settersOf(rom, EVERY, placeOf(mark));

        it('SMRPG-48: a place counts by marks set in it, and else only in one he comes to after it', () => {
            const rom = new Cartridge(read(), hirom);
            const inPlace = new Map(PLACES.map(({ id }) => [id, eventsIn(rom, roomsOf(id))]));
            const elsewhere: unknown[] = [];
            for (const { id } of PLACES) {
                const step = STEPS.find(({ room }) => floorWith(room)?.place.id === id);
                for (const mark of step?.over ?? []) {
                    const own = need(inPlace.get(id), id);
                    const by = setters(rom, mark);
                    expect(by.some(event => own.has(event)), `${id}: ${mark}`).toBe(true);
                    for (const event of by.filter(e => !own.has(e)))
                        elsewhere.push([id, mark, [...inPlace].filter(([, events]) => events.has(event)).map(([other]) => other)]);
                }
            }
            expect(elsewhere).toEqual([
                ['bowsers-keep', '7065.1', ['marios-pad']],
                ['tadpole-pond', '7066.1', ['rose-way']],
                ['seaside-town', '7067.4', ['sunken-ship']],
            ]);
        });

        /* the points of the map of the world that a path leads to one of a place from, each with the mark that opens it */
        const pathsInto = (rom: Cartridge, id: string) => {
            const placeAt = (point: number): string | undefined => {
                const event = eventOfPoint(rom, point);
                const [room] = event === undefined ? [] : leadsOf(rom, event).map(({ to }) => to.number);
                return room === undefined ? undefined : floorWith(room)?.place.id;
            };
            return worldPaths(rom)
                .filter(({ to }) => placeAt(to) === id)
                .map(({ from, opens }) => [placeAt(from), opens] as const);
        };

        it('SMRPG-48: nobody comes to Rose Town or Booster Tower but by Rose Way and Booster Pass', () => {
            const rom = new Cartridge(read(), hirom);
            for (const [id, before, mark, others] of [
                ['rose-town', 'rose-way', '706E.2', ['forest-maze', 'pipe-vault']],
                ['booster-tower', 'booster-pass', '706E.7', [undefined]],
            ] as const) {
                const paths = pathsInto(rom, id);
                expect(paths.filter(([from]) => from === before).map(([, opens]) => opens)).toEqual(
                    paths.filter(([from]) => from === before).map(() => placeOf(mark)),
                );
                const own = eventsIn(rom, roomsOf(before));
                expect(setters(rom, mark).length).toBeGreaterThan(0);
                expect(setters(rom, mark).every(event => own.has(event)), mark).toBe(true);
                /* and those from beyond it */
                expect([...new Set(paths.map(([from]) => from).filter(from => from !== before))].sort()).toEqual(others);
            }
        });

        it('SMRPG-48: nobody comes to the mines or the temple but by Moleville and Land’s End', () => {
            const rom = new Cartridge(read(), hirom);
            const into = (id: string) => [
                ...new Set(
                    Array.from({ length: LISTED }, (_, room) => room)
                        .filter(room => waysOf(rom, room).some(({ to }) => to.kind === 'room' && roomsOf(id).includes(to.number)))
                        .map(room => floorWith(room)?.place.id)
                        .filter(from => from !== id),
                ),
            ];
            expect([into('moleville-mines'), into('belome-temple')]).toEqual([['moleville'], ['lands-end']]);
            expect([pathsInto(rom, 'moleville-mines'), pathsInto(rom, 'belome-temple')]).toEqual([[], []]);
        });

        it('SMRPG-48: he can walk past Pipe Vault, and its own mark is set in it alone', () => {
            const rom = new Cartridge(read(), hirom);
            /* the path to the vault and the one on from it are open by one mark, and the forest sets that */
            const vault = pathsInto(rom, 'pipe-vault').find(([from]) => from === 'rose-town');
            const point = need(worldPaths(rom).find(({ from }) => eventOfPoint(rom, from) === 3848), 'no vault').from;
            const on = worldPaths(rom).filter(({ from, opens }) => from === point && opens.mask === placeOf('706E.4').mask);
            expect(vault?.[1]).toEqual(placeOf('706E.4'));
            expect(on.map(({ opens }) => opens)).toEqual([placeOf('706E.4'), placeOf('706E.4')]);
            const forest = eventsIn(rom, roomsOf('forest-maze'));
            expect(setters(rom, '706E.4').map(event => forest.has(event))).toEqual([true, true]);
            const own = eventsIn(rom, roomsOf('pipe-vault'));
            const passed = setters(rom, VAULT_PASSED);
            expect(passed.map(event => own.has(event))).toEqual([true]);
            /* and the event that sets it takes him to the isle, whatever the story says */
            const isle = roomsOf('yoster-isle');
            for (const isSet of [true, false])
                expect(passed.flatMap(event => runOf(rom, event, () => isSet).rooms).map(room => isle.includes(room))).toEqual([true]);
        });

        it('SMRPG-28: the cart’s step ends as all are home, and not as the ride begins', () => {
            const rom = new Cartridge(read(), hirom);
            expect(stepWith('step-cart').over).toEqual(['706E.6']);
            expect(setters(rom, '7057.4')).toEqual([3190]);
            expect(setters(rom, '706E.6')).toEqual([1652]);
            /* the last scene in Moleville starts only after the one in the house, which the ride leads to */
            const startsHome = Array.from({ length: LISTED }, (_, room) => room).filter(room => eventsIn(rom, [room]).has(1652));
            expect(startsHome.length).toBeGreaterThan(0);
            expect(startsHome.every(room => floorWith(room)?.place.id === 'moleville')).toBe(true);
            expect(setters(rom, '707B.2')).toEqual([1650]);
            const asks = [...ordersOf(rom, 1649)].find(({ code, at }) => code === 0xd9 && rom.byte(at) === (((0x7b - 0x60) << 3) | 2));
            expect(asks).toBeDefined();
        });

        it('SMRPG-47: the places with a block to save at', () => {
            const rom = new Cartridge(read(), hirom);
            const SAVES = 80;
            expect(
                PLACES.filter(({ id }) => roomsOf(id).some(room => thingsOf(rom, room).some(t => t.kind === 'thing' && t.event === SAVES))).map(
                    ({ id }) => id,
                ),
            ).toEqual(SAVE_PLACES);
        });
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

    describe('what ends a side quest or tells of a fight', () => {
        const rom = (): Cartridge => new Cartridge(read(), hirom);
        const all = Array.from({ length: EVENTS }, (_, event) => event);
        /* asks for the mark first and sets it again, which changes nothing */
        const SETS_AGAIN = new Map([['thwomp', 2048]]);

        it('SMRPG-21: each side quest’s mark is set by one event alone, the one that gives what it says', () => {
            const game = rom();
            /* these give nothing there: the event that is the thing done */
            const GIVES_ELSEWHERE = new Map([
                ['wish', 2531],
                ['races', 3600],
                ['casino', 2801],
                ['thwomp', 2050],
                ['temple-treasure', 1804],
                ['gardener', 2392],
            ]);
            /* its name gives away whose it is */
            const NOT_NAMED = new Map([['dojo', 'Jinx Belt']]);
            const plain = (text: string): string => text.replaceAll(' ', '');
            for (const { id, done, reward = '' } of SIDES) {
                const setters = settersOf(game, all, placeOf(done)).filter(e => e !== SETS_AGAIN.get(id));
                expect(setters, id).toHaveLength(1);
                const [setter] = setters;
                const elsewhere = GIVES_ELSEWHERE.get(id);
                if (elsewhere !== undefined) {
                    expect([id, setter]).toEqual([id, elsewhere]);
                    continue;
                }
                const given = givenWith(game, need(setter, id), placeOf(done)).map(gift =>
                    gift === 'frog coins' ? 'Frog Coins' : (THING_NAMES.get(gift) ?? `thing ${gift}`),
                );
                const said = plain(NOT_NAMED.get(id) ?? reward);
                expect(given.some(name => said.includes(plain(name))), `${id}: ${reward}, not ${given.join()}`).toBe(true);
            }
        });

        it('SMRPG-25: each boss’s own mark is set by one event alone, the one he is fought in', () => {
            const game = rom();
            /* the event after the pupil's fight, which the one before it (2066) leads to */
            const FOUGHT_BEFORE = 2067;
            for (const { mark, tip } of BOSSES) {
                if (mark === undefined) continue;
                const setters = settersOf(game, all, placeOf(mark));
                expect(setters, tip).toHaveLength(1);
                const [setter] = setters;
                if (setter !== FOUGHT_BEFORE) expect(fights(game, need(setter, tip)), tip).toBe(true);
            }
        });

        it('SMRPG-21, SMRPG-25: none is set by coming into a room', () => {
            const game = rom();
            /* the scene in the princess's room plays as he comes back into it from the fight */
            const PLAYS_ON_ENTRY = new Map([['princess-room', 382]]);
            const onEntry = new Set(
                Array.from({ length: LISTED }, (_, room) => eventOnEntry(game, room)).flatMap(event =>
                    event === undefined ? [] : eventsFrom(game, event),
                ),
            );
            expect(onEntry.size).toBeGreaterThan(100);
            const marks = [
                ...SIDES.map(({ id, done }) => ({ id, mark: done })),
                ...BOSSES.flatMap(({ mark, tip }) => (mark === undefined ? [] : [{ id: tip, mark }])),
            ];
            for (const { id, mark } of marks) {
                const known = [SETS_AGAIN.get(id), PLAYS_ON_ENTRY.get(id)];
                const setters = settersOf(game, [...onEntry], placeOf(mark));
                expect(setters.filter(event => !known.includes(event)), id).toEqual([]);
            }
        });
    });

    it('SMRPG-24: every enemy named is one the game uses, and everything has a line of its own', () => {
        const json = (id: string): string => {
            const [output] = superMarioRpgExtractor().buildAsset(id, [fileOf(read())]);
            return output?.kind === 'notes' ? output.json : 'null';
        };
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(json('enemies')));
        const foes = Object.values(actors).filter(({ name }) => name !== undefined);
        expect(foes.length).toBeGreaterThan(150);
        /* those nobody made use of have 10 HP and give nothing */
        const bare = foes.filter(f => (f.hp ?? 0) === 10 && !f.weakTo && !f.drops);
        expect(bare.map(f => f.name)).toEqual(['Terrapin', 'Formless', 'Candle', 'Eggbert', 'Hangin’ Shy']);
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

    /* each look a room names is seven bytes, its sprite first */
    const spriteOf = (rom: Cartridge, looks: number): number => rom.word(0xddb800 + looks * 7) & 0x3ff;
    const NO_SPRITE = 0x3ff;
    /* the scripts of the fights, where one order has an enemy join, by number */
    const FIGHT_SCRIPTS = { first: 0xfa6000, end: 0xfaed44 } as const;
    const JOINS = [0xd5, 0x80] as const;
    /** Everybody a fight calls up once it goes on: doubles, helpers, another shape. */
    const calledUp = (rom: Cartridge): ReadonlySet<number> => {
        const found = new Set<number>();
        for (let at = FIGHT_SCRIPTS.first; at < FIGHT_SCRIPTS.end - 2; at++)
            if (JOINS.every((byte, i) => rom.byte(at + i) === byte)) found.add(rom.byte(at + 2));
        return found;
    };
    const allThings = (rom: Cartridge) =>
        Array.from({ length: LISTED }, (_, room) =>
            thingsOf(rom, room).map(thing => ({
                ...thing,
                room,
                sprite: spriteOf(rom, thing.looks),
            })),
        ).flat();

    it('SMRPG-24: everybody a room or a script sends into a fight is in Ref, but for the lessons', () => {
        const rom = new Cartridge(read(), hirom);
        const sent = new Set(
            [
                ...allThings(rom).flatMap(({ kind, pack }) => (kind === 'monster' ? [pack & 0xff] : [])),
                ...Array.from({ length: EVENTS }, (_, event) => packsSentBy(rom, event)).flat(),
            ].flatMap(pack => foesOfPack(rom, pack & 0xff)),
        );
        expect(sent.size).toBeGreaterThan(190);
        /* Toad's lesson on Mario's Pad and those in Monstro Town, and one with no name */
        expect([...sent].filter(foe => !TOLD_FOES.has(foe)).sort((a, b) => a - b)).toEqual([
            160, 171, 172, 173, 174, 175,
        ]);
        /* and who is there beside them is called up by the fight itself */
        const called = calledUp(rom);
        expect([...TOLD_FOES].filter(foe => !sent.has(foe) && !called.has(foe))).toEqual([]);
        expect([...called].filter(foe => !TOLD_FOES.has(foe))).toEqual([]);
        expect(called.size).toBeGreaterThan(40);
    });

    it('SMRPG-29, SMRPG-30: each enemy is called what the cartridge calls it', () => {
        const rom = new Cartridge(read(), hirom);
        for (const [foe, name] of FOE_NAMES) expect(foeName(rom, foe)).toBe(name);
        expect([...TOLD_FOES].filter(foe => !FOE_NAMES.has(foe))).toEqual([]);
        /* who has a name there and none here is in no fight that the game starts */
        const all = Array.from({ length: 0x100 }, (_, foe) => foe);
        const unnamed = all.filter(foe => !FOE_NAMES.has(foe) && foeName(rom, foe) !== '');
        expect(unnamed.map(foe => `${foe} ${foeName(rom, foe)}`)).toEqual([
            '39 Baba Yaga', '97 Merlin', '105 Juju', '119 Lumbler', '121 Harlequin', '124 Radish', '125 Crippo',
            '126 Mastablasta', '127 Pile Driver', '136 Super Spike', '180 Chompweed', '186 Grit', '203 Thrax',
            '227 Drill Bit', '231 Aero', '247 Booster', '250 Johnny',
        ]);
        expect(unnamed.filter(foe => calledUp(rom).has(foe))).toEqual([]);
    });

    it('SMRPG-29: each monster of a room is told as one its fight may bring', () => {
        const rom = new Cartridge(read(), hirom);
        const monsters = allThings(rom).filter(({ kind }) => kind === 'monster');
        expect(monsters.length).toBeGreaterThan(500);
        const other = monsters.flatMap(({ room, pack, sprite }) => {
            const spot = { place: 0, x: 0, y: 0, height: 0, way: 0, isShown: true, starts: 0, event: 0 };
            const foe = foeAt({ ...spot, kind: 2, pack: pack & 0xff, sprite });
            return foe !== undefined && foesOfPack(rom, pack & 0xff).includes(foe) ? [] : [`${room}: ${foe}`];
        });
        /* three look like another than comes; the big bird is a boss */
        expect([...new Set(other)]).toEqual(['106: 0', '116: 13', '291: 26', '437: undefined']);
    });

    it('SMRPG-49: whoever stands about, drawn on the Map, is one Ref tells of by then', () => {
        const rom = new Cartridge(read(), hirom);
        const spot = { place: 0, x: 0, y: 0, height: 0, way: 0, isShown: true };
        const unmet = new Set<string>();
        let looked = 0;
        for (const { kind, starts, event, pack: brings, room, sprite } of allThings(rom)) {
            const place = floorWith(room)?.place.id;
            const foe = foeAt({ ...spot, kind: kind === 'monster' ? 2 : 0, starts, event, pack: brings & 0xff, sprite });
            if (place === undefined || foe === undefined) continue;
            looked++;
            const since = MET_IN.find(m => m.place === place)?.since;
            const first = moments().find(({ step }) =>
                since === undefined ? floorWith(step.room)?.place.id === place : step.id === since,
            );
            const state = { ...stateWith(first?.marks), locationId: place };
            const isMet = TOLD.some(
                t => t.foe === foe && evaluate(t.seenWhen, state, createEvaluationContext(pack.catalogue, state)) === 'met',
            );
            if (!isMet) unmet.add(`${place}: ${foe}`);
        }
        expect(looked).toBeGreaterThan(400);
        /* These stand there only later than the story first leads to the place. It leads to neither the casino nor the vault,
         * so there this asks a save with nothing done in it, which nobody has who gets there. */
        expect([...unmet].sort()).toEqual([
            'bowsers-keep: 64',
            'bowsers-keep: 66',
            'bowsers-keep: 70',
            'casino: 0',
            'mushroom-kingdom: 158',
            'pipe-vault: 6',
        ]);
    });

    it('SMRPG-29: each that is touched is in a room, and its event does start a fight', () => {
        const rom = new Cartridge(read(), hirom);
        const touched = allThings(rom).filter(({ kind, starts }) => kind === 'thing' && starts > 5);
        for (const event of FIGHTS_AT_A_TOUCH) {
            /* some only keep the pack, and go on in an event beside them that fights */
            expect(fights(rom, event) || packsSentBy(rom, event).length > 0, `${event}`).toBe(true);
            const looks = touched.filter(t => t.event === event);
            const spot = { place: 0, x: 0, y: 0, height: 0, way: 0, isShown: true, pack: 0, kind: 0 };
            expect(
                looks.some(({ sprite, starts }) => foeAt({ ...spot, event, starts, sprite }) !== undefined),
                `${event}`,
            ).toBe(true);
        }
    });

    /* a mark's name is drawn at every spoiler level */
    describe('a mark that moves', () => {
        const talkers = (rom: Cartridge) =>
            allThings(rom).flatMap(({ kind, starts, event, room, sprite }) => {
                const name = kind === 'thing' && starts >= 1 && starts <= 5 ? personName(sprite, event) : undefined;
                return name === undefined ? [] : [{ name, event, room }];
            });
        const foesSentBy = (rom: Cartridge, event: number): number[] =>
            eventsFrom(rom, event).flatMap(e => packsSentBy(rom, e).flatMap(pack => foesOfPack(rom, pack & 0xff)));
        const isNameOf = (name: string, foes: readonly number[]): boolean =>
            foes.some(foe => BOSS_FOES.has(foe) && FOE_NAMES.get(foe) === name);

        it('SMRPG-31: names nobody he fights by talking to him, or as he comes into that room', () => {
            const rom = new Cartridge(read(), hirom);
            const everyBoss = [...BOSS_FOES];
            const fighters = talkers(rom).filter(({ event }) => fights(rom, event));
            expect(new Set(fighters.map(({ room }) => room))).toContain(255);
            /* he has fought or talked his way past that one in the tower, and a cake is what he fights here */
            expect(fighters.filter(({ name }) => isNameOf(name, everyBoss)).map(t => `${t.name} ${t.event}`)).toEqual([
                'Booster 663',
            ]);
            const inRoom = talkers(rom).filter(({ name, room }) => {
                const entry = eventOnEntry(rom, room);
                const foes = [
                    ...(entry === undefined ? [] : foesSentBy(rom, entry)),
                    ...BOSSES.filter(b => b.room === room).flatMap(b => [...b.foes, ...(b.others ?? [])]),
                ];
                return isNameOf(name, foes);
            });
            expect(inRoom).toEqual([]);
        });

        it.each(MAY_SAY)('SMRPG-29, SMRPG-31: gives nobody away: %s, before %s', (word, may) => {
            const rom = new Cartridge(read(), hirom);
            const at = STEPS.findIndex(({ id }) => id === may);
            const spot = { place: 0, x: 0, y: 0, height: 0, way: 0, isShown: true };
            const foes = allThings(rom).flatMap(({ kind, starts, event, pack, room, sprite }) => {
                const foe = foeAt({ ...spot, kind: kind === 'monster' ? 2 : 0, starts, event, pack: pack & 0xff, sprite });
                return foe === undefined ? [] : [{ name: FOE_NAMES.get(foe) ?? '', event, room }];
            });
            const all = [...talkers(rom), ...foes];
            expect(all.length).toBeGreaterThan(800);
            const early = all.filter(({ name, room }) => {
                const place = floorWith(room)?.place.id;
                const own = STEPS.findIndex(s => s.room === room);
                const first = own < 0 ? STEPS.findIndex(s => floorWith(s.room)?.place.id === place) : own;
                return word.test(name) && (may === null || first < at);
            });
            /* she is only in her own room once she is home, and the Map calls it hers from the start */
            const isHome = (t: (typeof early)[number]): boolean => t.name === 'Toadstool' && t.room === 20;
            expect([...new Set(early.filter(t => !isHome(t)).map(t => `${t.room} ${t.name}`))]).toEqual([]);
        });
    });

    it('SMRPG-34: each big fight is at the spot or the one that starts it, in its room', () => {
        const rom = new Cartridge(read(), hirom);
        const without: string[] = [];
        const elsewhere: string[] = [];
        for (const { id, room, event, foes } of BOSSES) {
            if (event === undefined) {
                without.push(id);
                continue;
            }
            expect(goalSpot(rom, { room, event }), id).toBeDefined();
            const sent = eventsFrom(rom, event).flatMap(e => packsSentBy(rom, e).flatMap(p => foesOfPack(rom, p & 0xff)));
            if (!sent.some(foe => foes.includes(foe))) elsewhere.push(id);
        }
        /* he stands there as the room's own scene fights him; the bird fights as any monster does */
        expect(elsewhere).toEqual(['captain', 'bird']);
        /* these begin as he comes in, or by a scene there: the script that fights, and the room's own */
        const scenes = [
            ['thief', 1710, 1708],
            ['bombs', 593, 593],
            ['curtains', 1369, undefined],
            ['beach', 1147, 1145],
            ['queen', 738, 738],
            ['volcano', 3331, 3330],
            ['doors', 2209, 2208],
            ['pair', 1894, 1893],
        ] as const;
        /* the last of all is fought in a room that no map has */
        expect(without).toEqual([...scenes.map(([id]) => id), 'forge']);
        for (const [id, script, entry] of scenes) {
            const { room, foes } = need(BOSSES.find(b => b.id === id), id);
            const sent = packsSentBy(rom, script).flatMap(p => foesOfPack(rom, p & 0xff));
            expect(sent.some(foe => foes.includes(foe)), id).toBe(true);
            if (entry !== undefined) expect(eventOnEntry(rom, room), id).toBe(entry);
        }
        const spots = BOSSES.flatMap(({ id, room, event, follows }) =>
            event === undefined || follows ? [] : [{ id, ...need(goalSpot(rom, { room, event }), id), room }],
        );
        const keys = spots.map(({ x, y, room }) => `${room} ${x} ${y}`);
        expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
        /* where Next ends at a fight's spot it ends with that fight, or a "?" lies under its ring */
        const under = STEPS.flatMap(({ id, room, event }) => {
            const at = goalSpot(rom, { room, event });
            const fight = spots.find(s => at && s.room === room && s.x === at.x && s.y === at.y);
            return fight && BOSSES.find(b => b.id === fight.id)?.event !== event ? [id] : [];
        });
        expect(under).toEqual([]);
    });

    it('SMRPG-34, SMRPG-35, SMRPG-43: each big fight, step, page and person has its picture on the cartridge', () => {
        const rom = new Cartridge(read(), hirom);
        const sprites = [...BOSS_LOOKS, ...CAST_LOOKS, ...Object.values(OF_STEP)];
        expect(sprites.filter(sprite => spritePicture(rom, sprite) === null)).toEqual([]);
        const built = looksOf(rom, [...BOSS_LOOKS, ...CAST_LOOKS]).map(({ id }) => id);
        expect(new Set(built).size).toBe(built.length);
        expect(built).toEqual(expect.arrayContaining([...sprites.map(lookId), ...Object.values(TAB_ICONS)]));
    });

    it('SMRPG-45: the picture of a fight has the cartridge’s drawings, each in its place', () => {
        const drawn = onScreenPicture(new Cartridge(read(), hirom));
        if (drawn.kind !== 'image') throw new Error('no picture');
        expect([drawn.id, drawn.width, drawn.height]).toEqual([ON_SCREEN_ICON, SCREEN.width * 2, SCREEN.height * 2]);
        /* how many colours the 20 pixels square from a spot have: bare ground has one or two */
        const coloursAt = ({ x, y }: { readonly x: number; readonly y: number }): number => {
            const seen = new Set<string>();
            for (let i = 0; i < 40 * 40; i++) {
                const at = ((y * 2 + Math.floor(i / 40)) * drawn.width + x * 2 + (i % 40)) * 4;
                seen.add([...drawn.pixels.subarray(at, at + 3)].join());
            }
            return seen.size;
        };
        expect(coloursAt({ x: 118, y: 80 })).toBe(1);
        for (const [part, at] of Object.entries(AT_SCREEN))
            expect(coloursAt(at), part).toBeGreaterThan(part === 'hp' ? 2 : 6);
    });

    it('SMRPG-29: whoever fights at a touch and isn’t marked is a boss, or nobody to see', () => {
        const rom = new Cartridge(read(), hirom);
        const left = allThings(rom).filter(
            ({ kind, starts, event }) =>
                kind === 'thing' &&
                starts > 5 &&
                !FIGHTS_AT_A_TOUCH.includes(event) &&
                (fights(rom, event) || packsSentBy(rom, event).length > 0),
        );
        expect([...new Set(left.map(({ event, sprite }) => `${event} ${sprite}`))].sort()).toEqual([
            /* a Toad who is being chased */
            '1422 64',
            '1768 455',
            /* nothing is drawn: they jump out of the grass */
            '2311 1023',
            '2313 1023',
            /* what sits on the pipes looks like the boss after them, and brings others */
            '2479 458',
            '2480 458',
            '2481 458',
            '2482 458',
            '2483 458',
            '2556 458',
            '3121 455',
            '3201 48',
            /* a trampoline, stones with faces, and a machine */
            '3213 100',
            '3327 214',
            '3327 215',
            '3335 103',
            '3338 99',
            '3706 1023',
            '373 480',
        ]);
    });

    describe('what is sold, slept in and hidden', () => {
        const openedBy = (rom: Cartridge, event: number): number[] =>
            eventsFrom(rom, event).flatMap(e =>
                [...ordersOf(rom, e)].flatMap(({ code, at }) => (code === OPENS_A_SHOP ? [rom.byte(at)] : [])),
            );
        const told = new Set(PLACES.flatMap(({ floors }) => floors.flatMap(({ rooms }) => rooms)));

        /* the things an event gives or puts on somebody, or keeps for the event that hands it over */
        const handedOver = (rom: Cartridge, event: number): number[] =>
            [...ordersOf(rom, event)].flatMap(({ code, at }) => {
                if (code === 0x50) return [rom.byte(at)];
                if (code === 0x54) return [rom.byte(at + 1)];
                return code === 0xa8 && rom.byte(at) === 0x07 ? [rom.byte(at + 1)] : [];
            });

        it('SMRPG-41: each list is the cartridge’s own, and no more of them have anything in', () => {
            const rom = new Cartridge(read(), hirom);
            const lists = Array.from({ length: 33 }, (_, n) =>
                Array.from({ length: 15 }, (_place, i) => rom.byte(ROM_AT.stocks + n * 16 + 1 + i)).filter(
                    thing => thing !== NOTHING,
                ),
            );
            expect(lists.slice(0, STOCKS.length)).toEqual(STOCKS);
            expect(lists.slice(STOCKS.length).flat()).toEqual([]);
        });

        it('SMRPG-41: each keeper opens the lists told of him, and nobody is left out', () => {
            const rom = new Cartridge(read(), hirom);
            for (const { room, event, opens } of SHOPS)
                expect([...new Set(openedBy(rom, event))].sort((a, b) => a - b), `${room}: ${event}`).toEqual(
                    opens
                        .map(([stock]) => stock)
                        /* the three sisters beside him sell it */
                        .filter(stock => stock !== 20)
                        .sort((a, b) => a - b),
                );
            expect(openedBy(rom, 2053)).toEqual([20]);
            const known = new Set<number>([...SHOPS.map(({ event }) => event), 2053]);
            const others = [...told].flatMap(room =>
                thingsOf(rom, room)
                    .filter(({ kind, event }) => kind === 'thing' && !known.has(event) && openedBy(rom, event).length > 0)
                    .map(({ event }) => `${room} ${event}`),
            );
            /* the helper behind the same counter */
            expect([...new Set(others)]).toEqual(['47 290', '483 3603', '491 290']);
        });

        it('SMRPG-41: each stands in his room, and has a mark on the Map', () => {
            const rom = new Cartridge(read(), hirom);
            const standing = ({ room, event }: StandPin) => thingsOf(rom, room).find(t => t.event === event);
            for (const stand of STANDS) expect(standing(stand), stand.id).toBeDefined();
            /* two swim up, and one walks in */
            expect(STANDS.filter(stand => !standing(stand)?.isThere).map(({ id }) => id)).toEqual([
                'shop-75-1112',
                'shop-75-1116',
                'shop-406-2643',
            ]);
            const built = PLACES.flatMap(place =>
                place.floors.flatMap(plan => pinsOf(rom, place, { plan, cells: [] })),
            );
            expect(built.filter(({ id }) => /^(?:shop|inn)-/.test(id))).toHaveLength(STANDS.length);
        });

        /* every room he can be in as the story stands: from the map of the world, and on by ways and spots. Where that
         * map asks the story for the room, no way from elsewhere says it better */
        const roomsWith = (rom: Cartridge, isSet: (mark: StoryMark) => boolean): Set<number> => {
            const { first, last } = WORLD;
            const entries = Array.from({ length: last - first + 1 }, (_, i) => first + i);
            const asked = new Set(entries.flatMap(e => leadsOf(rom, e).map(({ to }) => to.number)));
            /* one that asks for no mark of the story may take him to any of its rooms */
            const goes = (event: number): readonly number[] =>
                [...ordersOf(rom, event)].some(({ code }) => code >= 0xd8 && code <= 0xde)
                    ? runOf(rom, event, isSet).rooms
                    : leadsOf(rom, event).flatMap(({ to }) => (to.kind === 'room' ? [to.number] : []));
            const rooms = new Set<number>();
            /* in the volcano, and behind the six doors: a fight or a count leads there, and no mark */
            const BEHIND = [387, 448];
            const todo = [...BEHIND, ...entries.flatMap(e => runOf(rom, e, isSet).rooms)];
            for (let room = todo.pop(); room !== undefined; room = todo.pop()) {
                if (rooms.has(room) || room >= LISTED) continue;
                rooms.add(room);
                const onward = [
                    ...waysOf(rom, room).flatMap(({ to }) => (to.kind === 'room' ? [to.number] : [])),
                    ...[...floorsOf(rom, room), ...thingsOf(rom, room).filter(({ kind }) => kind === 'thing')].flatMap(
                        ({ event }) => goes(event),
                    ),
                ];
                todo.push(...onward.filter(to => !asked.has(to)));
            }
            return rooms;
        };

        it('SMRPG-41: each is open while the scripts have him in a room one can be in, and no other time', () => {
            const rom = new Cartridge(read(), hirom);
            const events = Array.from({ length: EVENTS }, (_, event) => event);
            const put = events.flatMap(event =>
                puttings(rom, event).map(putting => ({ ...putting, marks: marksSetBy(rom, event) })),
            );
            /* as he comes to each step; those of the strange town are gone before he can go to the beach, and the
             * Factory's keeper comes in the middle of a step */
            const GONE: Mark = '7086.1';
            const all: Array<{ readonly at: string; readonly marks: readonly Mark[] }> = moments().flatMap(
                ({ step: { id }, marks }) => {
                    /* the ride sets the one the scripts ask for, before all are home */
                    const now: readonly Mark[] = [
                        ...marks,
                        ...(marks.includes('706E.6') ? (['7057.4'] as const) : []),
                        ...(marks.includes('7086.0') ? [GONE] : []),
                    ] as const;
                    const here = { at: id, marks: now };
                    if (id === 'step-beach')
                        return [here, { at: 'the way to the beach', marks: [...now, GONE] }];
                    if (id === 'step-clerk')
                        return [here, { at: 'help comes', marks: [...now, '7059.4', '7059.5'] }];
                    return [here];
                },
            );
            /* two swim up whenever he talks to a tadpole, and one doesn't trade before the cart has run */
            const AT_A_WORD = ['shop-75-1112', 'shop-75-1116'];
            const TRADES_LATER = 'shop-336-1626';
            const open = new Map(STANDS.map(({ id }) => [id, 0]));
            const wrong = all.flatMap(({ at, marks }) => {
                const isSet = ({ index, mask }: StoryMark): boolean =>
                    marks.some(mark => placeOf(mark).index === index && placeOf(mark).mask === mask);
                const rooms = roomsWith(rom, isSet);
                return STANDS.filter(({ id }) => id !== TRADES_LATER).flatMap(({ id, room, event, isOpen }) => {
                    const states = need(floorWith(room), id).floor.rooms.filter(r => rooms.has(r));
                    /* its place is not to be reached yet, and isn't on the Map */
                    if (states.length === 0) return [];
                    const isThere = states.some(r => {
                        const i = thingsOf(rom, r).findIndex(thing => thing.event === event);
                        const thing = thingsOf(rom, r)[i];
                        if (!thing) return false;
                        const who = FIRST_THING + i;
                        const putBy = put.filter(p => p.room === r && p.who === who && p.marks.some(isSet)).at(-1);
                        const entry = eventOnEntry(rom, r);
                        const hides = entry === undefined ? [] : runOf(rom, entry, isSet).hides;
                        return (putBy?.isThere ?? (thing.isThere || AT_A_WORD.includes(id))) && !hides.includes(who);
                    });
                    if (isThere) open.set(id, (open.get(id) ?? 0) + 1);
                    const told = isOpen === undefined || evaluate(isOpen, stateWith(marks)) === 'met';
                    return told === isThere ? [] : [`${at}: ${id} is ${isThere ? 'there' : 'gone'}`];
                });
            });
            expect(wrong).toEqual([]);
            /* and each was met at least once, or nothing was asked */
            expect([...open].filter(([id, times]) => times === 0 && id !== TRADES_LATER)).toEqual([]);
        });

        it('SMRPG-41: a seller has each thing from the mark told of it', () => {
            const rom = new Cartridge(read(), hirom);
            const givenAt = (event: number, set: readonly Mark[]): readonly number[] =>
                runOf(rom, event, ({ index, mask }) =>
                    set.some(mark => placeOf(mark).index === index && placeOf(mark).mask === mask),
                ).gives;
            /* before the cart has run the trader only talks: what comes first is the mark, and then the end */
            const [, , asks, , end] = [...ordersOf(rom, 1626)];
            expect(asks && [asks.code, rom.byte(asks.at)]).toEqual([0xd8, (0x17 << 3) | 4]);
            expect(end?.code).toBe(0xfe);
            expect(givenAt(2272, [])).toEqual([148]);
            expect(givenAt(2272, ['7086.0'])).toEqual([148, 145]);
            expect(givenAt(2272, ['7086.0', '707D.7'])).toEqual([148, 145, 34]);
            /* the rare coin is traded once the town is free again, by the keeper and by nobody else */
            expect(givenAt(290, ['7081.7'])).toEqual([]);
            expect(givenAt(290, ['7081.7', '7082.0'])).toContain(130);
            expect(givenAt(3603, ['7081.7', '7082.0'])).toEqual([]);
        });

        it('SMRPG-38: the six doors open anew each time he comes into the Keep, and each prize is had once', () => {
            const rom = new Cartridge(read(), hirom);
            const [DOORS_SET, INTO_KEEP, PRIZE] = [3375, 3868, 3348];
            /* whatever the story's marks, coming from the map of the world calls the one that shuts them all */
            expect(eventsFrom(rom, INTO_KEEP)).toContain(DOORS_SET);
            const first = [...ordersOf(rom, INTO_KEEP)][0];
            expect(first && rom.word(first.at) & 0xfff).toBe(DOORS_SET);
            const DONE = [0x16, 0x17, 0x47, 0x48, 0x49];
            const cleared = [...ordersOf(rom, DOORS_SET)].flatMap(({ code, at }) =>
                code === 0xa8 && rom.byte(at + 1) === 0 ? [rom.byte(at)] : [],
            );
            expect(cleared).toEqual(expect.arrayContaining(DONE));
            /* the way out to the map of the world is open again after the last fight of the Keep */
            expect(leadsOf(rom, 2149).map(({ to }) => to.kind)).toEqual(['world']);
            /* a prize's mark is 512 and its number less one: the event keeps the thing by that */
            const prizes = ordersOf(rom, PRIZE);
            const words = [...prizes].map(({ code, at }) => ({ code, word: rom.word(at), at }));
            const sum = words.find(({ code, word }) => code === 0xad && word === 512);
            expect(sum).toBeDefined();
            const marks = new Map(ONCE.filter(({ pin }) => pin === 'chest-144-0').map(({ thing, had = [] }) => [thing, had]));
            const byNumber = words
                .filter(({ code }) => code === 0xe2)
                .map(({ word, at }) => ({ mark: word - 512, jump: rom.word(at + 2) }));
            expect(byNumber.map(({ mark }) => mark)).toEqual([1, 2, 3, 4, 5]);
            const bank = 0xe00000;
            const things = byNumber.map(({ mark, jump }) => ({ mark, thing: rom.byte((bank | jump) + 2) }));
            for (const { mark, thing } of [...things.slice(0, 3), { mark: 0, thing: 32 }])
                expect(marks.get(thing), `${thing}`).toEqual([`7080.${mark}`]);
        });

        it('SMRPG-41: each seller hands over what is told of them', () => {
            const rom = new Cartridge(read(), hirom);
            for (const { event, sells } of SELLERS) {
                expect(handedOver(rom, event), `${event}`).toEqual(expect.arrayContaining(sells.map(([thing]) => thing)));
            }
        });

        it('SMRPG-37: what an enemy leaves is told so, and what nobody sells or leaves isn’t', () => {
            const rom = new Cartridge(read(), hirom);
            const left = new Set<number>(
                [...TOLD_FOES].flatMap(foe => {
                    const at = (ROM_AT.rewards & 0xff0000) | rom.word(ROM_AT.rewards + foe * 2);
                    return [rom.byte(at + 4), rom.byte(at + 5)];
                }),
            );
            left.delete(NOTHING);
            expect([...left].sort((a, b) => a - b)).toEqual(ON_FOES);
            const sold = new Set(STOCKS.flat());
            for (const thing of THING_NAMES.keys())
                if (/^No shop sells it/.test(whereOf(thing)))
                    expect([sold.has(thing), left.has(thing)], `${thing}`).toEqual([false, false]);
        });

        it('SMRPG-37: each side quest gives what is told of it', () => {
            const rom = new Cartridge(read(), hirom);
            /* the event that hands it over is another than the one that sets the quest's mark */
            const GIVEN_BY = new Map([
                ['races', [463]],
                ['thwomp', [2056]],
                ['gardener', [2394, 2395]],
                ['goombas', [444]],
            ]);
            for (const [thing, id] of FROM_SIDES) {
                const side = need(
                    SIDES.find(s => s.id === id),
                    id,
                );
                const all = Array.from({ length: EVENTS }, (_, event) => event);
                const events = GIVEN_BY.get(id) ?? settersOf(rom, all, placeOf(side.done));
                const given = events.flatMap(event => eventsFrom(rom, event).flatMap(e => handedOver(rom, e)));
                expect(given, `${id} gives ${thing}`).toContain(thing);
            }
        });

        it('SMRPG-38: what is had once is given by an event of its own, and has a mark on the Map', () => {
            const rom = new Cartridge(read(), hirom);
            const marks = new Set(
                PLACES.flatMap(place => place.floors.flatMap(plan => pinsOf(rom, place, { plan, cells: [] }))).map(
                    ({ id }) => id,
                ),
            );
            /* each event with what it gives, and the mark it sets for it, if it has one */
            const GIVEN_BY = new Map([
                [12, 2342],
                [130, 290],
                [166, 3145],
            ]);
            /* the prizes of the six doors are one event's, held below */
            const PRIZES = 3348;
            for (const { thing, pin, had = [] } of ONCE) {
                expect(marks.has(pin), pin).toBe(true);
                const event = GIVEN_BY.get(thing) ?? PRIZES;
                expect(handedOver(rom, event), `${thing}`).toContain(thing);
                if (event === PRIZES) continue;
                const set = marksSetBy(rom, event);
                for (const mark of had) expect(set, `${thing}`).toContainEqual(placeOf(mark));
            }
            expect(handedOver(rom, LIKE_A_CHEST.event)).toEqual([LIKE_A_CHEST.thing]);
            expect(marksSetBy(rom, LIKE_A_CHEST.event)).toContainEqual(placeOf(LIKE_A_CHEST.mark));
        });

        it('SMRPG-40: each level takes what the cartridge says', () => {
            const rom = new Cartridge(read(), hirom);
            expect(LEVELS_AT.map((_, i) => rom.word(ROM_AT.levels + i * 2))).toEqual(LEVELS_AT);
        });

        it('SMRPG-40: what a new game gives each member is read where it is kept, and fits their level', () => {
            const rom = new Cartridge(read(), hirom);
            const { members } = readCarried(new Bytes(rom.part(ROM_AT.newGame, CARRIED_BYTES)));
            expect(members.map(({ level, experience }) => [level, experience])).toEqual([
                [1, 0],
                [9, 600],
                [8, 470],
                [6, 234],
                [2, 30],
            ]);
            for (const { level, experience } of members) {
                const { toNext, step = 0 } = nextLevel(level, experience);
                expect(toNext).toBeGreaterThan(0);
                expect(toNext).toBeLessThanOrEqual(step);
            }
        });

        it('SMRPG-38, SMRPG-39: each chest told of is where the cartridge has it, and none is left out', () => {
            const rom = new Cartridge(read(), hirom);
            const found = PLACES.flatMap(place =>
                place.floors.flatMap(plan =>
                    pinsOf(rom, place, { plan, cells: [] }).flatMap(({ id, label, collectedBy }) => {
                        const [kind, room, at] = id.split('-');
                        if (kind !== 'chest' && kind !== 'hidden') return [];
                        const thing = need(thingsOf(rom, Number(room))[Number(at)], id);
                        const gives =
                            kind === 'hidden' ? hiddenThingOf(rom, thing.event)?.gives : thingHeldBy(thing);
                        const isLikeOne = thing.event === LIKE_A_CHEST.event;
                        const own = typeof gives === 'number' ? gives : null;
                        const holds = isLikeOne ? LIKE_A_CHEST.thing : own;
                        const isHidden = label === 'Hidden chest';
                        if (!isHidden && holds === null) return [];
                        const when = collectedBy && 'not' in collectedBy ? collectedBy.not : collectedBy;
                        if (!when || !('bit' in when)) throw new Error(`${id} has no mark`);
                        return [[id, isHidden, when.bit.set, when.bit.index, when.bit.mask, holds]];
                    }),
                ),
            );
            expect(found).toEqual(CHESTS);
            /* two states of one hall, and at one spot of it a chest of each: one of them hidden, each with its own bit */
            const [other, spare] = [thingsOf(rom, 499)[0], thingsOf(rom, 118)[0]];
            expect(other?.at).toEqual(spare?.at);
            expect([other, spare].map(chest => isHiddenChest(rom, need(chest, 'a chest').event))).toEqual([true, false]);
            const number = firstChestOf(rom, 499);
            expect(CHESTS.find(([id]) => id === 'chest-499-0')?.slice(2, 5)).toEqual(['chestsFull', number >> 3, 1 << (number & 7)]);
        });

        it('SMRPG-18: a chest of a room with several states is ticked by what every opening of it empties', () => {
            const rom = new Cartridge(read(), hirom);
            for (const [id, [room, thing]] of TICKED_BY) {
                const [own, at] = id.split('-').slice(1).map(Number);
                const spot = need(thingsOf(rom, need(own, id))[need(at, id)], id);
                const states = need(floorWith(room), id).floor.rooms.flatMap(r =>
                    thingsOf(rom, r).flatMap((t, i) =>
                        t.kind === 'chest' && JSON.stringify(t.at) === JSON.stringify(spot.at) ? [{ r, i, t }] : [],
                    ),
                );
                expect(states.length, id).toBeGreaterThan(1);
                for (const { r, i, t } of states) {
                    if (r === room && i === thing) continue;
                    expect(chestsEmptiedBy(rom, t.event), `${id} in ${r}`).toContainEqual({ room, thing });
                }
            }
        });
    });

    it('SMRPG-31: everybody in a room he can talk to has a name, and no name is for nobody', () => {
        const rom = new Cartridge(read(), hirom);
        const drawn = new Set(PLACES.flatMap(({ floors }) => floors.flatMap(({ rooms }) => rooms)));
        const people = allThings(rom).filter(
            ({ kind, starts, sprite, event, room }) =>
                kind === 'thing' &&
                starts >= 1 &&
                starts <= 5 &&
                sprite !== NO_SPRITE &&
                /* two that say nothing */
                ![0, 256].includes(event) &&
                drawn.has(room),
        );
        const unnamed = people.filter(({ sprite, event }) => personName(sprite, event) === undefined);
        /* his own double, signs, lamps, blocks, and some with nothing to say */
        expect([...new Set(unnamed.map(({ sprite }) => sprite))].sort((a, b) => a - b)).toEqual([
            0, 104, 146, 195, 208, 209, 210, 211, 212, 220, 244, 264, 270, 283,
        ]);
        const named = people.filter(({ sprite, event }) => personName(sprite, event) !== undefined);
        expect(named.length).toBeGreaterThan(400);
        expect(PEOPLE_SPRITES.filter(s => !named.some(({ sprite }) => sprite === s))).toEqual([]);
        for (const [name, sprite, ...events] of NAMED_PEOPLE)
            for (const event of events)
                expect(named.some(p => p.sprite === sprite && p.event === event), `${name} ${event}`).toBe(true);
    });

    it('SMRPG-33: everybody with a card has a picture but for a few the cartridge has none of', () => {
        const rom = new Cartridge(read(), hirom);
        const without = [...TOLD_FOES].filter(foe => spritePicture(rom, FOE_SPRITES + foe) === null);
        expect(without.sort((a, b) => a - b)).toEqual([
            147, 148, 149, 150, 151, 152, 188,
        ]);
        expect(PEOPLE_SPRITES.filter(sprite => spritePicture(rom, sprite) === null)).toEqual([]);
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
