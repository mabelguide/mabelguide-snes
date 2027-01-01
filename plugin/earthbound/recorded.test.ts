import fs from 'node:fs';
import path from 'node:path';
import type { GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { foeRecord } from './foe-table.js';
import { FOES } from './foes.js';
import { meterWords } from './on-screen-picture.js';
import { FakeGame } from './running.fixtures.js';

/* The running game's own memory over a walk and its fights, where it is at hand (.env.local.example). */

const RUN = process.env.EB_RUN;
const ROM = process.env.EB_ROM;
const IMAGE = 0x20000;
/* half a second of the game between two looks */
const FRAMES = 30;

describe.runIf(RUN && ROM)('a recorded walk', () => {
    const folder = RUN ?? '';
    const looks = (name: string): GameState[] => {
        const bytes = fs.readFileSync(path.join(folder, name));
        const game = new FakeGame();
        return Array.from({ length: Math.floor(bytes.length / IMAGE) }, (_, i) => {
            game.ram.set(bytes.subarray(i * IMAGE, (i + 1) * IMAGE));
            game.ram[2] = (i * FRAMES) & 0xff;
            return game.look();
        }).flatMap(state => state ?? []);
    };
    const runs = (folder ? fs.readdirSync(folder) : []).filter(name => name.endsWith('.ram'));

    it('EB-64: the box of HP and PP is laid out as the Manual draws it', () => {
        /* the layer the windows are on, a word for each tile, and the box's numbers */
        const LAYER = 0x7dfe;
        const ACROSS = 32;
        const LABELS = { hp: [0x3008, 0x3018], pp: [0x300a, 0x301a] } as const;
        let compared = 0;
        for (const name of runs) {
            const bytes = fs.readFileSync(path.join(folder, name));
            for (let at = 0; at + IMAGE <= bytes.length; at += IMAGE) {
                const ram = bytes.subarray(at, at + IMAGE);
                const words = Array.from({ length: ACROSS * 28 }, (_, i) =>
                    ram.readUInt16LE(LAYER + i * 2),
                );
                for (const kind of ['hp', 'pp'] as const)
                    for (const [i, word] of words.entries()) {
                        if (word !== LABELS[kind][0]) continue;
                        /* the three digits are tiles of their own: read them back, and lay them out again */
                        const digits = [2, 3, 4].map(n => ((words[i + n] ?? 0) & 0xff) >> 2);
                        /* a box on its way up is half drawn */
                        const isWhole = words[i + ACROSS] === LABELS[kind][1];
                        const isRolling = [2, 3, 4].some(n => ((words[i + n] ?? 0) & 3) !== 0);
                        if (isRolling || !isWhole) continue;
                        const value = Number(
                            digits.map(d => (d & 3) + ((d >> 3) << 2)).map(d => (d === 10 ? '' : d)).join(''),
                        );
                        const [upper, lower] = meterWords(kind, value);
                        expect(words.slice(i, i + 5), name).toEqual(upper);
                        expect(words.slice(i + ACROSS, i + ACROSS + 5), name).toEqual(lower);
                        compared++;
                    }
            }
        }
        expect(compared).toBeGreaterThan(0);
    });

    it('EB-50, EB-53: everybody about him is an enemy of the cartridge, with no more HP than it has there', () => {
        const rom = new Cartridge(
            new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))),
            hirom,
        );
        const met = { walking: 0, fighting: 0, hurt: 0 };
        for (const name of runs)
            for (const state of looks(name))
                for (const { id, label, health, x = 0, z = 0 } of state.enemies ?? []) {
                    const foe = need(
                        FOES.find(f => f.name === label),
                        `${name}: no enemy ${label}`,
                    );
                    const him = need(state.position, `${name}: nowhere`);
                    expect(Math.hypot(x - him.x, z - him.z), name).toBeLessThan(171);
                    if (!health) {
                        met.walking++;
                        continue;
                    }
                    met.fighting++;
                    const full = foe.numbers.map(number => foeRecord(rom, number).hp);
                    expect(full, `${name}: ${id}`).toContain(health.full);
                    expect(health.left).toBeLessThanOrEqual(need(health.full, 'no full'));
                    if (health.left < (health.full ?? 0)) met.hurt++;
                }
        /* and the walk has some of each, or this looked at nothing */
        expect(met.walking).toBeGreaterThan(0);
        expect(met.fighting).toBeGreaterThan(0);
        expect(met.hurt).toBeGreaterThan(0);
    });
});
