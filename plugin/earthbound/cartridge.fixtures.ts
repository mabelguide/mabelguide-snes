import type { InputFile } from '@mabelguide/sdk';

/*
 * A made-up cartridge laid out as the real one is: a town out of doors, and on the same sheet two
 * rooms of its hotel side by side, black between them. The addresses are written out, not the
 * reader's own, so a slip in its table shows. Nothing of the game is in it.
 */

const SIZE = 0x300000;
const BANKS = 0xc00000;
const ROW_BYTES = 256;
const BLOCK_WORDS = 16;
const TILE_BYTES = 32;

/* tiles and colours: a sector's own byte */
const TOWN = 8;
const HOTEL = 81;

/* what a block is made of */
const GRASS = 1;
const WALL = 2;
const DOORWAY = 3;
const POND = 4;
/** drawn over people but where the block itself has a colour */
const ARCH = 5;
/** two layers with a colour each: which is seen is the block's to say */
const UNDER = 6;
const OVER = 7;

/** The town, its first block at 17,8, and the hotel's two rooms, from 49,8. */
export const TOWN_ROWS = ['WWDW', 'GGGG', 'PGGA'];
export const HOTEL_ROWS = ['WW.WW', 'UO.GG'];
const BLOCKS: Readonly<Record<string, number>> = {
    '.': 0,
    G: GRASS,
    W: WALL,
    D: DOORWAY,
    P: POND,
    A: ARCH,
    U: UNDER,
    O: OVER,
};

export const word = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];
export const long = (n: number): number[] => [...word(n), (n >> 16) & 0xff];
const pointer = (n: number): number[] => [...long(n), 0];

const longOrder = (what: number, times: number): number[] => [
    0xe0 | (what << 2) | ((times - 1) >> 8),
    (times - 1) & 0xff,
];
/** Packs bytes as the game's are: a run of one byte, or the bytes as they are. */
export function pack(bytes: readonly number[]): number[] {
    const out: number[] = [];
    for (let at = 0; at < bytes.length; ) {
        let run = 1;
        while (run < 1024 && bytes[at + run] === bytes[at]) run++;
        if (run > 2) out.push(...longOrder(1, run), bytes[at] ?? 0);
        else {
            run = Math.min(16, bytes.length - at);
            out.push(run - 1, ...bytes.slice(at, at + run));
        }
        at += run;
    }
    return [...out, 0xff];
}

/** a present with a thing in it, one with money, a telephone, and somebody who sells */
export const PRESENT = 7;
export const MONEY = 8;
export const PHONE = 9;
export const KEEPER = 10;
export const OPENED = 40;
const COOKIE = 88;
const HAMBURGER = 90;

const sheetTile = (colour: number): number[] =>
    Array.from({ length: TILE_BYTES }, (_, i) =>
        i < 16 && ((colour >> (i & 1)) & 1) === 1 ? 0xff : 0,
    );

