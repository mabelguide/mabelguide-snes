import fs from 'node:fs';
import { isValidAssetOutput } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { ROOMS } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
import { superMarioRpgExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { GraphicsStore, paintRoom, SQUARE_PX } from './graphics.js';
import { groundOf } from './ground.js';
import { PLACES } from './places.js';
import { floorsOf, roomOf, thingsOf, waysOf } from './rooms.js';
import { leadsOf } from './scripts.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SMRPG_ROM;
/* hundreds of rooms are drawn: no time budget is under test */
const ALL_MS = 600_000;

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
});
