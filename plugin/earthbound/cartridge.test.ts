import fs from 'node:fs';
import { isValidAssetOutput, type MapLandmark } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { fileOf } from './cartridge.fixtures.js';
import { earthboundExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { WEARABLE } from './held.js';
import { WORN_PLACES } from './save.js';
import { STEPS } from './steps.js';
import { THING_NAMES } from './things.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.EB_ROM;
/* some 380 rooms are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;
/* 39 bytes for each thing: 25 for its name, then what kind of thing it is */
const THINGS = 0xd55000;
const THING_BYTES = 39;
const NAME_BYTES = 25;
/* kinds of one such row are what can be worn: where, in the four places' order */
const KIND_WORN = 1;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
/** The game's letters are the usual ones, 48 further on. */
const lettersOf = (bytes: Uint8Array): string =>
    [...bytes.subarray(0, Math.max(0, bytes.indexOf(0)))]
        .map(c => String.fromCharCode(c - 0x30))
        .join('');

describe.runIf(ROM)('the real cartridge', () => {
    it('EB-06: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('EB-31: things have the cartridge’s own names, by the same numbers', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (name: string): string => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        const named = THING_NAMES.map((_, i) =>
            plain(lettersOf(rom.part(THINGS + i * THING_BYTES, NAME_BYTES))),
        );
        expect(THING_NAMES.slice(1).map(plain)).toEqual(named.slice(1));
    });

    it('EB-30: what can be worn where is what the cartridge says', () => {
        const rom = new Cartridge(read(), hirom);
        const isWorn = (thing: number, place: (typeof WORN_PLACES)[number]): boolean =>
            WEARABLE[place].some(([from, to]) => thing >= from && thing <= to);
        for (let thing = 1; thing < THING_NAMES.length; thing++) {
            const kind = rom.byte(THINGS + thing * THING_BYTES + NAME_BYTES);
            const place = kind >> 4 === KIND_WORN ? WORN_PLACES[(kind >> 2) & 3] : undefined;
            expect(
                WORN_PLACES.filter(p => isWorn(thing, p)),
                `thing ${thing}`,
            ).toEqual(place === undefined ? [] : [place]);
        }
    });

    it(
        'EB-01, EB-07, EB-10, EB-14: every place is built, each door leads on, and each step has its pin',
        () => {
            const file = fileOf(read());
            const extractor = earthboundExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            expect(assets.length).toBeGreaterThan(140);
            const pins = new Map<string, MapLandmark[]>();
            const floors: string[] = [];
            for (const { id } of assets)
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), id).toBe(true);
                    if (output.kind !== 'location') continue;
                    const layers = output.location.map?.layers ?? [];
                    pins.set(id, layers.flatMap(l => l.landmarks));
                    floors.push(...layers.map(l => l.name));
                }
            /* a number of ours is left only where rooms in a row or a maze have nothing to tell them apart */
            const numbered = floors.flatMap(name => /^(.*) \d+$/.exec(name)?.[1] ?? []);
            expect([...new Set(numbered)].sort()).toEqual([
                'A Memory',
                'A Scene of the Story',
                'Fourside, Monotoli Building',
                'Monkey Caves',
                'Pyramid',
                'Stonehenge Base',
            ]);
            const all = [...pins.values()].flat();
            const opened = all.flatMap(p => p.opensPlace ?? []);
            expect(opened.length).toBeGreaterThan(300);
            expect(opened.filter(id => !pins.has(id))).toEqual([]);
            const heard = all.filter(p => p.id.startsWith('sanctuary-'));
            expect(heard.map(p => p.id).sort()).toHaveLength(8);
            for (const { id, place, pin } of STEPS) {
                const there = need(pins.get(place), `${id}: no ${place}`);
                if (pin !== undefined) expect(there.map(p => p.id), id).toContain(pin);
            }
        },
        ALL_MS,
    );
});
