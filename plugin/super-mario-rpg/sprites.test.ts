import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { madeUpCartridge, SEEN, SOMEBODY, SPIKEY } from './cartridge.fixtures.js';
import { spritePicture } from './sprites.js';

const rom = new Cartridge(madeUpCartridge(), hirom);
const NOTHING = [0, 0, 0, 0];
const drawing = (sprite: number) => {
    const picture = need(spritePicture(rom, sprite), 'no picture');
    return {
        size: [picture.width, picture.height],
        at: (x: number, y: number) => [
            ...picture.pixels.slice((y * picture.width + x) * 4, (y * picture.width + x) * 4 + 4),
        ],
    };
};

describe('how somebody looks', () => {
    it('SMRPG-33: a grid, mirrored, with a tile past the 255th, in the sprite’s own row of colours', () => {
        const { size, at } = drawing(256 + SPIKEY);
        expect(size).toEqual([24, 24]);
        expect([at(23, 0), at(20, 7), at(19, 0)]).toEqual([SEEN.green, SEEN.green, NOTHING]);
        expect([at(0, 16), at(7, 23), at(8, 16)]).toEqual([SEEN.red, SEEN.red, NOTHING]);
    });

    it('SMRPG-33: squares laid anywhere, one of them another picture’s again, the front one first', () => {
        const { size, at } = drawing(SOMEBODY);
        /* red from 8 to 15 across, over green at the same spot; then green upside down at 24, a tile lower */
        expect(size).toEqual([20, 16]);
        expect([at(0, 0), at(7, 7), at(0, 8)]).toEqual([SEEN.red, SEEN.red, NOTHING]);
        expect([at(16, 8), at(19, 15), at(16, 0)]).toEqual([SEEN.green, SEEN.green, NOTHING]);
    });

    it('SMRPG-33: one with an empty record has none', () => {
        expect(spritePicture(rom, 300)).toBeNull();
    });
});
