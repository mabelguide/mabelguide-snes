/*! Derived from verdite-project/super-mario-rpg-disasm (MIT, Copyright (c) 2026 the tales-of-phantasia-disasm contributors) */
import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, tilePixels, TILE_PX, type Picture } from '../console/tiles.js';
import { need } from '../console/need.js';
import { ROM } from './addresses.js';
import type { Room } from './rooms.js';
import { coloursOnEntry } from './scripts.js';
import { blocksOf, unpack } from './unpack.js';

/*
 * A room's picture as the console's picture chip makes it: three layers of 64 by 64 squares, each
 * square four tiles, one over the other and some of them mixed.
 */

const SET_BYTES = 15;
const NO_BLOCK = 0xff;
export const SQUARES = 64;
export const SQUARE_PX = 16;
const LAYER_PX = SQUARES * SQUARE_PX;
const VRAM_BYTES = 0x8000;
/* where each block of tiles of the first two layers goes, and how much of it, in bytes */
const TILE_PARTS: ReadonlyArray<readonly [at: number, bytes: number]> = [
    [0x2000, 0x2000],
    [0x4000, 0x1000],
    [0x5000, 0x1000],
    [0x6000, 0x1000],
    [0x7000, 0x1000],
];
const THIRD_BYTES = 0x800;
/* the first two layers count their tiles from 256 on */
const FIRST_TILE = 0x100;
/* the numbers a set gives begin at these blocks of each run */
const FROM = { tiles: 72, metatiles: 32, tilemaps: 64 } as const;
const COLOURS_BYTES = 0xd4;
const ROWS = 7;
const ROW = 16;
const ROW_BYTES = (ROW - 1) * 2;
const RGBA = 4;
const METATILES_A_ROW = 16;

/* a pixel is its colour's number, 0 for none, with this bit where it stands in front */
const IN_FRONT = 0x80;

export interface Graphics {
    /** the number of a colour for each pixel, 128 more in front; a layer each */
    readonly layers: readonly Uint8Array[];
    readonly colours: readonly number[];
    /** the third layer's squares marked so stand in front of everything */
    readonly isThirdInFront: boolean;
    /** the block with its ground, and which of the two lists says what a cell of it is */
    readonly ground: number;
    readonly grounds: 0 | 1;
}

/** Everything on the cartridge that rooms are drawn from, unpacked once. */
export class GraphicsStore {
    private readonly runs;
    private last: { readonly set: number; readonly made: Graphics } | undefined;

    constructor(private readonly rom: Cartridge) {
        this.runs = {
            tiles: blocksOf(rom, ROM.tiles),
            tilemaps: blocksOf(rom, ROM.tilemaps),
            metatiles: blocksOf(rom, ROM.metatiles),
            ground: blocksOf(rom, ROM.ground),
        };
    }

    block(run: 'tiles' | 'tilemaps' | 'metatiles' | 'ground', number: number): Uint8Array {
        return unpack(this.rom, need(this.runs[run][number], `no block ${number} of ${run}`));
    }

    of({ graphics, number }: Room): Graphics {
        /* one is enough: rooms of a set are asked for together */
        if (this.last?.set !== graphics) this.last = { set: graphics, made: this.read(graphics) };
        const { made } = this.last;
        const colours = [...made.colours];
        for (const { row, rows, from } of coloursOnEntry(this.rom, number))
            for (let i = 0; i < rows && row + i <= ROWS; i++)
                /* spread-ok: a row has 16 colours */
                colours.splice((row + i) * ROW, ROW, ...this.row(ROM.colourRows + (from + i) * ROW_BYTES));
        return { ...made, colours };
    }

