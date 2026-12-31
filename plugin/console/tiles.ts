import type { Machine } from './machine.js';

/* The picture chip's 8 by 8 tiles, of sixteen colours or of four, drawn into a picture. */

export const TILE_PX = 8;
const RGBA = 4;
const COLOURS = 256;
const CHANNEL_MAX = 31;

/** Red, green or blue (`channel` 0 to 2) of one of the console's colours, 0 to 255. */
export const channelOf = (colour: number, channel: number): number =>
    Math.round((((colour >> (5 * channel)) & CHANNEL_MAX) * 255) / CHANNEL_MAX);

export interface Picture {
    readonly width: number;
    readonly height: number;
    /** RGBA, a row at a time */
    readonly pixels: Uint8Array;
}

/** The 256 colours in work RAM at `offset`, RGBA. */
export function coloursAt(machine: Machine, offset: number): Uint8Array {
    const out = new Uint8Array(COLOURS * RGBA);
    for (let i = 0; i < COLOURS; i++) {
        const colour = machine.word(offset + i * 2);
        for (let c = 0; c < 3; c++)
            out[i * RGBA + c] = channelOf(colour, c);
        out[i * RGBA + 3] = 255;
    }
    return out;
}

/** What tiles are drawn from: the chip's memory from `base`, and the colours. */
export interface TileSet {
    readonly vram: Uint8Array;
    readonly base: number;
    readonly colours: Uint8Array;
    /** bits to a pixel: sixteen colours, or the four of the layer the menus are on */
    readonly depth?: 4 | 2;
}

/**
 * The colour number of each of a tile's 64 pixels: `depth` bits to a pixel, two of them line by
 * line and then, for sixteen colours, the other two. The chip's memory goes round at its end.
 */
export function tilePixels(vram: Uint8Array, start: number, depth: 4 | 2): Uint8Array {
    const out = new Uint8Array(TILE_PX * TILE_PX);
    const byteAt = (at: number): number => vram[at & 0xffff] ?? 0;
    for (let y = 0; y < TILE_PX; y++) {
        const at = start + y * 2;
        const [a, b] = [byteAt(at), byteAt(at + 1)];
        const [c, d] = depth === 4 ? [byteAt(at + 16), byteAt(at + 17)] : [0, 0];
        for (let x = 0; x < TILE_PX; x++) {
            const bit = 7 - x;
            out[y * TILE_PX + x] =
                ((a >> bit) & 1) |
                (((b >> bit) & 1) << 1) |
                (((c >> bit) & 1) << 2) |
                (((d >> bit) & 1) << 3);
        }
    }
    return out;
}

/**
 * Draws tilemap words: which tile, its colours, and whether it is turned. The first colour of each
 * group is see-through, and leaves what is there.
 */
export function tileDrawer(
    set: TileSet,
    into: Picture,
): (word: number, x: number, y: number) => void {
    const known = new Map<number, Uint8Array>();
    const { vram, base, depth = 4 } = set;
    return (word, left, top) => {
        const tile = word & 0x3ff;
        const pixels = known.get(tile) ?? tilePixels(vram, base + tile * TILE_PX * depth, depth);
        known.set(tile, pixels);
        const colours = ((word >> 10) & 7) << depth;
        const turnX = (word & 0x4000) !== 0 ? TILE_PX - 1 : 0;
        const turnY = (word & 0x8000) !== 0 ? TILE_PX - 1 : 0;
        for (let i = 0; i < TILE_PX * TILE_PX; i++) {
            const colour = pixels[i] ?? 0;
            if (colour === 0) continue;
            const x = left + ((i % TILE_PX) ^ turnX);
            const y = top + ((i >> 3) ^ turnY);
            const from = (colours + colour) * RGBA;
            into.pixels.set(set.colours.subarray(from, from + RGBA), (y * into.width + x) * RGBA);
        }
    };
}

export const blankPicture = (width: number, height: number): Picture => ({
    width,
    height,
    pixels: new Uint8Array(width * height * RGBA),
});
