/*! Derived from monofuel/decompbound (MIT, Copyright (c) 2025 Author) */
import { guard, type AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';
import type { FoeRecord } from './foe-table.js';
import { unpack } from './unpack.js';

/* An enemy as it stands in a fight, from the player's cartridge. */

const ENTRY_BYTES = 5;
const SHAPE_AT = 4;
/* across and down, in the console's squares of 32 pixels, by the number of the shape */
const SHAPES: ReadonlyArray<readonly [across: number, down: number]> = [
    [0, 0],
    [1, 1],
    [2, 1],
    [1, 2],
    [2, 2],
    [4, 2],
    [4, 4],
];
const TILES_ACROSS = 4;
const TILES_A_SQUARE = TILES_ACROSS * TILES_ACROSS;
const SQUARE_PX = TILES_ACROSS * TILE_PX;
const TILE_BYTES = 32;
const COLOURS = 16;
const RGBA = 4;

/** Null for one the game never draws. */
export function drawFoe(rom: Cartridge, { picture, colours }: FoeRecord): Picture | null {
    if (picture === 0) return null;
    const entry = ROM.foePictures + (picture - 1) * ENTRY_BYTES;
    const [across, down] = SHAPES[rom.byte(entry + SHAPE_AT)] ?? [0, 0];
    guard(across > 0, () => `no shape for the drawing ${picture}`);
    const tiles = unpack(rom, rom.long(entry));
    guard(
        tiles.length >= across * down * TILES_A_SQUARE * TILE_BYTES,
        () => `the drawing ${picture} is cut short`,
    );
    const out = blankPicture(across * SQUARE_PX, down * SQUARE_PX);
    for (let i = 0; i < across * down * TILES_A_SQUARE; i++) {
        const [square, tile] = [Math.floor(i / TILES_A_SQUARE), i % TILES_A_SQUARE];
        const left = (square % across) * SQUARE_PX + (tile % TILES_ACROSS) * TILE_PX;
        const top =
            Math.floor(square / across) * SQUARE_PX + Math.floor(tile / TILES_ACROSS) * TILE_PX;
        tilePixels(tiles, i * TILE_BYTES, 4).forEach((number, n) => {
            if (number === 0) return;
            const colour = rom.word(ROM.foeColours + (colours * COLOURS + number) * 2);
            const at = ((top + (n >> 3)) * out.width + left + (n & 7)) * RGBA;
            out.pixels.set([channelOf(colour, 0), channelOf(colour, 1), channelOf(colour, 2), 255], at);
        });
    }
    return out;
}

/** Under the key its card has and its mark on the Map names: the app draws the mark with it. */
export const foePicture = (key: string, picture: Picture): AssetOutput => ({
    kind: 'image',
    id: key,
    purpose: 'actor',
    encoding: { format: 'webp', lossless: true },
    ...picture,
});
