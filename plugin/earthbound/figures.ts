/*! Derived from monofuel/decompbound (MIT, Copyright (c) 2025 Author) */
import { guard, type AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';

/* How somebody looks as they walk about, standing still and facing us, from the player's cartridge. */

const POINTER = 4;
/* a figure's record: how high and wide it is in tiles, its colours, and where its drawings are */
const FIGURE = { high: 0, wide: 1, colours: 3, bank: 8, drawings: 9 } as const;
/* up, right, down and left, each in two steps */
const FACING_US = 4;
const TURNED = 1;
const DRAWING = 0xfff0;
const TILE_BYTES = 32;
const COLOURS = 16;
const RGBA = 4;

export const figureId = (figure: number): string => `figure-${figure}`;

export function drawFigure(rom: Cartridge, figure: number): Picture {
    const at = rom.long(ROM.figures + figure * POINTER);
    const [down, across] = [rom.byte(at + FIGURE.high), rom.byte(at + FIGURE.wide) >> 4];
    guard(down > 0 && across > 0, () => `the figure ${figure} has no shape`);
    const colours = ROM.figureColours + ((rom.byte(at + FIGURE.colours) >> 1) & 7) * COLOURS * 2;
    const drawing = rom.word(at + FIGURE.drawings + FACING_US * 2);
    const tiles = rom.part(
        (rom.byte(at + FIGURE.bank) << 16) | (drawing & DRAWING),
        across * down * TILE_BYTES,
    );
    const out = blankPicture(across * TILE_PX, down * TILE_PX);
    for (let i = 0; i < across * down; i++) {
        tilePixels(tiles, i * TILE_BYTES, 4).forEach((number, n) => {
            if (number === 0) return;
            const x = (i % across) * TILE_PX + (n & 7);
            const y = Math.floor(i / across) * TILE_PX + (n >> 3);
            const column = (drawing & TURNED) === 0 ? x : out.width - 1 - x;
            const colour = rom.word(colours + number * 2);
            out.pixels.set(
                [channelOf(colour, 0), channelOf(colour, 1), channelOf(colour, 2), 255],
                (y * out.width + column) * RGBA,
            );
        });
    }
    return out;
}

export const figurePicture = (rom: Cartridge, figure: number): AssetOutput => ({
    kind: 'image',
    id: figureId(figure),
    purpose: 'icon',
    encoding: { format: 'webp', lossless: true },
    ...drawFigure(rom, figure),
});
