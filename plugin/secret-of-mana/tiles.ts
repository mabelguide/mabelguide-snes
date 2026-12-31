import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';

/* What a map's ground is drawn with: tiles, sixteen by sixteen blocks of them, and colours. */

export const BLOCKS_A_SET = 192;
export const TILES_A_BLOCK = 4;
const TILE_BYTES = 32;
const TILE_NUMBER = 0x1fff;
const VRAM_BYTES = 0x10000;
const MOVING = { pieces: 8, at: 0x6c00, bytes: 0x80, apart: 0x200, which: 0x3f } as const;
export const COLOUR_ROWS = 7;
const COLOURS_A_ROW = 15;
const HALF_WORDS = BLOCKS_A_SET * TILES_A_BLOCK;

const CARTRIDGE_END = 0xe00000;

const bank = (long: number): number => long | 0xc00000;

/** The tiles of a set as they lie in the picture chip's memory, from its start. */
export function tilesOf(rom: Cartridge, tileSet: number): Uint8Array {
    const vram = new Uint8Array(VRAM_BYTES);
    const set = tileSet & 0x3f;
    const list = ROM.movingPieces + rom.byte(ROM.movingSets + set) * 2;
    const lists = ROM.tileSets & 0xff0000;
    const end = lists | rom.word(ROM.tileSets + set * 2 + 2);
    let to = 0;
    for (let at = lists | rom.word(ROM.tileSets + set * 2); at < end; at += 3) {
        const run = rom.word(at);
        const count = rom.byte(at + 2) + 1;
        to = sendRun(rom, vram, { kind: run >> 13, tile: run & TILE_NUMBER, count, to });
    }
    for (let i = 0; i < MOVING.pieces; i++) {
        const picture = rom.byte(list + i) & MOVING.which;
        vram.set(
            rom.part(ROM.movingPictures + picture * MOVING.apart, MOVING.bytes),
            MOVING.at + i * MOVING.bytes,
        );
    }
    return vram;
}

const BANK_BYTES = 0x10000;
const sameBank = (start: number, more: number): number =>
    start - (start % BANK_BYTES) + ((start + more) % BANK_BYTES);

interface Run {
    /** three bits: how many of a tile's four planes the cartridge has, and what the others are */
    readonly kind: number;
    readonly tile: number;
    readonly count: number;
    readonly to: number;
}

function sendRun(rom: Cartridge, vram: Uint8Array, { kind, tile, count, to }: Run): number {
    const startOf = (which: number): number => bank(rom.long(ROM.tileStarts + which * 3));
    if (kind >= 6) {
        const pairs = kind === 7 ? 2 : 1;
        const bytes = count * pairs * TILE_BYTES;
        const from = startOf(kind === 7 ? 3 : 2) + tile * pairs * TILE_BYTES;
        /* one set's last tile is past the cartridge's end, where nothing is drawn with it */
        vram.set(rom.part(from, Math.min(bytes, CARTRIDGE_END - from)), to);
        return to + bytes;
    }
    const hasThree = kind >= 4;
    const size = hasThree ? 24 : 16;
    const kept = startOf(hasThree ? 1 : 0) + tile * size;
    /* the game adds these up without the carry into the next bank, for tiles of two planes */
    const start = hasThree ? kept : sameBank(startOf(0), tile * size);
    const third = (kind & 2) !== 0 ? 0xff : 0;
    const fourth = (kind & 1) !== 0 ? 0xff : 0;
    for (let i = 0; i < count; i++) {
        const from = rom.part(start + i * size, size);
        const at = to + i * TILE_BYTES;
        vram.set(from.subarray(0, 16), at);
        for (let line = 0; line < 8; line++) {
            vram[at + 16 + line * 2] = hasThree ? (from[16 + line] ?? 0) : third;
            vram[at + 17 + line * 2] = fourth;
        }
    }
    return to + count * TILE_BYTES;
}

/** Reads a packed list bit by bit, the highest first. */
class Bits {
    private at = 0;
    constructor(
        private readonly rom: Cartridge,
        private readonly start: number,
    ) {}

    take(count: number): number {
        let out = 0;
        for (let i = 0; i < count; i++, this.at++) {
            const byte = this.rom.byte(this.start + (this.at >> 3));
            out = (out << 1) | ((byte >> (7 - (this.at & 7))) & 1);
        }
        return out;
    }
}

/**
 * The four tile words of each of a set's 384 blocks, told one after the other by how each differs
 * from the last.
 */
export function blocksOf(rom: Cartridge, set: number): Uint16Array {
    const bits = new Bits(rom, bank(rom.long(ROM.blocks + set * 3)));
    const out = new Uint16Array(HALF_WORDS * 2);
    let word = 0;
    for (let i = 0; i < out.length; i++) {
        word = nextWord(bits, word);
        out[i] = word;
    }
    return out;
}

const LESS = 64;
const signed = (six: number): number => (six >= LESS / 2 ? six - LESS : six);

function nextWord(bits: Bits, word: number): number {
    const code = bits.take(2);
    if (code === 0) return word;
    /* one more or one less of the low byte alone */
    if (code < 3) return (word & 0xff00) | ((word + (code === 1 ? 1 : -1)) & 0xff);
    const long = bits.take(2);
    if (long === 3) return bits.take(16);
    if (long === 0) return (word + bits.take(6)) & 0xffff;
    if (long === 1) return (word + bits.take(6) - LESS) & 0xffff;
    const look = bits.take(4);
    const dressed =
        look < 8 ? (word & ~0x1c00) | (look << 10) : (word & 0x1fff) | ((look & 7) << 13);
    return (dressed + signed(bits.take(6))) & 0xffff;
}

/** Seven rows of fifteen colours, as the console has them; a row's first is see-through. */
export function coloursOf(rom: Cartridge, set: number): Uint16Array {
    const out = new Uint16Array((COLOUR_ROWS + 1) * 16);
    const from = ROM.colours + set * COLOUR_ROWS * COLOURS_A_ROW * 2;
    for (let row = 0; row < COLOUR_ROWS; row++)
        for (let i = 0; i < COLOURS_A_ROW; i++)
            out[(row + 1) * 16 + i + 1] = rom.word(from + (row * COLOURS_A_ROW + i) * 2);
    guard(out.length === 128, 'eight rows of colours');
    return out;
}
