import fs from 'node:fs';
import path from 'node:path';
import { createEvaluationContext, evaluate, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { foeRecord } from './foe-table.js';
import { FOE_AREAS } from './foe-areas.js';
import { FOES } from './foes.js';
import { TAKEN_BACK } from './guide.js';
import { happened } from './marks.js';
import { BEEN_THERE } from './names.js';
import { meterWords } from './on-screen-picture.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';
import { STEPS } from './steps.js';

/* The running game's own memory over a walk and its fights, where it is at hand (.env.local.example). */

const RUN = process.env.EB_RUN;
const ROM = process.env.EB_ROM;
/* one look at a save of the game's last part */
const LATE = 'late.ram';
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

    it('EB-40, EB-55: a save near the end has the mark of every step behind it, and of every place', () => {
        const bytes = fs.readFileSync(path.join(folder, LATE));
        const game = new FakeGame();
        game.ram.set(bytes.subarray(0, IMAGE));
        /* it says where he is once nothing has changed for a while */
        const seen = [0, FRAMES, 2 * FRAMES].map(frames => {
            game.ram[2] = frames;
            return game.look();
        });
        const state = need(seen.at(-1), 'nothing is said of it');
        const has = (mark: number): boolean => evaluate(happened(mark), state) === 'met';
        const last = Math.max(...STEPS.map(({ over }, i) => (over.some(has) ? i : -1)));
        expect(last).toBeGreaterThan(STEPS.length - 10);
        const without = STEPS.slice(0, last + 1).filter(
            ({ over }) => over.length > 0 && !over.some(has) && !over.some(mark => TAKEN_BACK.has(mark)),
        );
        expect(without.map(s => s.id)).toEqual([]);
        const unseen = [...BEEN_THERE].filter(([, mark]) => !has(mark));
        expect(unseen).toEqual([]);
        const context = createEvaluationContext(pack.catalogue, state);
        const untold = [...FOE_AREAS.values()].filter(({ been }) => evaluate(been, state, context) !== 'met');
        /* he stands in the last of them, and its mark is made at its end */
        expect(untold.map(a => a.name)).toEqual(['Cave of the Past']);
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
