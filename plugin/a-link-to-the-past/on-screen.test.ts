import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { RAM, ROUTINE, SAVE } from './addresses.js';
import { fakeCartridge, fileOf } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { ON_SCREEN, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { DISPLAY, layDisplay } from './on-screen-picture.js';

const ROM = process.env.ALTTP_ROM;
const SNAPSHOTS = process.env.ALTTP_SNAPSHOTS;
/* the floor's number, which comes and goes by itself */
const FLOOR: readonly number[] = [0xf2, 0xf4, 0x132, 0x134].map(offset => offset / 2);
const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);

describe('the page of what is on the screen', () => {
    it('ALTTP-94: is a picture the size of the screen, with the line at its top laid over the ground', () => {
        const rom = fakeCartridge();
        const store = (offset: number) => [0x8f, offset & 0xff, offset >> 8, 0x7e];
        /* one word of the line, in the second row: tile 1, which the menus' loader makes a red page */
        const word = RAM.display + (DISPLAY.across + 3) * 2;
        rom.set([0xa9, 1, ...store(word), 0x6b], at(ROUTINE.layDisplay));
        const toChip = (port: number, value: number) => [0xa9, value, 0x8f, port & 0xff, 0x21, 0];
        const page = new Array<number>(8).fill(0).flatMap(() => [...toChip(0x18, 0xff), ...toChip(0x19, 0)]);
        rom.set(
            [...toChip(0x15, 0x80), ...toChip(0x16, 0x08), ...toChip(0x17, 0x70), ...page, 0x6b],
            at(ROUTINE.loadMenuTiles),
        );
        const [picture] = linkToThePastExtractor().buildAsset(ON_SCREEN_ICON, [fileOf(rom)]);
        if (picture?.kind !== 'image') throw new Error('no picture');
        expect(picture).toMatchObject({ ...SCREEN, id: ON_SCREEN.picture });
        const redAt = (x: number, y: number) => picture.pixels[(y * SCREEN.width + x) * 4] ?? 0;
        expect([redAt(24, 24), redAt(31, 31)]).toEqual([255, 255]);
        expect([redAt(23, 24), redAt(24, 23), redAt(24, 33)]).toEqual([0, 0, 0]);
    });

    it('ALTTP-94: names nothing he may still have to find, and puts each number on the picture', () => {
        for (const { label, text, at: place } of ON_SCREEN.callouts) {
            expect(text, label).not.toMatch(/hookshot|hammer|medallion|cane|cape|mirror/i);
            for (const part of place ?? []) {
                expect(part).toBeGreaterThan(0);
                expect(part).toBeLessThan(1);
            }
        }
    });

    it('ALTTP-94: says the floor shows on the side where the game puts its number, under the hearts', () => {
        const floor = need(ON_SCREEN.callouts.find(c => c.label === 'The floor'), 'no floor');
        const life = need(ON_SCREEN.callouts.find(c => c.label === 'Life')?.at, 'no hearts');
        for (const word of FLOOR) {
            const [column, line] = [word % 32, Math.floor(word / 32)];
            expect(Math.abs((column * 8) / SCREEN.width - life[0])).toBeLessThan(0.1);
            expect(line).toBeGreaterThan(2);
        }
        expect(floor.text).toMatch(/at the right, under your hearts/);
    });

    it('ALTTP-94: no number lies over another, or over the line it points at, on a phone', () => {
        /* the app's round numbers are 27 of the game's pixels wide where the page is narrowest */
        const ACROSS = 27;
        const LINE_ENDS = 34;
        const marks = ON_SCREEN.callouts.flatMap(({ label, at: place }) =>
            place ? [{ label, x: place[0] * SCREEN.width, y: place[1] * SCREEN.height }] : [],
        );
        expect(marks).toHaveLength(7);
        for (const [i, { label, x, y }] of marks.entries()) {
            expect(y - ACROSS / 2, label).toBeGreaterThan(LINE_ENDS);
            for (const other of marks.slice(i + 1))
                expect(Math.hypot(x - other.x, y - other.y), `${label} and ${other.label}`).toBeGreaterThanOrEqual(ACROSS);
        }
    });
});

describe.runIf(ROM && SNAPSHOTS)('the line at the top', () => {
    it('ALTTP-94: is laid out as a recorded game had it, from the same save', () => {
        const input = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
        const rom = input.read(input.size % 1024, input.size);
        const dir = need(SNAPSHOTS, 'no snapshots');
        let compared = 0;
        for (const name of fs.readdirSync(dir).filter(f => f.endsWith('.ram'))) {
            const ram = fs.readFileSync(path.join(dir, name));
            /* in play, in a room or in the open: elsewhere the line isn't as the save has it */
            if (ram[RAM.module] !== 0x07 && ram[RAM.module] !== 0x09) continue;
            const machine = new Machine(rom);
            machine.wram.set(ram.subarray(RAM.save, RAM.save + SAVE.bytes), RAM.save);
            machine.wram[RAM.picked] = ram[RAM.picked] ?? 0;
            const words = Array.from({ length: DISPLAY.words }, (_, i) => ram.readUInt16LE(RAM.display + i * 2));
            const others = (_: number, i: number) => !FLOOR.includes(i);
            expect(layDisplay(machine).filter(others), name).toEqual(words.filter(others));
            compared++;
        }
        expect(compared).toBeGreaterThan(0);
    });
});
