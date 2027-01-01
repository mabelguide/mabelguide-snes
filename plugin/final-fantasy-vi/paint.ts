import { TILE_PX as SMALL_PX, tilePixels } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { TILE_PX, type FieldMap } from './field.js';
import type { Rom } from './rom.js';

export const ENCODING = { format: 'webp', lossless: true } as const;

/*
 * A map's tiles as the picture chip puts them on the screen: three layers, each tile of them in front
 * or behind by its own bit, and some of them added to what is under them (glass, light, mist).
 */

const VRAM_BYTES = 0x10000;
/* where each part of a map's graphics goes in the picture chip's memory; a later one covers the end
 * of the one before */
const GRAPHICS_AT = [0x0000, 0x2000, 0x3000, 0x4000] as const;
const GRAPHICS_BYTES = 0x2000;
const MOVING_AT = 0x5000;
const MOVING_TILES = 16;
const MOVING_BYTES = 0x80;
const MOVING_RECORD_BYTES = 10;
const THIRD_AT = 0x6000;
const THIRD_KINDS = 64;
const THIRD_BYTES = 0x1000;
const TILES = 256;
const COLOURS = 128;
const CHANNEL_MAX = 31;
const PIXELS = TILE_PX * TILE_PX;

const FIRST = 1;
const SECOND = 2;
const THIRD = 4;
const BACKDROP = 0x20;
const BY_HALVES = 0x40;
const TAKE_AWAY = 0x80;

/** One layer's tile: for each pixel its colour's number (0 see-through), and 128 more where it is in front. */
type TilePixels = Uint8Array;
const IN_FRONT = 0x80;

/** Fills the picture chip's memory with a map's graphics, as they are when the map is entered. */
function graphicsOf(rom: Rom, map: FieldMap): { vram: Uint8Array; thirdColours: Uint8Array } {
    const vram = new Uint8Array(VRAM_BYTES);
    map.graphics.forEach((part, i) => {
        if (i === 3 && part === map.graphics[2]) return;
        vram.set(rom.part(rom.at(ROM.graphics, part), GRAPHICS_BYTES), GRAPHICS_AT[i]);
    });
    const third = rom.unpack(rom.at(ROM.thirdGraphics, map.thirdGraphics));
    vram.set(third.subarray(THIRD_KINDS, THIRD_KINDS + THIRD_BYTES), THIRD_AT);
    const moving = rom.at(ROM.movingTiles, map.moving);
    for (let i = 0; i < MOVING_TILES; i++) {
        /* its first picture of four */
        const picture = rom.word(moving + i * MOVING_RECORD_BYTES + 2);
        vram.set(
            rom.part(ROM.movingGraphics + picture, MOVING_BYTES),
            MOVING_AT + i * MOVING_BYTES,
        );
    }
    if (map.thirdMoving > 0) {
        const set = map.thirdMoving - 1;
        const record = rom.at(ROM.thirdMoving, set);
        const pictures = rom.unpack(rom.at(ROM.thirdMovingGraphics, set));
        const [size, first] = [rom.word(record + 2), rom.word(record + 4)];
        vram.set(pictures.subarray(first, first + size), THIRD_AT);
    }
    return { vram, thirdColours: third.subarray(0, THIRD_KINDS) };
}

/** Draws a map's tiles, each combination of the three layers once. */
export class Painter {
    private readonly vram: Uint8Array;
    private readonly thirdColours: Uint8Array;
    private readonly tileSets: readonly [Uint8Array, Uint8Array];
    /** red, green and blue of each colour, 0 to 31, as the chip adds them */
    private readonly colours: Uint8Array;
    private readonly small = new Map<number, Uint8Array>();
    private readonly layerTiles: ReadonlyArray<Map<number, TilePixels>> = [
        new Map(),
        new Map(),
        new Map(),
    ];
    private readonly whole = new Map<number, Uint32Array>();

    constructor(
        rom: Rom,
        private readonly map: FieldMap,
    ) {
        ({ vram: this.vram, thirdColours: this.thirdColours } = graphicsOf(rom, map));
        const tileSet = (n: number): Uint8Array => rom.unpack(rom.at(ROM.tileSets, n));
        this.tileSets = [tileSet(map.tileSets[0]), tileSet(map.tileSets[1])];
        this.colours = new Uint8Array(COLOURS * 3);
        const palette = ROM.palettes + map.palette * COLOURS * 2;
        /* the first is what shows where nothing is drawn: always black */
        for (let i = 1; i < COLOURS; i++) {
            const colour = rom.word(palette + i * 2);
            for (let c = 0; c < 3; c++) this.colours[i * 3 + c] = (colour >> (5 * c)) & CHANNEL_MAX;
        }
    }

    private smallTile(at: number, planes: 2 | 4): Uint8Array {
        const known = this.small.get(at);
        if (known) return known;
        const pixels = tilePixels(this.vram, at, planes);
        this.small.set(at, pixels);
        return pixels;
    }

