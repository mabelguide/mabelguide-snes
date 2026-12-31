/*! Derived from monofuel/decompbound (MIT, Copyright (c) 2025 Author) */
import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { channelOf, TILE_PX, tilePixels } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { readMarkIs } from './marks.js';
import { unpack } from './unpack.js';
import { BLOCK_PX } from './sheet.js';

/* What the world is drawn with: twenty sets of drawings, their blocks, and the colours. */

const TILES_ACROSS = BLOCK_PX / TILE_PX;
export const TILES_A_BLOCK = TILES_ACROSS * TILES_ACROSS;
const TILE_BYTES = 32;
const TILE_NUMBER = 0x3ff;
const IN_FRONT = 0x2000;
/* the first of the tiles have a second part, which is drawn over people: 512 further on */
const HAVE_MORE = 0x180;
const MORE_AT = 0x200;
/* the colours of the world are the third group to the eighth: those before are the menus' */
const FIRST_COLOUR = 32;
const COLOURS = 96;
const COLOUR_BYTES = COLOURS * 2;
/* words of a set of colours that hold no colour: when another set stands in for it, and which */
const COLOURS_WHEN = 0;
const COLOURS_INSTEAD = 0x20;
const PALETTE_BANK = 0xda0000;
const MOST_STAND_INS = 8;
const OPAQUE = 0xff000000;

/** Whether something has happened in the story, by the number of its mark. */
export type Happened = (mark: number) => boolean;

/** Whether what the cartridge has beside a condition stands in for the ordinary by now. */
function standsIn(condition: number, happened: Happened): boolean {
    const is = readMarkIs(condition);
    return is !== null && happened(is.mark) === is.isMade;
}

export class Drawings {
    private readonly sets = new Map<number, { tiles: Uint8Array; blocks: Uint8Array }>();
    private readonly drawn = new Map<string, Uint32Array>();
    private readonly palettes = new Map<string, Uint32Array>();

    constructor(
        private readonly rom: Cartridge,
        private readonly happened: Happened,
    ) {}

    /** Which of the twenty sets of drawings a set of tiles uses. */
    setOf(tiles: number): number {
        return this.rom.word(ROM.drawings + tiles * 2);
    }

    private set(number: number) {
        const known = this.sets.get(number);
        if (known) return known;
        const blocks = unpack(this.rom, this.rom.long(ROM.blocks + number * 4));
        this.changeBlocks(number, blocks);
        const set = { tiles: unpack(this.rom, this.rom.long(ROM.graphics + number * 4)), blocks };
        this.sets.set(number, set);
        return set;
    }

    /** Puts in the blocks that stand in for others by now: a bridge, a ladder. */
    private changeBlocks(number: number, blocks: Uint8Array): void {
        const bytes = TILES_A_BLOCK * 2;
        let at = (ROM.changes & 0xff0000) | this.rom.word(ROM.changes + number * 2);
        for (;;) {
            const condition = this.rom.word(at);
            if (condition === 0) return;
            const count = this.rom.word(at + 2);
            for (let i = 0; i < count; i++) {
                const [to, from] = [0, 2].map(o => this.rom.word(at + 4 + i * 4 + o) * bytes);
                guard(to !== undefined && from !== undefined, 'a change of half a block');
                if (standsIn(condition, this.happened)) blocks.copyWithin(to, from, from + bytes);
            }
            at += 4 + count * 4;
        }
    }

    /** The colours of a sector's tiles, as the picture's own words; 0 for none. */
    private palette(tiles: number, colours: number): Uint32Array {
        const key = `${tiles} ${colours}`;
        const known = this.palettes.get(key);
        if (known) return known;
        let at = this.rom.long(ROM.palettes + tiles * 4) + colours * COLOUR_BYTES;
        for (let i = 0; ; i++) {
            guard(i < MOST_STAND_INS, 'colours that stand in for each other');
            const condition = this.rom.word(at + COLOURS_WHEN);
            if (!standsIn(condition, this.happened)) break;
            at = PALETTE_BANK | this.rom.word(at + COLOURS_INSTEAD);
        }
        const out = new Uint32Array(FIRST_COLOUR + COLOURS);
        for (let i = 0; i < COLOURS; i++) {
            if (i % 16 === 0) continue;
            const word = this.rom.word(at + i * 2);
            const [r, g, b] = [0, 1, 2].map(c => channelOf(word, c));
            out[FIRST_COLOUR + i] = (OPAQUE | ((b ?? 0) << 16) | ((g ?? 0) << 8) | (r ?? 0)) >>> 0;
        }
        this.palettes.set(key, out);
        return out;
    }

    /** A block as it is seen in a sector: 32 by 32 pixels, 0 where nothing is drawn. */
    block(tiles: number, colours: number, block: number): Uint32Array {
        const key = `${tiles} ${colours} ${block}`;
        const known = this.drawn.get(key);
        if (known) return known;
        const set = this.set(this.setOf(tiles));
        const palette = this.palette(tiles, colours);
        const out = new Uint32Array(BLOCK_PX * BLOCK_PX);
        for (let i = 0; i < TILES_A_BLOCK; i++) {
            const at = (block * TILES_A_BLOCK + i) * 2;
            const [low, high] = [set.blocks[at], set.blocks[at + 1]];
            guard(low !== undefined && high !== undefined, () => `no block ${block}`);
            this.tile(set.tiles, palette, low | (high << 8), {
                out,
                left: (i % TILES_ACROSS) * TILE_PX,
                top: Math.floor(i / TILES_ACROSS) * TILE_PX,
            });
        }
        this.drawn.set(key, out);
        return out;
    }

    private tile(
        graphics: Uint8Array,
        palette: Uint32Array,
        word: number,
        { out, left, top }: { out: Uint32Array; left: number; top: number },
    ): void {
        const tile = word & TILE_NUMBER;
        const first = tilePixels(graphics, tile * TILE_BYTES, 4);
        const more =
            tile < HAVE_MORE ? tilePixels(graphics, (tile + MORE_AT) * TILE_BYTES, 4) : null;
        const group = ((word >> 10) & 7) * 16;
        const turnX = (word & 0x4000) !== 0 ? TILE_PX - 1 : 0;
        const turnY = (word & 0x8000) !== 0 ? TILE_PX - 1 : 0;
        for (let i = 0; i < TILE_PX * TILE_PX; i++) {
            const over = more?.[i] ?? 0;
            const under = first[i] ?? 0;
            const colour = over !== 0 && ((word & IN_FRONT) === 0 || under === 0) ? over : under;
            if (colour === 0) continue;
            const x = left + ((i % TILE_PX) ^ turnX);
            const y = top + ((i >> 3) ^ turnY);
            out[y * BLOCK_PX + x] = palette[group + colour] ?? 0;
        }
    }
}
