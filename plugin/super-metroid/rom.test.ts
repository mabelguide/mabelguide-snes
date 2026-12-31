import { describe, expect, it } from 'vitest';
import { doorsAt } from './blocks.js';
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

it('SMETROID-11: a door named again in the middle of a room is where the room ends', () => {
    /* two screens by one: door 3 at the right edge, and once more inside */
    const [across, down] = [32, 16];
    const blocks = new Uint16Array(across * down);
    const more = new Uint8Array(across * down);
    for (const at of [6 * across + 31, 7 * across + 31, 2 * across + 15]) {
        blocks[at] = 0x9000;
        more[at] = 3;
    }
    /* and a lift, which ends nowhere near an edge */
    const lift = 8 * across + 4;
    blocks[lift] = 0x9000;
    more[lift] = 1;
    expect(doorsAt({ blocks, more, behind: null }, across)).toEqual([
        { number: 3, x: 31.5 * 16, y: 7 * 16 },
        { number: 1, x: 4.5 * 16, y: 8.5 * 16 },
    ]);
});
