import { describe, expect, it } from 'vitest';
import { Rom } from './rom.js';

const unpack = (...bytes: number[]) => [...new Rom(new Uint8Array(bytes)).unpack(0x808000)];

/* each thing the format can say, by hand */
describe('SMETROID-01: packed data', () => {
    it.each<[string, number[], number[]]>([
        ['as it is', [0x02, 7, 8, 9, 0xff], [7, 8, 9]],
        ['one byte again', [0x23, 5, 0xff], [5, 5, 5, 5]],
        ['a pair again, cut short', [0x42, 1, 2, 0xff], [1, 2, 1]],
        ['counting up', [0x62, 0xfe, 0xff], [0xfe, 0xff, 0x00]],
        ['from its start', [0x02, 7, 8, 9, 0x81, 1, 0, 0xff], [7, 8, 9, 8, 9]],
        ['from its start, turned', [0x01, 0x0f, 0xf0, 0xa1, 0, 0, 0xff], [0x0f, 0xf0, 0xf0, 0x0f]],
        ['from a way back, over itself', [0x01, 1, 2, 0xc3, 2, 0xff], [1, 2, 1, 2, 1, 2]],
        ['a long count', [0xe4, 0x27, 3, 0xff], new Array<number>(40).fill(3)],
        ['long, from a way back, turned', [0x00, 1, 0xfc, 0x01, 1, 0xff], [1, 0xfe, 0x01]],
    ])('%s', (_, packed, whole) => {
        expect(unpack(...packed)).toEqual(whole);
    });

    it('stops where the file does', () => {
        expect(() => unpack(0x02, 7)).toThrow('ran past the cartridge');
    });
});
