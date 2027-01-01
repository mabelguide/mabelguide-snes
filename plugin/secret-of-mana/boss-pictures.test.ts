import { guard } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { Cartridge, hirom } from '../console/rom.js';
import type { Picture } from '../console/tiles.js';
import { bossPicture } from './boss-pictures.js';
import { stageOf, unpackPairs } from './boss-stage.js';
import { BOSS_AT, madeUpCartridge, PACKED_TILE, word } from './cartridge.fixtures.js';

const MANTIS = 87;
const WALL = 88;
const BIRD = 93;
const BEAST = 127;

/** The made-up cartridge with some bytes of its own. */
function withBytes(
    ...all: readonly (readonly [at: number, bytes: readonly number[]])[]
): Cartridge {
    const rom = madeUpCartridge();
    for (const [at, bytes] of all) rom.set(bytes, at - 0xc00000);
    return new Cartridge(rom, hirom);
}
function drawn(rom: Cartridge, kind: number): Picture {
    const picture = bossPicture(rom, kind);
    guard(picture !== undefined, `no picture of ${kind}`);
    return picture ?? { width: 0, height: 0, pixels: new Uint8Array() };
}
const rowsOf = ({ width, height, pixels }: Picture): string[] =>
    Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (__, x) =>
            (pixels[(y * width + x) * 4 + 3] ?? 0) > 0 ? '#' : '.',
        ).join(''),
    );

describe('what a boss is unpacked from', () => {
    it('MANA-91: a byte of bits says for each byte whether it is new or the one before the last', () => {
        const packed = [0b11010000, 1, 2, 9];
        expect([...unpackPairs(at => packed[at] ?? 0, 8)]).toEqual([1, 2, 1, 9, 1, 9, 1, 9]);
    });

    it('MANA-91: a picture packed twice is unpacked twice, on to where the picture chip has it', () => {
        /* eight plain bytes, then eight more from eight back: the tile's own packing, and it again */
        const rom = withBytes(
            [BOSS_AT.orders, [29, ...word(0), 0xff]],
            [0xca9010, [1, 0, 0, 16, 7, ...PACKED_TILE, 0x80 | (5 << 4), 7]],
            [0xd0bc52 + 6, word(64)],
        );
        const { chip } = stageOf(rom, MANTIS);
        const tile = [
            ...Array.from({ length: 16 }, (_, i) => (i % 2 ? 0 : 0xff)),
            ...Array<number>(16).fill(0),
        ];
        expect([...chip.subarray(0xc000, 0xc040)]).toEqual([...tile, ...tile]);
    });

    it('MANA-91: a long picture goes on behind the hole in the store', () => {
        const rom = withBytes(
            [BOSS_AT.orders, [9, ...word(0), 0xff]],
            [0xd0bc52 + 4, [...word(0x3ff0), ...word(32)]],
        );
        const { store } = stageOf(rom, MANTIS);
        expect([...store.subarray(0x3ff0, 0x3ff2), store[0x4000]]).toEqual([0xff, 0, 0]);
        /* the tile's second half is empty: what was there before is gone */
        expect([...store.subarray(0x6000, 0x6010)]).toEqual(Array(16).fill(0));
        const split = stageOf(
            withBytes(
                [BOSS_AT.orders, [9, ...word(0), 0xff]],
                [0xd0bc52 + 4, [...word(0x3ff8), ...word(32)]],
            ),
            MANTIS,
        ).store;
        expect([split[0x3ffe], split[0x4000], split[0x6000], split[0x6008]]).toEqual([
            0xff, 0, 0xff, 0,
        ]);
    });

    it('MANA-91: an order with its own colours goes over those of the list, and a list without an end is refused', () => {
        const rom = withBytes(
            [BOSS_AT.orders, [1, ...word(1), ...word(8), 0xff]],
            [0xd0bb24 + 2, word(0x9100)],
            [0xc29100, [0, 0, ...word(0x1234)]],
        );
        expect(stageOf(rom, MANTIS).colours[8 * 16 + 1]).toBe(0x1234);
        expect(() =>
            stageOf(withBytes([BOSS_AT.orders, Array<number>(200).fill(2)]), MANTIS),
        ).toThrow(/has no end/);
    });
});

describe('how a boss is drawn', () => {
    it('MANA-91: from his squares, cut to what is drawn, turned over where the square is', () => {
        expect(rowsOf(drawn(withBytes(), MANTIS))).toEqual(Array(8).fill('########'));
        /* two squares: as it is, and turned over both ways a square further on */
        const two = withBytes([0xca9000, [2, 0, 0, 0, ...word(0), 16, 0, ...word(0xc000)]]);
        const rows = rowsOf(drawn(two, MANTIS));
        expect(rows[0]).toBe('########' + '.'.repeat(24));
        expect(rows[15]).toBe('.'.repeat(24) + '########');
    });

    it('MANA-91: what goes with him stands where the game puts it', () => {
        /* a leg either side and lower, and the head between them */
        const { width, height } = drawn(withBytes(), BIRD);
        expect([width, height]).toEqual([24, 20]);
    });

    it('MANA-91: the wall is patches of the ground layer, cut to the middle', () => {
        const patch = withBytes(
            [0xca9000, [1, 0xff, ...word(-160 & 0xffff), ...word(0), 0, 0, 40, 1, ...word(0x9100)]],
            [BOSS_AT.orders, [18, ...word(0), 0xff]],
            [0xd0bc52 + 4, word(0)],
            /* tile 0 with the colours of set 1, over and over */
            [0xc19100, [1, 0xc0, 0, 4, ...Array<number>(9).fill(0)]],
            [BOSS_AT.dyes, [1, 0, 0xff]],
        );
        const { width } = drawn(patch, WALL);
        expect(width).toBe(192);
    });

    it('MANA-91: one on the layer that turns has a byte to a square, and 256 colours', () => {
        const rom = withBytes(
            [0xca9000, [1, 0xff, ...word(0), ...word(0), 0, 0, 1, 1, ...word(0x9100)]],
            [0xc19100, [0, 0]],
            [0xca9010, [0xc0, 0x11, 0x11, 0, 0, 0, 0, 0, 0, 0]],
            [0xd0bc52 + 31 * 8 + 6, word(64)],
            [BOSS_AT.orders, [0xff]],
            [BOSS_AT.dyes, [1, 0, 0xff]],
        );
        const picture = drawn(rom, BEAST);
        expect([picture.width, picture.height]).toEqual([8, 8]);
    });

    it('MANA-91: nobody else is one', () => {
        expect(bossPicture(withBytes(), 0)).toBeUndefined();
    });
});
