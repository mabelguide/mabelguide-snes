import type { InputFile } from '@mabelguide/sdk';
import { ITEM_NAMES } from './names.js';

/*
 * A made-up cartridge laid out as the real one is: a field of two rooms and a way out, a cave with
 * a save point, and two worlds. The addresses are written out, not the tables' own, so a slip in
 * them shows. Nothing of the game is in it.
 */

const SIZE = 0x300000;
const BANKS = 0xc00000;
const MAPS = 415;

export const TOWN = 3;
export const CAVE = 4;
/** a map the game itself never names, though a door of it leads to the town */
export const STABLE = 15;
/* behaviours: ground, a wall, a doorway */
const GROUND = 2;
const WALL = 3;
const DOORWAY = 4;
const CHEST = 0x13;
const DARK = 1;
/* the town's list of behaviours, and the tile that is dark in it alone */
export const TOWN_KINDS = 7;
const DARK_WALL = 8;

/** The town's sheet, 16 by 16: a room at 1,1 and one at 8,2, dark of both kinds between them. */
export const TOWN_ROWS = [
    '................',
    '.WWWWW..........',
    '.WGCGW..WWWWWW..',
    '.WGGGWBBWGGGGW..',
    '.WWDWW..WGGGGW..',
    '........WWDWWW..',
    ...Array.from({ length: 10 }, () => '................'),
];
const CAVE_ROWS = Array.from({ length: 16 }, () => 'WGGGGGGGGGGGGGGW');
const TILES: Readonly<Record<string, number>> = {
    '.': DARK,
    B: DARK_WALL,
    G: GROUND,
    W: WALL,
    D: DOORWAY,
    C: CHEST,
};
export const sheetOfRows = (rows: readonly string[]): number[] =>
    rows.flatMap(row => [...row].map(c => TILES[c] ?? DARK));

/** The two bytes that say how each tile behaves. */
export function kinds(): number[] {
    const list = new Array<number>(512).fill(0);
    const set = (tile: number, first: number, second: number): void => {
        list[tile] = first;
        list[tile + 256] = second;
    };
    set(GROUND, 1, 0x0f);
    set(WALL, 7, 0);
    set(CHEST, 7, 0);
    set(DOORWAY, 0x21, 0x0f);
    return list;
}

/** Packs bytes as the game's are: a run of one byte is a repeat of the byte before it. */
export function pack(bytes: readonly number[]): number[] {
    const out: number[] = [];
    let marks = 0;
    let parts: number[] = [];
    let count = 0;
    const add = (part: readonly number[], isByte: boolean): void => {
        if (isByte) marks |= 1 << count;
        parts.push(...part);
        if (++count === 8) end();
    };
    const end = (): void => {
        if (count > 0) for (const byte of [marks, ...parts]) out.push(byte);
        [marks, parts, count] = [0, [], 0];
    };
    for (let at = 0; at < bytes.length;) {
        let run = 0;
        while (at > 0 && run < 34 && bytes[at + run] === bytes[at - 1]) run++;
        if (run >= 3) {
            const from = (0x7de + at - 1) % 0x800;
            add([from & 0xff, (from >> 8) | ((run - 3) << 3)], false);
            at += run;
        } else add([bytes[at++] ?? 0], true);
    }
    end();
    const length = out.length + 2;
    return [length & 0xff, length >> 8, ...out];
}

type Put = (address: number, bytes: readonly number[]) => void;

/** An enemy by chance, and the one of the story's first fight. */
export const FOE = 5;
export const STORY_FOE = 256;
/** one that another brings in midway, and one that is only fought for a bet */
export const LATE_FOE = 8;
export const BET_FOE = 9;
/** two battles: one the save marks, and one it leaves out */
export const MARKED_BATTLE = 9;
const LEFT_OUT_BATTLE = 10;

const page = (text: string): number[] =>
    [...text].map(c => {
        if (c === '\n') return 1;
        if (/[0-9]/.test(c)) return 0xb4 + Number(c);
        if (/[A-Z]/.test(c)) return 0x80 + c.charCodeAt(0) - 65;
        return /[a-z]/.test(c) ? 0x9a + c.charCodeAt(0) - 97 : 0xff;
    });

