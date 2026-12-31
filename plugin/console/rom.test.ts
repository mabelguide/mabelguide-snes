import { describe, expect, it } from 'vitest';
import { Cartridge, hirom, lorom } from './rom.js';

/* three banks of 32 KB, each byte its bank's number but for the first two of each */
const bytes = Uint8Array.from({ length: 0x18000 }, (_, i) => i >> 15);
bytes.set([0x34, 0x12], 0x8000);
bytes.set([0x78, 0x56], 0x10000);

describe('a cartridge by the console’s addresses', () => {
    it('has 32 KB to a bank on the one board, and goes on from bank to bank', () => {
        const rom = new Cartridge(bytes, lorom);
        expect(rom.word(0x818000)).toBe(0x1234);
        /* the same bank, by its other number */
        expect(rom.word(0x018000)).toBe(0x1234);
        expect(rom.long(0x828000)).toBe(0x025678);
        expect([...rom.part(0x81ffff, 2)]).toEqual([1, 0x78]);
    });

    it('is the file from end to end on the other', () => {
        const rom = new Cartridge(bytes, hirom);
        expect(rom.word(0xc08000)).toBe(0x1234);
        expect(rom.word(0xc10000)).toBe(0x5678);
    });

    it('stops where the file does', () => {
        const rom = new Cartridge(bytes, lorom);
        expect(() => rom.byte(0x838000)).toThrow('not in the cartridge');
        expect(() => rom.word(0x82ffff)).toThrow('not in the cartridge');
        expect(() => rom.part(0x82ffff, 2)).toThrow('past the cartridge');
    });
});
