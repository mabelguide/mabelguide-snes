import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';

/*
 * What the game unpacks before a boss comes in: his tiles and his colours, by a short list of orders of
 * his own. How the lists and the two packings go is from jeff-strutb/secretofmana (CC0-1.0); the code is ours.
 */

/** The first kind that has such a list. */
const FIRST = 84;
const WORD = 2;
const MEMORY_BYTES = 0x10000;
const COLOURS_A_SET = 16;
const COLOUR_SETS = 16;
const SET_BYTES = COLOURS_A_SET * WORD;
const PICTURE_BYTES = 8;
const OF_PICTURE = { bank: 0, from: 2, to: 4, size: 6 } as const;
const DESCRIBED_BYTES = WORD;
const END = 0xff;
const MOST_ORDERS = 64;

const ORDER = {
    colours: [0, 1],
    toStore: [9, 17],
    toChip: 18,
    boss: 25,
    turning: 26,
    twiceToChip: 29,
    twiceTurning: 30,
} as const;
/* the words behind an order, where there are any */
const WORDS = new Map<number, number>([
    ...[0, 1, 4, 19, 22].map(order => [order, 2] as const),
    ...[8, 18, 20, 21, 25, 26, 28, 29, 30].map(order => [order, 1] as const),
    ...Array.from({ length: 9 }, (_, i) => [ORDER.toStore[0] + i, 1] as const),
]);

/* the store has a hole that the last of a long picture is put behind */
const HOLE = { from: 0x4000, to: 0x6000 } as const;

/* the one whose picture is chosen by code of its own as he comes: seen from the front */
const COMES_WITH: ReadonlyMap<number, number> = new Map([[127, 31]]);

/** The sizes a stretch may look back in the first packing, by its first byte. */
const FAR = [0x1f, 0x0f, 0x07, 0x03, 0x01, 0x00] as const;
const HEAD_BYTES = 4;
const COPY = 0x80;
const LEAST_COPY = 3;

/** The cartridge's general packing: plain bytes, and stretches of what was unpacked before. */
function unpackStretches(rom: Cartridge, start: number): Uint8Array {
    const far = FAR[rom.byte(start)];
    guard(far !== undefined, 'not packed so');
    const shift = Math.log2((far ?? 0) + 1);
    const out = new Uint8Array((rom.byte(start + 2) << 8) | rom.byte(start + 3));
    let at = start + HEAD_BYTES;
    let to = 0;
    while (to < out.length) {
        const code = rom.byte(at++);
        if (code < COPY) {
            out.set(rom.part(at, code + 1), to);
            at += code + 1;
            to += code + 1;
            continue;
        }
        const count = ((code & 0x7f) >> shift) + LEAST_COPY;
        const back = (((code & (far ?? 0)) << 8) | rom.byte(at++)) + 1;
        for (let i = 0; i < count; i++, to++) out[to] = out[to - back] ?? 0;
    }
    return out;
}

/**
 * The bosses' own packing: a byte of bits, then for each, the highest first, the next byte or the one before the
 * last once more.
 */
export function unpackPairs(byteAt: (at: number) => number, size: number): Uint8Array {
    const out = new Uint8Array(Math.ceil(size / 8) * 8);
    let at = 0;
    for (let to = 0; to < out.length; to += 8) {
        const bits = byteAt(at++);
        for (let i = 0; i < 8; i++)
            out[to + i] = (bits >> (7 - i)) & 1 ? byteAt(at++) : (out[to + i - 2] ?? 0);
    }
    return out;
}

export interface Stage {
    /** the picture chip's memory */
    readonly chip: Uint8Array;
    /** work RAM that the tiles of the large ones are sent from, a few at a time */
    readonly store: Uint8Array;
    /** sixteen sets of sixteen colours */
    readonly colours: Uint16Array;
    /** how he looks and moves, where he is run by the common rules for bosses */
    readonly describedAt: number | undefined;
}

export function stageOf(rom: Cartridge, kind: number): Stage {
    const [chip, store] = [new Uint8Array(MEMORY_BYTES), new Uint8Array(MEMORY_BYTES)];
    const colours = new Uint16Array(COLOUR_SETS * COLOURS_A_SET);
    let describedAt: number | undefined;
    const listOf = (table: number): number =>
        ROM.bossLists | rom.word(table + (kind - FIRST) * WORD);
    const dye = (set: number, list: number): void => {
        const at = ROM.bossTables | rom.word(ROM.bossColours + list * WORD);
        for (let i = 0; i < SET_BYTES / WORD; i++)
            colours[set * COLOURS_A_SET + i] = rom.word(at + i * WORD);
    };
    const unpack = (order: number, number: number, toFirst?: number): void => {
        const entry = ROM.bossTiles + number * PICTURE_BYTES;
        const from = (rom.byte(entry + OF_PICTURE.bank) << 16) | rom.word(entry + OF_PICTURE.from);
        const to = toFirst ?? rom.word(entry + OF_PICTURE.to);
        const isTwice = order >= ORDER.twiceToChip;
        const once = isTwice ? unpackStretches(rom, from) : undefined;
        const bytes = unpackPairs(
            at => (once ? (once[at] ?? 0) : rom.byte(from + at)),
            rom.word(entry + OF_PICTURE.size),
        );
        if (order === ORDER.toChip || order === ORDER.twiceToChip) chip.set(bytes, to * WORD);
        else if (order === ORDER.turning || order === ORDER.twiceTurning)
            for (const [i, byte] of bytes.entries()) chip[(to + i) * WORD + 1] = byte;
        else {
            const room = to < HOLE.from ? HOLE.from - to : bytes.length;
            store.set(bytes.subarray(0, room), to);
            store.set(bytes.subarray(room), HOLE.to);
        }
    };
    const sets = listOf(ROM.bossDyes);
    for (let at = sets; at < sets + COLOUR_SETS * WORD && rom.byte(at) !== END; at += WORD)
        dye(rom.byte(at), rom.byte(at + 1));
    const comesWith = COMES_WITH.get(kind);
    if (comesWith !== undefined) unpack(ORDER.turning, comesWith, 0);
    let at = listOf(ROM.bossOrders);
    for (let i = 0; rom.byte(at) !== END; i++) {
        guard(i < MOST_ORDERS, () => `the list of kind ${kind} has no end`);
        const order = rom.byte(at);
        const first = rom.word(at + 1);
        if (order <= ORDER.colours[1]) dye(rom.word(at + 1 + WORD), first);
        else if (order === ORDER.boss)
            describedAt = ROM.bossTables | rom.word(ROM.bossLooks + first * DESCRIBED_BYTES);
        else if (
            (order >= ORDER.toStore[0] && order <= ORDER.toChip) ||
            order === ORDER.turning ||
            order >= ORDER.twiceToChip
        )
            unpack(order, first);
        at += 1 + (WORDS.get(order) ?? 0) * WORD;
    }
    return { chip, store, colours, describedAt };
}
