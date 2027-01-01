import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { CONTROLS } from './controls.js';

/* Which buttons the game's own code asks for, where the cartridge is at hand (.env.local.example). */

const ROM = process.env.EB_ROM;
const MASKS: ReadonlyArray<readonly [button: string, mask: number]> = [
    ['B', 0x8000],
    ['Y', 0x4000],
    ['select', 0x2000],
    ['start', 0x1000],
    ['A', 0x80],
    ['X', 0x40],
    ['L', 0x20],
    ['R', 0x10],
];
const ALL_DIRECTIONS = 0xf00;
/* "take what was pressed just now, keep only": the word at 6D, then the buttons asked for */
const PRESSED = 0x6d;
const LOAD = 0xad;
const KEEP = 0x29;
const TEST_BYTES = 6;

describe.skipIf(!ROM)('the buttons the cartridge asks for', () => {
    const rom = new Cartridge(ROM ? new Uint8Array(fs.readFileSync(ROM)) : new Uint8Array(0), hirom);
    /* each test of the buttons just pressed, in the order the code has them */
    const asked = (from: number, to: number): string[][] => {
        const out: string[][] = [];
        for (let at = from; at < to; at++) {
            if (rom.byte(at) !== LOAD || rom.word(at + 1) !== PRESSED || rom.byte(at + 3) !== KEEP) continue;
            const mask = rom.word(at + 4);
            out.push(mask & ALL_DIRECTIONS ? ['dpad'] : MASKS.flatMap(([b, bit]) => (mask & bit ? [b] : [])));
            at += TEST_BYTES - 1;
        }
        return out;
    };
    const row = (entry: string, label: string) =>
        [
            ...need(
                CONTROLS.entries.find(e => e.id === `controls-${entry}`)?.rows?.find(r => r.label === label)?.buttons,
                label,
            ),
        ].sort();

    it('EB-60: each button does what the game’s code does with it', () => {
        /* the loop of a walk: the menu, HP and money, the town's map, and a look */
        expect(asked(0xc0b8de, 0xc0b918)).toEqual([['A'], ['B', 'select'], ['X'], ['L']]);
        expect([
            row('walking', 'The menu, and your money'),
            row('walking', 'HP and money at a glance'),
            row('walking', 'The town’s map'),
            row('walking', 'Talk or look, in one press'),
        ]).toEqual([['A'], ['B', 'select'], ['X'], ['L']]);
        /* before it: on the bicycle either gets him off. And its bell is rung as he rides */
        expect(asked(0xc0b874, 0xc0b880)).toEqual([row('bicycle', 'Get off')]);
        expect(asked(0xc04910, 0xc0491c)).toEqual([row('bicycle', 'Ring the bell')]);
        /* a list one chooses from, and a name that is typed */
        expect(asked(0xc11300, 0xc11330).map(b => [...b].sort())).toEqual([
            row('menus', 'Choose, and read on'),
            row('menus', 'Back'),
        ]);
        expect(asked(0xc1e9f0, 0xc1ea00)).toEqual([row('menus', 'Done, as you type a name')]);
    });
});
