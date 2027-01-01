import fs from 'node:fs';
import { parseSupportFile } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { BOSSES, namedOnMaps, ofCartridge, ofPack, share } from './counted.fixtures.js';
import { Maps } from './maps.js';
import { PASSED_BY, WALKED } from './ticked-by.fixtures.js';

/* The numbers support.json gives, held to the pack and to your own cartridge (.env.local.example). */

const ROM = process.env.SOM_ROM;
const { features } = parseSupportFile(
    fs.readFileSync(new URL('./support.json', import.meta.url), 'utf8'),
);
const recorded = (ids: readonly string[]) =>
    Object.fromEntries(ids.map(id => [id, features[id]?.count]));

describe('the counts of the support record', () => {
    it('MANA-81: are what the pack has, with what is missing by name', () => {
        const counts = ofPack();
        expect(Object.keys(counts).length).toBeGreaterThan(25);
        expect(recorded(Object.keys(counts))).toEqual(counts);
    });

    it('MANA-81: name each missing thing once, and the first ten of a great many', () => {
        const all = Array.from({ length: 130 }, (_, i) => i);
        const name = (i: number) => (i < 2 ? 'Cave' : `Cave ${i}`);
        expect(share(all.slice(0, 4), { has: i => i === 3, name })).toEqual({
            have: 1,
            of: 4,
            missing: ['Cave', 'Cave (2)', 'Cave 2'],
        });
        expect(share(all, { has: () => false, name }).missing).toHaveLength(10);
        expect(share(all, { has: () => true, name })).toEqual({ have: 130, of: 130 });
    });

    it.runIf(ROM !== undefined)('MANA-81: are what the cartridge has', () => {
        const maps = new Maps(fs.readFileSync(ROM ?? ''));
        const counts = ofCartridge(maps);
        expect(Object.keys(counts).length).toBeGreaterThan(8);
        expect(recorded(Object.keys(counts))).toEqual(counts);
        /* every boss counted stands on a map, two of them only where the last fights are; but one, whom a Tonpole
         * turns into once it is badly hurt */
        const all = [...WALKED, ...PASSED_BY.keys()];
        const met = new Set(all.flatMap(map => maps.things(map).map(({ kind }) => kind)));
        const BITING_LIZARD = 122;
        expect(BOSSES.filter(kind => !met.has(kind))).toEqual([BITING_LIZARD]);
    });

    it.runIf(ROM !== undefined)('MANA-81: everybody a scene names stands on a map', () => {
        const { have, of, missing } = namedOnMaps(new Maps(fs.readFileSync(ROM ?? '')));
        expect(missing).toBeUndefined();
        expect(features['map.people']?.note).toContain(`${have} of ${of}`);
    });
});