    /* four small tiles, by their words: which, its colours, in front or behind, and turned or not */
    private assemble(words: readonly number[], planes: 2 | 4, base: number): TilePixels {
        const out = new Uint8Array(PIXELS);
        words.forEach((word, quarter) => {
            const pixels = this.smallTile(base + (word & 0x3ff) * planes * SMALL_PX, planes);
            const colours = ((word >> 10) & 7) << planes;
            const front = (word & 0x2000) !== 0 ? IN_FRONT : 0;
            const turnX = (word & 0x4000) !== 0 ? 7 : 0;
            const turnY = (word & 0x8000) !== 0 ? 7 : 0;
            const corner = (quarter & 1) * SMALL_PX + (quarter >> 1) * SMALL_PX * TILE_PX;
            for (let i = 0; i < SMALL_PX * SMALL_PX; i++) {
                const colour = pixels[((i >> 3) ^ turnY) * SMALL_PX + ((i & 7) ^ turnX)] ?? 0;
                if (colour !== 0)
                    out[corner + (i >> 3) * TILE_PX + (i & 7)] = (colours + colour) | front;
            }
        });
        return out;
    }

    private layerTile(layer: 0 | 1 | 2, tile: number): TilePixels {
        const known = this.layerTiles[layer]?.get(tile);
        if (known) return known;
        const pixels = layer === 2 ? this.thirdTile(tile) : this.usualTile(layer, tile);
        this.layerTiles[layer]?.set(tile, pixels);
        return pixels;
    }

    private usualTile(layer: 0 | 1, tile: number): TilePixels {
        const set = this.tileSets[layer];
        /* the low byte of every word, then the high byte of each */
        const words = [0, 1, 2, 3].map(quarter => {
            const at = quarter * TILES + tile;
            return (set[at] ?? 0) | ((set[at + 4 * TILES] ?? 0) << 8);
        });
        return this.assemble(words, 4, 0);
    }

    private thirdTile(tile: number): TilePixels {
        const kind = tile & (THIRD_KINDS - 1);
        const colours = (this.thirdColours[kind] ?? 0) & 0x1c;
        const front = this.map.isThirdOver ? 0x20 : 0;
        const high = (((tile & 0xc0) | colours | front) << 8) >>> 0;
        /* a turned tile has its small ones change places too */
        const swap = ((tile & 0x40) !== 0 ? 1 : 0) | ((tile & 0x80) !== 0 ? 2 : 0);
        return this.assemble(
            [0, 1, 2, 3].map(quarter => high | (kind * 4 + (quarter ^ swap))),
            2,
            THIRD_AT,
        );
    }

    /** What one sees of three tiles that lie on each other: its pixels, red in the lowest byte. */
    tile(first: number, second: number, third: number): Uint32Array {
        const key = first | (second << 8) | (third << 16);
        const known = this.whole.get(key);
        if (known) return known;
        const { how, seen, added } = this.map.blending;
        const layers = [
            this.layerTile(0, first),
            this.layerTile(1, second),
            this.layerTile(2, third),
        ] as const;
        const out = new Uint32Array(PIXELS);
        for (let i = 0; i < PIXELS; i++) {
            const pixels = [layers[0][i] ?? 0, layers[1][i] ?? 0, layers[2][i] ?? 0] as const;
            const top = this.topOf(pixels, seen);
            const under = (how & top.layer) !== 0 ? this.topOf(pixels, added) : null;
            out[i] = this.mixed(top.colour, under === null ? null : under.colour);
        }
        this.whole.set(key, out);
        return out;
    }

    /* the front one of the layers asked for, by the chip's own order */
    private topOf(
        [a, b, c]: readonly [number, number, number],
        among: number,
    ): { layer: number; colour: number } {
        const one = (among & FIRST) !== 0 ? a : 0;
        const two = (among & SECOND) !== 0 ? b : 0;
        const three = (among & THIRD) !== 0 ? c : 0;
        if ((three & IN_FRONT) !== 0) return { layer: THIRD, colour: three & 0x7f };
        if ((one & IN_FRONT) !== 0) return { layer: FIRST, colour: one & 0x7f };
        if ((two & IN_FRONT) !== 0) return { layer: SECOND, colour: two & 0x7f };
        if (one !== 0) return { layer: FIRST, colour: one };
        if (two !== 0) return { layer: SECOND, colour: two };
        if (three !== 0) return { layer: THIRD, colour: three };
        return { layer: BACKDROP, colour: 0 };
    }

    /* `under` is null where nothing is added; its colour 0 is black, and halves nothing */
    private mixed(colour: number, under: number | null): number {
        const { how } = this.map.blending;
        let out = 0xff000000;
        for (let c = 0; c < 3; c++) {
            let value = this.colours[colour * 3 + c] ?? 0;
            if (under !== null) {
                const other = this.colours[under * 3 + c] ?? 0;
                value = (how & TAKE_AWAY) !== 0 ? value - other : value + other;
                if ((how & BY_HALVES) !== 0 && under !== 0) value >>= 1;
                value = Math.max(0, Math.min(CHANNEL_MAX, value));
            }
            out |= Math.round((value * 255) / CHANNEL_MAX) << (8 * c);
        }
        return out >>> 0;
    }
}