export function madeUpCartridge(): Uint8Array {
    const rom = new Uint8Array(SIZE);
    const put = (address: number, bytes: readonly number[]): void => {
        rom.set(bytes, address - BANKS);
    };
    put(
        0xc0ffc0,
        [...'EARTH BOUND'.padEnd(21)].map(c => c.charCodeAt(0)),
    );
    put(0xc0ffde, word(0x4048));

    /* a row of the sheet is in the list of its last three bits, 32 blocks to a list's own row */
    const LISTS = 0xc10000;
    for (let i = 0; i < 8; i++) put(0xc42f64 + i * 4, pointer(LISTS + i * 0x2800));
    const lay = (rows: readonly string[], left: number, top: number): void =>
        rows.forEach((row, down) => {
            const y = top + down;
            put(
                LISTS + (y & 7) * 0x2800 + (y >> 3) * ROW_BYTES + left,
                [...row].map(c => BLOCKS[c] ?? 0),
            );
        });
    lay(TOWN_ROWS, 17, 8);
    lay(HOTEL_ROWS, 49, 8);
    /* sectors of 8 blocks by 4: the third row down has them both */
    put(0xd7a800 + 2 * 32 + 2, [TOWN]);
    put(0xd7a800 + 2 * 32 + 6, [HOTEL]);

    /* one set of drawings for all: a block is one tile sixteen times over */
    put(0xef105b, pointer(0xe00000));
    put(0xef10ab, pointer(0xe10000));
    const tiles = new Array<number>(0x400 * TILE_BYTES).fill(0);
    for (const tile of [GRASS, WALL, DOORWAY, POND])
        tiles.splice(tile * TILE_BYTES, TILE_BYTES, ...sheetTile(tile === GRASS ? 1 : 2));
    tiles.splice((ARCH + 0x200) * TILE_BYTES, TILE_BYTES, ...sheetTile(3));
    for (const tile of [UNDER, OVER]) {
        tiles.splice(tile * TILE_BYTES, TILE_BYTES, ...sheetTile(1));
        tiles.splice((tile + 0x200) * TILE_BYTES, TILE_BYTES, ...sheetTile(3));
    }
    put(0xe00000, pack(tiles));
    const block = (n: number): number[] =>
        Array.from({ length: BLOCK_WORDS }, () => word(n | (2 << 10) | (n === UNDER ? 0x2000 : 0))).flat();
    put(0xe10000, pack([0, GRASS, WALL, DOORWAY, POND, ARCH, UNDER, OVER].flatMap(block)));
    /* no block ever stands in for another */
    put(0xd01598, word(0x2000));
    /* green, red and blue, in both places */
    for (let set = 0; set < 32; set++) put(0xef10fb + set * 4, pointer(0xda0100));
    for (const paint of [TOWN, HOTEL]) {
        const at = 0xda1000 + paint * 0x100;
        put(0xef10fb + (paint >> 3) * 4, pointer(at - (paint & 7) * 192));
        put(at + 2, [...word(0x03e0), ...word(0x001f), ...word(0x7c00)]);
    }
    put(0xef117b, pointer(0xd90000));
    [0x80, 0, 0x80, 0x10, 0x08, 0, 0, 0].forEach((says, i) => {
        put(0xd90000 + i * 2, word(0x4000 + i * 16));
        put(0xd84000 + i * 16, new Array<number>(16).fill(says));
    });

    /* doors, by squares of 256: no list has any but the two */
    const NO_DOORS = 0xcf0100;
    for (let square = 0; square < 32 * 40; square++)
        put(0xd00000 + square * 4, pointer(NO_DOORS));
    const door = (at: number, to: { tile: [number, number]; mark: number }): void => {
        put(at, [...word(0), ...word(0), ...word(to.mark), ...word(to.tile[1]), ...word(to.tile[0])]);
    };
    /* from the town's doorway into the hotel, once a mark is made; and out again */
    door(0xcf0200, { tile: [196, 37], mark: 0x8000 | 50 });
    door(0xcf0210, { tile: [77, 37], mark: 0 });
    door(0xcf0220, { tile: [208, 37], mark: 0 });
    put(0xd00000 + (1 * 32 + 2) * 4, pointer(0xcf0300));
    /* and beside it a locked house: its door leads to its own step */
    door(0xcf0230, { tile: [74, 36], mark: 0 });
    put(0xcf0300, [...word(2), 2, 13, 2, ...word(0x0200), 3, 10, 2, ...word(0x0230)]);
    put(0xd00000 + (1 * 32 + 6) * 4, pointer(0xcf0320));
    put(0xcf0320, [...word(2), 5, 4, 2, ...word(0x0210), 5, 8, 2, ...word(0x0220)]);

    /* who stands where: down, then across */
    const person = (id: number, looks: number, more: { kind?: number; mark?: number; shown?: number; script?: number; holds?: number }): void => {
        const at = 0xcf8985 + id * 17;
        put(at, [more.kind ?? 1, ...word(looks)]);
        put(at + 6, [...word(more.mark ?? 0), more.shown ?? 0, ...long(more.script ?? 0)]);
        put(at + 13, word(more.holds ?? 0));
    };
    person(PRESENT, 195, { kind: 2, mark: OPENED, holds: COOKIE });
    person(MONEY, 214, { kind: 2, mark: OPENED + 1, holds: 0x100 + 25 });
    person(PHONE, 215, { mark: 60, shown: 2 });
    person(KEEPER, 100, { script: 0xc60000 });
    put(0xcf61e7 + (1 * 32 + 2) * 2, word(0x7000));
    put(0xcf7000, [...word(2), ...word(PRESENT), 40, 60, ...word(MONEY), 50, 90]);
    put(0xcf61e7 + (1 * 32 + 6) * 2, word(0x7100));
    put(0xcf7100, [...word(2), ...word(PHONE), 48, 40, ...word(KEEPER), 48, 144]);

    /* a keeper says which shop with a mark, and one script opens it for them all */
    put(0xc60000, [0x04, ...word(224), 0x04, ...word(70), 0x08, ...pointer(0xc60100), 0x02]);
    put(0xc60100, [0x50, 0x06, ...word(70), ...pointer(0xc60200), 0x02]);
    put(0xc60200, [0x1a, 0x06, 3, 0x02]);
    put(0xd576b2 + 3 * 7, [COOKIE, HAMBURGER]);
    put(0xd55000 + COOKIE * 39 + 26, word(7));
    put(0xd55000 + HAMBURGER * 39 + 26, word(12));
    /* the melody is heard in the town, and nowhere else on this sheet */
    put(0xc4de78, [...word(70), ...word(38)]);
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
