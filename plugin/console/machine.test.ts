import { describe, expect, it } from 'vitest';
import { cartridgeNameOf, readCartridge } from './cartridge.js';
import { Machine } from './machine.js';
import { blankPicture, tileDrawer } from './tiles.js';

const BANK = 0x8000;
const RTL = 0x6b;
/* a cartridge of one bank, with a program of ours at its start */
const withProgram = (...program: number[]) => {
    const rom = new Uint8Array(BANK);
    rom.set([...program, RTL]);
    return new Machine(rom);
};
/* LDA #value, STA port */
const store = (port: number, value: number) => [0xa9, value, 0x8d, port & 0xff, port >> 8];

describe('the console', () => {
    it('has work RAM at 7E and 7F, and its first 8 KB in every low bank', () => {
        const machine = withProgram(...store(0x0123, 9));
        machine.run(0x008000);
        expect([machine.read(0x7e0123), machine.read(0x000123), machine.wram[0x123]]).toEqual([
            9, 9, 9,
        ]);
        machine.write(0x7f0000, 5);
        expect(machine.wram[0x10000]).toBe(5);
        /* the cartridge can't be written */
        machine.write(0x008000, 1);
        expect(machine.read(0x008000)).toBe(0xa9);
    });

    it("fills the picture chip's memory, by hand and by a copy", () => {
        const machine = withProgram(
            ...store(0x2115, 0x80),
            ...store(0x2116, 0x10),
            ...store(0x2117, 0x00),
            ...store(0x2118, 1),
            ...store(0x2119, 2),
            /* a copy of 4 bytes from 7E:0200, to the two ports in turn */
            ...store(0x4300, 0x01),
            ...store(0x4301, 0x18),
            ...store(0x4302, 0x00),
            ...store(0x4303, 0x02),
            ...store(0x4304, 0x7e),
            ...store(0x4305, 4),
            ...store(0x4306, 0),
            ...store(0x420b, 1),
        );
        machine.wram.set([3, 4, 5, 6], 0x200);
        machine.run(0x008000);
        expect([...machine.vram.subarray(0x20, 0x26)]).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it('multiplies and divides', () => {
        const machine = withProgram(
            ...store(0x4202, 200),
            ...store(0x4203, 3),
            ...[0xad, 0x16, 0x42, 0x85, 0x10, 0xad, 0x17, 0x42, 0x85, 0x11],
            ...store(0x4204, 100),
            ...store(0x4205, 0),
            ...store(0x4206, 7),
            ...[0xad, 0x14, 0x42, 0x85, 0x12, 0xad, 0x16, 0x42, 0x85, 0x13],
        );
        machine.run(0x008000);
        expect([machine.word(0x10), machine.wram[0x12], machine.wram[0x13]]).toEqual([600, 14, 2]);
    });
});

it('draws a tile turned either way, and leaves its first colour see-through', () => {
    const vram = new Uint8Array(0x10000);
    /* tile 1: its top left pixel is colour 1, the one beside it colour 8 */
    vram.set([0x80, 0], 32);
    vram.set([0, 0x40], 32 + 16);
    const colours = new Uint8Array(256 * 4).fill(255);
    colours.set([10, 0, 0, 255], 4);
    colours.set([80, 0, 0, 255], 8 * 4);
    const red = (word: number, x: number, y: number) => {
        const into = blankPicture(8, 8);
        tileDrawer({ vram, base: 0, colours }, into)(word, 0, 0);
        return into.pixels[(y * 8 + x) * 4];
    };
    expect([red(1, 0, 0), red(1, 1, 0), red(1, 2, 0)]).toEqual([10, 80, 0]);
    expect([red(0x4001, 7, 0), red(0x8001, 0, 7), red(0xc001, 6, 7)]).toEqual([10, 10, 80]);
});

it("reads a dump with or without a copier's header as one cartridge", () => {
    const rom = new Uint8Array(0x10000).map((_, i) => i * 7);
    rom.set(
        [...'A GAME'.padEnd(21)].map(c => c.charCodeAt(0)),
        0x7fc0,
    );
    rom.set([0x34, 0x12], 0x7fde);
    const file = (bytes: Uint8Array) => ({
        name: 'a.sfc',
        size: bytes.length,
        read: (from: number, length: number) => bytes.slice(from, from + length),
    });
    const dumped = new Uint8Array(512 + rom.length);
    dumped.set(rom, 512);
    for (const bytes of [rom, dumped]) {
        expect(cartridgeNameOf(file(bytes))).toEqual({ title: 'A GAME', checksum: 0x1234, version: rom[0x7fdb] });
        expect(readCartridge(file(bytes))).toEqual(rom);
    }
    expect(cartridgeNameOf(file(new Uint8Array(100)))).toBeNull();
});