function putFoes(put: Put): void {
    const foe = (n: number, name: string, level: number, hp: number, weak: number): void => {
        put(0xcfc050 + n * 10, page(name.padEnd(10)));
        put(0xcf0000 + n * 32 + 8, [...word(hp), ...word(7), ...word(30), ...word(40), level]);
        put(0xcf0000 + n * 32 + 23, [2, 0, weak]);
        /* rarely a Dirk, else a Tonic, whichever way it is had */
        put(0xcf3000 + n * 4, [0, 232, 0, 232]);
    };
    foe(FOE, 'Mole', 3, 21, 1);
    foe(6, 'Mole', 8, 60, 1);
    foe(7, 'Unmet', 8, 60, 1);
    foe(STORY_FOE, 'Snail', 5, 1600, 0);
    foe(LATE_FOE, 'Late', 9, 70, 0);
    foe(BET_FOE, 'Betty', 9, 80, 0);
    foe(10, 'Never', 9, 90, 0);
    /* two lists of orders with nothing in them, and one's with three spells, the last one's line to the
     * third place, and somebody it only takes away */
    put(0xcf8700, [0xff, 0xff]);
    put(0xcf8400 + 7 * 2, word(2));
    put(0xcf8702, [0xf0, 0xf5, 0, 8, 0xf5, 0, 1, 8, 0xfd, 0xff, 0xf5, 0, 0, 4, 0xff]);
    put(0xdfb600 + 3 * 4, [BET_FOE, 0, 0, 0]);
    const battle = (n: number, foes: readonly number[], rules: number): void => {
        put(0xcf6200 + n * 15 + 1, [(1 << foes.length) - 1, ...foes.map(f => f & 0xff)]);
        put(0xcf6200 + n * 15 + 14, [foes.reduce((bits, f, i) => bits | ((f >> 8) << i), 0)]);
        put(0xcf5900 + n * 4 + 3, [rules]);
    };
    battle(MARKED_BATTLE, [FOE, FOE, 6], 0);
    battle(LEFT_OUT_BATTLE, [7, STORY_FOE], 2);
    /* in its third and fourth place, and not there as it begins */
    put(0xcf6200 + LEFT_OUT_BATTLE * 15 + 4, [LATE_FOE, 10]);
    /* the second group is that battle or, one time of four, one of the four from it on */
    put(0xcf4800 + 8, [...word(1), ...word(1), ...word(1), ...word(MARKED_BATTLE | 0x8000)]);
    put(0xcf5600 + TOWN, [1]);
    put(0xed8f00 + TOWN * 33 + 5, [0x80]);
    put(0xcf5400, [0, 1]);
    /* 2 tiles of 64 side by side, the first all colour 1, and its colours */
    put(0xd2a820, [...word(0xac00), ...word(0xad00)]);
    put(0xd2ac00 + 8, [0, 0b0011_0000]);
    put(0xd27000 + FOE * 5, [...word(4), 0, 1, 1]);
    /* one whose drawing has nothing in it */
    put(0xd27000 + 6 * 5, [...word(0x400), 0, 1, 1]);
    put(0xd27820 + 16, [0, 0, ...word(0x001f)]);
    put(
        0xe97000 + 32,
        Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? 0xff : 0)),
    );
}

function putLists(put: Put): void {
    put(0xd85000 + 20, [26]);
    put(0xd85000 + 90 * 30 + 20, [16, 10]);
    put(0xed7aa0, word(1));
    put(0xed6400 + 1, [...page('Cuts\nthrough\nThrown too'), 0]);
    /* the first esper teaches Fire at 10 and Cure at 2, and more strength at a level */
    put(0xd86e00, [10, 0, 2, 45, 0, 0xff, 0, 0xff, 0, 0xff, 1]);
    put(0xedffd0 + 2, word(1));
    put(0xedfe00 + 1, [...page('Strength 1 at next level up'), 0]);
    put(0xc46ac0 + 5, [4]);
    put(0xd8cf80, word(1));
    put(0xd8c9a0 + 1, [...page('Burns'), 0]);
    /* the knife before a name: its first line whole */
    put(0xc47fc0 + 0xd8 * 16, [0xff, 0xff]);
}

const word = (n: number): number[] => [n & 0xff, n >> 8];
const long = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff, n >> 16];
const speech = (text: string): number[] => [
    ...[...text].map(c => (c === ' ' ? 0x7f : 0x20 + c.charCodeAt(0) - 65)),
    0,
];

