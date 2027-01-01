import fs from 'node:fs';
import path from 'node:path';
import { parseSupportFile, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { ofCartridge, ofPack, ofRun, share } from './counted.fixtures.js';
import { Gazetteer } from './gazetteer.js';
import { FakeGame } from './running.fixtures.js';

/* The numbers support.json gives, held to the pack, to your own cartridge and to what was seen of the running game
 * (.env.local.example). */

const ROM = process.env.EB_ROM;
const RUN = process.env.EB_RUN;
/* a look at each place and each fight, three images of work RAM each, half a second of the game apart */
const PLACES = path.join(RUN ?? '', 'places.ram');
const FIGHTS = path.join(RUN ?? '', 'fights.ram');
/* the moment every one of the fights was started from: a fight is told of in the place he was last seen in */
const BEFORE = path.join(RUN ?? '', 'late.ram');
const IMAGE = 0x20000;
const LOOKS = 3;
const FRAMES = 30;
const { features } = parseSupportFile(
    fs.readFileSync(new URL('./support.json', import.meta.url), 'utf8'),
);
const recorded = (ids: readonly string[]) =>
    Object.fromEntries(ids.map(id => [id, features[id]?.count]));
const gazetteer = (): Gazetteer => new Gazetteer(new Uint8Array(fs.readFileSync(ROM ?? '')));

/** What the reader says of the last look at each, as if the game had come there from `before`. */
function lastLooks(file: string, before: Buffer | null): GameState[] {
    const bytes = fs.readFileSync(file);
    return Array.from({ length: bytes.length / IMAGE / LOOKS }, (_, i) => {
        const game = new FakeGame();
        const images = Array.from({ length: LOOKS }, (_look, look) => {
            const from = (i * LOOKS + look) * IMAGE;
            return bytes.subarray(from, from + IMAGE);
        });
        const shown = [...(before ? Array.from({ length: LOOKS }, () => before) : []), ...images];
        const seen = shown.map((image, look) => {
            game.ram.set(image);
            game.ram[2] = look * FRAMES;
            return game.look();
        });
        return seen.at(-1);
    }).flatMap(state => state ?? []);
}

describe('the counts of the support record', () => {
    it('EB-85: are what the pack has, with what is missing by name', () => {
        const counts = ofPack();
        expect(Object.keys(counts).length).toBeGreaterThan(25);
        expect(recorded(Object.keys(counts))).toEqual(counts);
    });

    it('EB-85: name each missing thing once, and the first ten of a great many', () => {
        const all = Array.from({ length: 130 }, (_, i) => i);
        const name = (i: number): string => (i < 2 ? 'House' : `House ${i}`);
        expect(share(all.slice(0, 4), { has: i => i === 3, name })).toEqual({
            have: 1,
            of: 4,
            missing: ['House', 'House (2)', 'House 2'],
        });
        expect(share(all, { has: () => false, name }).missing).toHaveLength(10);
        expect(share(all, { has: () => true, name })).toEqual({ have: 130, of: 130 });
    });

    it.runIf(ROM)('EB-85: are what the cartridge has', () => {
        const counts = ofCartridge(gazetteer());
        expect(Object.keys(counts).length).toBeGreaterThan(15);
        expect(recorded(Object.keys(counts))).toEqual(counts);
    });

    it.runIf(ROM && RUN && [PLACES, FIGHTS, BEFORE].every(file => fs.existsSync(file)))(
        'EB-85: are what was seen of the running game, in each place and with each enemy',
        () => {
            const counts = ofRun(
                [
                    ...lastLooks(PLACES, null),
                    ...lastLooks(FIGHTS, fs.readFileSync(BEFORE).subarray(0, IMAGE)),
                ],
                gazetteer(),
            );
            expect(recorded(Object.keys(counts))).toEqual(counts);
        },
    );
});
