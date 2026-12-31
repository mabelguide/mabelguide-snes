import fs from 'node:fs';
import { need } from '../console/need.js';
import { describe, expect, it } from 'vitest';
import { fileOf } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { kindOf } from './map.js';
import { PALACES } from './palaces.js';
import { WORLDS } from './places.js';
import { stepPin, STEPS } from './walkthrough.js';
import { areasOf, blankWorld, drawArea, loadArea } from './overworld.js';
import { DARK, WORLD_PX } from './overworld-size.js';

/* Both worlds from your own US cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.ALTTP_ROM;
/* 80 areas are loaded and drawn: no time budget is under test */
const WORLDS_MS = 300_000;

describe.runIf(ROM)('the real cartridge', () => {
    const file = () => fileOf(fs.readFileSync(need(ROM, 'no cartridge')), 'game.sfc');

    it.each([0, DARK] as const)(
        'ALTTP-01, ALTTP-02: every area of world %i is loaded, and is a place to walk in',
        world => {
            const input = file();
            const rom = input.read(input.size % 1024, input.size);
            const areas = areasOf(rom, world);
            const covered = areas.reduce((n, a) => n + a.sizePx ** 2, 0);
            expect(covered).toBe(WORLD_PX ** 2);
            for (const area of areas) {
                const drawn = blankWorld();
                drawArea(loadArea(rom, area.index), area, drawn);
                const colours = new Set<number>();
                const kinds = new Set<string>();
                for (let i = 0; i < drawn.ground.length; i += 1) {
                    const [x, y] = [(i % 512) * 8, Math.floor(i / 512) * 8];
                    const inside =
                        x >= area.left &&
                        x < area.left + area.sizePx &&
                        y >= area.top &&
                        y < area.top + area.sizePx;
                    if (!inside) continue;
                    kinds.add(kindOf(drawn.ground[i] ?? 0));
                    const at = (y * WORLD_PX + x) * 4;
                    const [r = 0, g = 0, b = 0] = drawn.picture.pixels.subarray(at, at + 3);
                    colours.add((r << 16) | (g << 8) | b);
                }
                expect(colours.size, `area ${area.index}`).toBeGreaterThan(4);
                expect([...kinds], `area ${area.index}`).toEqual(
                    expect.arrayContaining(['ground', 'solid']),
                );
            }
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-04: each world has heart pieces to pin',
        () => {
            const extractor = linkToThePastExtractor();
            const input = file();
            for (const id of ['light-world', 'dark-world']) {
                const place = extractor.buildAsset(id, [input]).find(o => o.kind === 'location');
                const pins = place?.location.map?.layers[0]?.landmarks ?? [];
                expect(pins.filter(p => p.kind === 'poi').length).toBeGreaterThan(0);
            }
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-52: every step with a place has one pin there, on every floor that shows it',
        () => {
            const input = [file()];
            const extractor = linkToThePastExtractor();
            for (const { id: place } of [...WORLDS, ...PALACES]) {
                const built = extractor.buildAsset(place, input).find(o => o.kind === 'location');
                const layers = built?.location.map?.layers ?? [];
                for (const step of STEPS.filter(s => s.place === place && s.spot)) {
                    const goals = layers.map(
                        l => l.landmarks.filter(p => p.id === stepPin(step.id)).length,
                    );
                    expect(Math.max(...goals), step.id).toBe(1);
                    const names = layers.filter((_, i) => goals[i] === 1).map(l => l.name);
                    expect(new Set(names).size, step.id).toBe(1);
                }
            }
        },
        WORLDS_MS,
    );
});