    private read(set: number): Graphics {
        const at = ROM.graphics + set * SET_BYTES;
        const byte = (i: number): number => this.rom.byte(at + i);
        const vram = new Uint8Array(VRAM_BYTES);
        const put = (block: number, to: number, bytes: number): void =>
            vram.set(this.block('tiles', block).subarray(0, bytes), to);
        if (byte(11) !== NO_BLOCK) put(byte(11), 0, THIRD_BYTES);
        for (const [i, [to, bytes]] of TILE_PARTS.entries())
            if (byte(i) !== NO_BLOCK) put(byte(i) + FROM.tiles, to, bytes);
        const layer = (metatiles: number, tilemap: number, isThird: boolean): Uint8Array =>
            drawLayer(
                vram,
                { metatiles: this.block('metatiles', metatiles), tilemap: this.block('tilemaps', tilemap) },
                isThird,
            );
        return {
            layers: [
                layer((byte(5) & 0x7f) + FROM.metatiles, byte(7) + FROM.tilemaps, false),
                layer((byte(6) & 0x7f) + FROM.metatiles, byte(8) + FROM.tilemaps, false),
                layer(byte(12), byte(13) & 0x3f, true),
            ],
            colours: this.colours(byte(10) & 0x7f),
            isThirdInFront: (byte(6) & 0x80) !== 0,
            ground: byte(9),
            grounds: byte(10) & 0x80 ? 1 : 0,
        };
    }

    /** 128 of them: the first of each row is see-through, but for the one behind it all */
    private colours(number: number): number[] {
        const at = ROM.colours + number * COLOURS_BYTES;
        const rows = [
            this.row(ROM.ownColours),
            ...Array.from({ length: ROWS }, (_, i) => this.row(at + 2 + i * ROW_BYTES)),
        ].flat();
        rows[0] = this.rom.word(at);
        return rows;
    }

    private row(from: number): number[] {
        return [0, ...Array.from({ length: ROW - 1 }, (_, i) => this.rom.word(from + i * 2))];
    }
}

function drawLayer(
    vram: Uint8Array,
    { metatiles, tilemap }: { readonly metatiles: Uint8Array; readonly tilemap: Uint8Array },
    isThird: boolean,
): Uint8Array {
    const out = new Uint8Array(LAYER_PX * LAYER_PX);
    const [depth, first] = isThird ? ([2, 0] as const) : ([4, FIRST_TILE] as const);
    const known = new Map<number, Uint8Array>();
    const pixelsOf = (tile: number): Uint8Array => {
        const pixels = known.get(tile) ?? tilePixels(vram, tile * TILE_PX * depth, depth);
        known.set(tile, pixels);
        return pixels;
    };
    const wordOf = (bytes: Uint8Array, i: number): number =>
        (bytes[i * 2] ?? 0) | ((bytes[i * 2 + 1] ?? 0) << 8);
    const drawTile = (word: number, left: number, top: number): void => {
        const pixels = pixelsOf((word + first) & 0x3ff);
        const row = (((word + first) >> 10) & 7) << depth;
        const front = word & 0x2000 ? IN_FRONT : 0;
        const [turnX, turnY] = [word & 0x4000 ? 7 : 0, word & 0x8000 ? 7 : 0];
        for (let i = 0; i < pixels.length; i++) {
            const colour = pixels[i] ?? 0;
            if (colour === 0) continue;
            const x = left + ((i & 7) ^ turnX);
            const y = top + ((i >> 3) ^ turnY);
            out[y * LAYER_PX + x] = (row + colour) | front;
        }
    };
    for (let square = 0; square < SQUARES * SQUARES; square++) {
        const n = isThird ? (tilemap[square] ?? 0) : wordOf(tilemap, square);
        const [left, top] = [(square % SQUARES) * SQUARE_PX, Math.floor(square / SQUARES) * SQUARE_PX];
        const at = Math.floor(n / METATILES_A_ROW) * METATILES_A_ROW * 4 + (n % METATILES_A_ROW) * 2;
        for (let i = 0; i < 4; i++) {
            const [right, down] = [i & 1, i >> 1];
            const word = wordOf(metatiles, at + right + down * METATILES_A_ROW * 2);
            drawTile(word, left + right * TILE_PX, top + down * TILE_PX);
        }
    }
    return out;
}

/* the chip's bits for the layers, and for how two pictures are mixed */
const LAYER_BITS = [1, 2, 4] as const;
const BACK_BIT = 0x20;
const HALF = 0x40;
const LESS = 0x80;

/** Which layer is seen where, front to back: the console's own order in this mode. */
const ORDER: ReadonlyArray<readonly [layer: 0 | 1 | 2, front: boolean]> = [
    [0, true],
    [1, true],
    [0, false],
    [1, false],
    [2, true],
    [2, false],
];
const THIRD_FIRST: typeof ORDER = [
    [2, true],
    [0, true],
    [1, true],
    [0, false],
    [1, false],
    [2, false],
];

