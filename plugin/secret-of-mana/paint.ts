import { channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import type { Maps, Screen } from './maps.js';
import { SHEET, type Layer } from './pieces.js';
import { TILES_A_BLOCK } from './tiles.js';

/*
 * A map as the console shows it: its two layers over each other, block by block, one of them mixed
 * into the other where the game asks for it (water one sees through, light from a window).
 */

export const BLOCK_PX = 16;
const NOTHING = -1;
const COLOUR_ROW = 16;
const MIX = { subtract: 0x80, half: 0x40, backdrop: 0x20 } as const;
const MOST = 31;

/** What is drawn at a dot: a colour's number, and which layer's. */
interface Shown {
    readonly colour: number;
    readonly layer: number;
}

export interface Ink {
    readonly vram: Uint8Array;
    readonly colours: Uint16Array;
    readonly blocks: readonly Uint16Array[];
    readonly screen: Screen;
}

export const inkOf = (maps: Maps, map: number): Ink => ({
    vram: maps.tiles(map),
    colours: maps.colours(map),
    blocks: [maps.blocks(map, 0), maps.blocks(map, 1)],
    screen: maps.screen(map),
});

const BLOCK_DOTS = BLOCK_PX * BLOCK_PX;

/** A block of a layer as colour numbers, a dot at a time; the high bit says a dot lies in front. */
function blockDots({ blocks, vram }: Ink, layer: number, block: number): Int16Array {
    const dots = new Int16Array(BLOCK_DOTS).fill(NOTHING);
    for (let i = 0; i < TILES_A_BLOCK; i++) {
        const word = blocks[layer]?.[block * TILES_A_BLOCK + i] ?? 0;
        const pixels = tilePixels(vram, (word & 0x3ff) * 32, 4);
        const start = (i >> 1) * TILE_PX * BLOCK_PX + (i & 1) * TILE_PX;
        const row = ((word >> 10) & 7) * COLOUR_ROW;
        const [turnX, turnY] = [(word & 0x4000) !== 0, (word & 0x8000) !== 0];
        const front = (word & 0x2000) !== 0 ? 0x100 : 0;
        for (let p = 0; p < pixels.length; p++) {
            const from = (turnY ? 7 - (p >> 3) : p >> 3) * TILE_PX + (turnX ? 7 - (p & 7) : p & 7);
            const colour = pixels[from] ?? 0;
            if (colour !== 0) dots[start + (p >> 3) * BLOCK_PX + (p & 7)] = front | (row + colour);
        }
    }
    return dots;
}

const BACKDROP: Shown = { colour: 0, layer: 5 };

/** The layer seen at a dot, of those a screen shows: a dot in front first, then the first layer. */
function seen(dots: readonly Int16Array[], at: number, shows: number): Shown {
    for (const front of [true, false])
        for (const [layer, of] of dots.entries()) {
            const dot = of[at] ?? NOTHING;
            if (dot !== NOTHING && (shows & (1 << layer)) !== 0 && dot >= 0x100 === front)
                return { colour: dot & 0xff, layer };
        }
    return BACKDROP;
}

export function mixed(a: number, b: number, mix: number, isHalved: boolean): number {
    let out = 0;
    for (const shift of [0, 5, 10]) {
        const [one, two] = [(a >> shift) & MOST, (b >> shift) & MOST];
        const sum = (mix & MIX.subtract) !== 0 ? Math.max(0, one - two) : one + two;
        out |= Math.min(MOST, isHalved ? sum >> 1 : sum) << shift;
    }
    return out;
}

/** What is seen where these blocks lie over each other, in the colours of a picture. */
function paintBlock(ink: Ink, blocks: readonly (number | null)[]): Uint8Array {
    const { screen, colours } = ink;
    const dots = blocks.map((block, layer) =>
        block === null ? new Int16Array() : blockDots(ink, layer, block),
    );
    const wordOf = ({ colour, layer }: Shown): number =>
        layer === BACKDROP.layer ? screen.backdrop : (colours[colour] ?? 0);
    const pixels = new Uint8Array(BLOCK_DOTS * 4);
    for (let at = 0; at < BLOCK_DOTS; at++) {
        const main = seen(dots, at, screen.main);
        let word = wordOf(main);
        if ((screen.mix & (1 << main.layer)) !== 0) {
            const under = seen(dots, at, screen.sub);
            const isEmpty = under.layer === BACKDROP.layer;
            word = mixed(
                word,
                isEmpty ? 0 : wordOf(under),
                screen.mix,
                (screen.mix & MIX.half) !== 0 && !isEmpty,
            );
        }
        for (let c = 0; c < 3; c++) pixels[at * 4 + c] = channelOf(word, c);
        pixels[at * 4 + 3] = 255;
    }
    return pixels;
}

/**
 * The layers over each other, as big as the one that is walked on. A map says the same few blocks
 * over and over: each two that lie over each other are painted once, and copied.
 */
export function paint(
    ink: Ink,
    layers: readonly (Layer | null)[],
    size: Pick<Layer, 'across' | 'down'>,
): Picture {
    const { across, down } = size;
    const [width, height] = [across * BLOCK_PX, down * BLOCK_PX];
    const pixels = new Uint8Array(width * height * 4);
    const painted = new Map<string, Uint8Array>();
    const rowBytes = BLOCK_PX * 4;
    for (let y = 0; y < down; y++)
        for (let x = 0; x < across; x++) {
            /* a layer smaller than the map comes again */
            const blocks = layers.map(
                l => l && (l.fields[(y % l.down) * SHEET + (x % l.across)] ?? 0),
            );
            const key = blocks.join();
            const block = painted.get(key) ?? paintBlock(ink, blocks);
            painted.set(key, block);
            for (let row = 0; row < BLOCK_PX; row++)
                pixels.set(
                    block.subarray(row * rowBytes, (row + 1) * rowBytes),
                    ((y * BLOCK_PX + row) * width + x * BLOCK_PX) * 4,
                );
        }
    return { width, height, pixels };
}
