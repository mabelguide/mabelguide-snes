import fs from 'node:fs';
import path from 'node:path';
import { parseSupportFile } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ofCartridge, ofPack, ofRun } from './counted.fixtures.js';
import { Rom } from './rom.js';
import { FakeGame } from './running.fixtures.js';

/* The numbers support.json gives, held to the pack and to your own cartridge (.env.local.example). */

const ROM = process.env.SUPER_METROID_ROM;
/* work RAM as a whole run of the game had it, a file every few seconds */
const RUN = process.env.SUPER_METROID_RUN;
/* thousands of files are read: no time budget is under test */
const RUN_MS = 300_000;
const { features } = parseSupportFile(
    fs.readFileSync(new URL('./support.json', import.meta.url), 'utf8'),
);
const recorded = (ids: readonly string[]) =>
    Object.fromEntries(ids.map(id => [id, features[id]?.count]));

describe('the counts of the support record', () => {
    it('SMETROID-61: are what the pack has, with what is missing by name', () => {
        const counts = ofPack();
        expect(Object.keys(counts).length).toBeGreaterThan(25);
        expect(recorded(Object.keys(counts))).toEqual(counts);
    });

    it.runIf(ROM)('SMETROID-61: are what the cartridge has', () => {
        const counts = ofCartridge(new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')))));
        expect(Object.keys(counts).length).toBeGreaterThan(5);
        expect(recorded(Object.keys(counts))).toEqual(counts);
    });

    it.runIf(RUN)(
        'SMETROID-61: are what a recorded run of the game shows',
        () => {
            const dir = need(RUN, 'no run');
            const game = new FakeGame();
            const states = fs
                .readdirSync(dir)
                .filter(file => file.endsWith('.ram'))
                .sort()
                .flatMap(file => {
                    game.ram.set(fs.readFileSync(path.join(dir, file)));
                    return game.state() ?? [];
                });
            const counts = ofRun(states);
            expect(recorded(Object.keys(counts))).toEqual(counts);
        },
        RUN_MS,
    );
});