export interface Painted extends Picture {
    /** 1 for each pixel with something drawn, 0 where only the sky or the colour behind it all shows */
    readonly drawn: Uint8Array;
}

/** One layer as a screen shows it, the part of it that is in front or the part that isn't. */
interface Look {
    readonly pixels: Uint8Array;
    readonly front: boolean;
    readonly bit: number;
    readonly right: number;
    readonly down: number;
}

const COLOUR = 0x7f;
const BIT_AT = 8;
/* what is seen is the layer's bit over the number of its colour, one number for both */
const BACK = BACK_BIT << BIT_AT;

/** The first that isn't see-through; the colour behind it all where none is. A picture asks this of
 * a million pixels in a sandbox with no compiler, so nothing is made on the way. */
function seenAt(looks: readonly Look[], x: number, y: number): number {
    for (const { pixels, front, bit, right, down } of looks) {
        const at = ((y + down) & (LAYER_PX - 1)) * LAYER_PX + ((x + right) & (LAYER_PX - 1));
        const pixel = pixels[at] ?? 0;
        if (pixel !== 0 && pixel >= IN_FRONT === front) return (bit << BIT_AT) | (pixel & COLOUR);
    }
    return BACK;
}

/** A room drawn within its own edges. */
export function paintRoom(graphics: Graphics, room: Room): Painted {
    const { layers, colours, isThirdInFront } = graphics;
    const { left, top, right, bottom, shifts, screens } = room;
    const picture = blankPicture((right - left + 1) * SQUARE_PX, (bottom - top + 1) * SQUARE_PX);
    const drawn = new Uint8Array(picture.width * picture.height);
    const looksOf = (shown: number): Look[] =>
        (isThirdInFront ? THIRD_FIRST : ORDER)
            .filter(([layer]) => shown & LAYER_BITS[layer])
            .map(([layer, front]) => {
                const [dx, dy] = shifts[layer] ?? [0, 0];
                return {
                    pixels: need(layers[layer], 'a layer'),
                    front,
                    bit: LAYER_BITS[layer],
                    right: dx * SQUARE_PX,
                    down: dy * SQUARE_PX,
                };
            });
    const sky = LAYER_BITS[2];
    const [main, sub, land] = [screens.main, screens.sub, screens.main & ~sky].map(looksOf);
    guard(main && sub && land, 'a screen has no looks');
    /* a third layer with no gap at all is a sky, and holds no two rooms together */
    const hasSky = !need(layers[2], 'a third layer').includes(0);
    const known = new Map<number, Uint8Array>();
    const mixed = (seen: number, under: number): Uint8Array => {
        const key = seen * BACK * 2 + under;
        const made = known.get(key) ?? mix(colours, { seen, under }, screens.math);
        known.set(key, made);
        return made;
    };
    let i = 0;
    for (let y = top * SQUARE_PX; y < (bottom + 1) * SQUARE_PX; y++)
        for (let x = left * SQUARE_PX; x < (right + 1) * SQUARE_PX; x++, i++) {
            const seen = seenAt(main, x, y);
            const bit = seen >> BIT_AT;
            const inFrontOfSky = hasSky && bit === sky ? seenAt(land, x, y) : seen;
            if (inFrontOfSky !== BACK) drawn[i] = 1;
            const under = screens.math & bit ? seenAt(sub, x, y) : BACK;
            picture.pixels.set(mixed(seen, under), i * RGBA);
        }
    return { ...picture, drawn };
}

/** With nothing under it, the chip adds its fixed colour, which is black here. */
function mix(
    colours: readonly number[],
    { seen, under }: { readonly seen: number; readonly under: number },
    math: number,
): Uint8Array {
    const [colour, other] = [seen, under].map(one => colours[one & COLOUR] ?? 0);
    const channels = [0, 5, 10].map(at => {
        const own = (need(colour, 'a colour') >> at) & 31;
        if (under === BACK) return own;
        const below = (need(other, 'a colour') >> at) & 31;
        const sum = math & LESS ? Math.max(0, own - below) : own + below;
        return Math.min(31, math & HALF ? sum >> 1 : sum);
    });
    return Uint8Array.from([...channels.map(c => channelOf(c, 0)), 255]);
}
