import fs from 'node:fs';
import { Bytes } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { RAM } from './addresses.js';
import { FOE_KEYS } from './foe-names.js';
import { fightersIn, FOE_LIST_BYTES, FOES, type Fighter } from './foes-near.js';
import { readFoe } from './foes.js';
import { Rom } from './rom.js';

/* Two real fights as an emulator had them, every few blows, where they are at hand (.env.local.example). */

const RUN = process.env.FF6_RUN;
const ROM = process.env.FF6_ROM;
/** each file is the console's work RAM from here on */
const FROM = 0x2000;
const LISTS = /^(\d+)-fight(\d)-\w+-2000\.bin$/;
/* what the fight's window lists: each kind that is there, once */
const WINDOW = { at: 0x200d, lines: 4, none: 0xffff } as const;

interface Moment {
    readonly fight: string;
    readonly name: string;
    readonly foes: readonly Fighter[];
    readonly window: ReadonlySet<number>;
}

function moments(folder: string): Moment[] {
    return fs
        .readdirSync(folder)
        .sort()
        .flatMap(name => {
            const fight = LISTS.exec(name)?.[2];
            if (fight === undefined) return [];
            const ram = new Bytes(new Uint8Array(fs.readFileSync(`${folder}/${name}`)));
            const part = (at: number, length: number): Bytes =>
                ram.subarray(at - FROM, at - FROM + length);
            const foes = fightersIn(part(RAM.foes, FOE_LIST_BYTES), part(FOES.from, FOES.bytes));
            const lines = Array.from({ length: WINDOW.lines }, (_, i) =>
                part(WINDOW.at, 2 * WINDOW.lines).readUInt16LE(i * 2),
            );
            return [{ fight, name, foes, window: new Set(lines.filter(n => n !== WINDOW.none)) }];
        });
}

describe.runIf(RUN && ROM)('our own run of two fights', () => {
    const all = RUN ? moments(RUN) : [];
    const fights = [...new Set(all.map(m => m.fight))];

    it('FFVI-69: whoever is read is whom the game’s own window lists', () => {
        expect(fights.length).toBeGreaterThan(1);
        let listed = 0;
        for (const { name, foes, window } of all) {
            /* the window keeps the last of a kind for the blow that fells it */
            for (const { foe } of foes) expect(window, name).toContain(foe);
            if (foes.length > 0) listed++;
        }
        expect(listed).toBeGreaterThan(10);
    });

    it('FFVI-69: each begins whole, with the HP the cartridge gives it, and only ever loses', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        for (const fight of fights) {
            const [first, ...rest] = all.filter(m => m.fight === fight);
            const before = new Map(need(first, 'no moment').foes.map(f => [f.place, f]));
            /* nobody the window lists is missed */
            expect(new Set([...before.values()].map(f => f.foe))).toEqual(first?.window);
            expect(before.size).toBeGreaterThan(1);
            for (const { foe, left, full } of before.values()) {
                expect(FOE_KEYS.has(foe)).toBe(true);
                expect([left, full]).toEqual([readFoe(rom, foe).hp, readFoe(rom, foe).hp]);
            }
            for (const { name, foes } of rest) {
                for (const now of foes) {
                    const then = need(before.get(now.place), `${name}: who is this?`);
                    expect([now.foe, now.full], name).toEqual([then.foe, then.full]);
                    expect(now.left, name).toBeLessThanOrEqual(then.left);
                }
                for (const place of before.keys())
                    if (!foes.some(f => f.place === place)) before.delete(place);
                for (const now of foes) before.set(now.place, now);
            }
            expect(before.size, `fight ${fight} was won`).toBe(0);
        }
    });
});