export function madeUpCartridge(): Uint8Array {
    const rom = new Uint8Array(SIZE);
    const put = (address: number, bytes: readonly number[]): void => {
        rom.set(bytes, address - BANKS);
    };
    /* a list of records for each map, after its table of where each map's start */
    const records = (table: number, base: number, byMap: Record<number, number[]>): void => {
        let at = table + (MAPS + 1) * 2;
        for (let map = 0; map <= MAPS; map++) {
            put(table + map * 2, word(at - base));
            const part = byMap[map] ?? [];
            put(at, part);
            at += part.length;
        }
    };
    put(
        0xc0ffc0,
        [...'FINAL FANTASY 3'.padEnd(21)].map(c => c.charCodeAt(0)),
    );
    put(0xc0ffdb, [1]);
    put(0xc0ffde, word(0x8a60));

    /* the layers: part 1 is the town's, part 2 the cave's */
    put(0xd9cd90 + 3, [...long(0), ...long(0x400)]);
    put(0xd9d1b0, pack(sheetOfRows(TOWN_ROWS)));
    put(0xd9d1b0 + 0x400, pack(sheetOfRows(CAVE_ROWS)));
    put(0xd9a800, pack(kinds()));
    /* every tile of a layer is made of the small tile that has its number */
    put(
        0xde0000,
        pack([
            ...Array.from({ length: 1024 }, (_, i) => i & 0xff),
            ...new Array<number>(1024).fill(0),
        ]),
    );
    put(0xe68780, pack(new Array<number>(0x1040).fill(0)));
    /* the ground's small tile is all colour 1, the wall's all colour 2 */
    for (let y = 0; y < 8; y++) {
        put(0xdfdb00 + GROUND * 32 + y * 2, [0xff, 0]);
        put(0xdfdb00 + WALL * 32 + y * 2, [0, 0xff]);
    }
    put(0xedc480 + 2, [...word(0x001f), ...word(0x03e0)]);

    const map = (n: number, name: number, layer: number, tileKinds: number): void => {
        const at = 0xed8f00 + n * 33;
        put(at, [name]);
        put(at + 4, [tileKinds]);
        put(at + 13, word(layer));
        put(at + 30, [15, 15]);
    };
    map(TOWN, 24, 1, TOWN_KINDS);
    map(CAVE, 0, 2, 0);
    map(STABLE, 0, 2, 0);
    put(0xe68400 + 24 * 2, word(0));
    put(0xcef100, speech('RIVER TOWN'));

    /* the world's way in, a door between the rooms, and one to the cave */
    records(0xdfbb00, 0xdfbb00, {
        0: [10, 20, ...word(TOWN | 0x200), 3, 3],
        [TOWN]: [3, 4, ...word(TOWN), 10, 4, 10, 5, ...word(CAVE), 5, 5],
        [CAVE]: [2, 15, ...word(0x1ff), 0, 0],
        [STABLE]: [2, 15, ...word(TOWN), 3, 3],
    });
    records(0xedf480, 0xedf480, {
        [TOWN]: [
            /* down the left of the second room, along its foot and up its right */
            ...[8, 2, 0x83, ...word(0x1ff), 0, 0],
            ...[8, 5, 5, ...word(0x1ff), 0, 0],
            ...[13, 2, 0x83, ...word(0x1ff), 0, 0],
        ],
        [CAVE]: [4, 0, 5, ...word(TOWN), 10, 4],
    });
    /* 300 GP in the first room, under the mark 9 */
    records(0xed82f4, 0xed8634, { [TOWN]: [3, 2, ...word(9 | 0x8000), 3] });
    records(0xc40000, 0xc40000, {
        0: [40, 50, ...long(0x500)],
        [CAVE]: [7, 7, ...long(0x29aeb), 8, 8, ...long(0x600)],
    });
    /* into the cave while the mark 0x10b is clear, else into the town */
    put(0xca0500, [0xb0, ...word(0x010b), ...long(0x900), 0xd2, ...word(TOWN), 10, 4]);
    put(0xca0900, [0xd2, ...word(CAVE), 5, 5]);
    records(0xc41a10, 0xc41a10, {
        [TOWN]: [
            ...[...long(0x700), 0, 11, 3, 0, 0, 0],
            /* one who talks while the mark 0x305 is set, one who says nothing, and a thing that does */
            ...[...long(0x780 | (1 << 22)), 1, 10, 3, 0, 0, 0],
            ...[...long(0x700 - 1), 0, 9, 3, 0, 0, 0],
            ...[...long(0x780), 0, 9, 4, 101, 0, 0],
        ],
    });
    put(0xca06ff, [0xfe]);
    put(0xca0780, [0x4b, 1, 0, 0xfe]);
    /* a keeper who says something else once the mark 5 is set */
    put(0xca0700, [0xc0, ...word(0x8005), ...long(0x800), 0x9b, 2]);
    put(0xc47ac0 + 2 * 9, [3, 232, 0, ...new Array<number>(6).fill(0xff)]);
    ITEM_NAMES.forEach((name, i) => {
        put(
            0xd2b300 + i * 13 + 1,
            [...name.padEnd(12)].map(c => {
                if (/[A-Z]/.test(c)) return 0x80 + c.charCodeAt(0) - 65;
                return /[a-z]/.test(c) ? 0x9a + c.charCodeAt(0) - 97 : 0xff;
            }),
        );
    });

    putFoes(put);
    putLists(put);

    /* both worlds: a sea with an island of 4 tiles by 4 at 10,20 */
    const world = new Array<number>(256 * 256).fill(0);
    for (let i = 0; i < 16; i++) world[(20 + (i >> 2)) * 256 + 10 + (i & 3)] = 1;
    const graphics = new Array<number>(0x2480).fill(0);
    graphics.splice(4, 4, 1, 1, 1, 1);
    graphics.splice(0x400, 64, ...Array.from({ length: 64 }, (_, i) => (i < 32 ? 0x11 : 0x22)));
    for (const [tiles, pictures, palette, behave] of [
        [0xeed434, 0xef114f, 0xd2ec00, 0xee9b14],
        [0xef6a56, 0xef4a46, 0xd2ed00, 0xee9d14],
    ] as const) {
        put(tiles, pack(world));
        put(pictures, pack(graphics));
        put(palette, [0, 0, ...word(0x7c00), ...word(0x03e0)]);
        put(behave, [0x53, 0, 0x44, 0]);
    }
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
