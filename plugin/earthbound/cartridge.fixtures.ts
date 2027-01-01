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
    for (let at = 0; at < bytes.length;) {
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
    /* a title with nothing on it */
    for (const packed of [0xe1b211, 0xe1af7d, 0xe1cde1, 0xe1aefd, 0xe1ae83]) put(packed, pack([]));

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
    put(0xef105b, pointer(0xe08000));
    put(0xef10ab, pointer(0xe10000));
    const tiles = new Array<number>(0x400 * TILE_BYTES).fill(0);
    for (const tile of [GRASS, WALL, DOORWAY, POND])
        tiles.splice(tile * TILE_BYTES, TILE_BYTES, ...sheetTile(tile === GRASS ? 1 : 2));
    tiles.splice((ARCH + 0x200) * TILE_BYTES, TILE_BYTES, ...sheetTile(3));
    for (const tile of [UNDER, OVER]) {
        tiles.splice(tile * TILE_BYTES, TILE_BYTES, ...sheetTile(1));
        tiles.splice((tile + 0x200) * TILE_BYTES, TILE_BYTES, ...sheetTile(3));
    }
    put(0xe08000, pack(tiles));
    const block = (n: number): number[] =>
        Array.from({ length: BLOCK_WORDS }, () =>
            word(n | (2 << 10) | (n === UNDER ? 0x2000 : 0)),
        ).flat();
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
    for (let square = 0; square < 32 * 40; square++) put(0xd00000 + square * 4, pointer(NO_DOORS));
    const door = (at: number, to: { tile: [number, number]; mark: number }): void => {
        put(at, [
            ...word(0),
            ...word(0),
            ...word(to.mark),
            ...word(to.tile[1]),
            ...word(to.tile[0]),
        ]);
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
    const person = (
        id: number,
        looks: number,
        more: { kind?: number; mark?: number; shown?: number; script?: number; holds?: number },
    ): void => {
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

const FIGURES = 463;

/** Who walks about in the town, who comes there only once a mark is made, and who stands and fights. */
export const SNAKE = 55;
export const GHOST = 69;
export const COMES_WITH = 300;
/** in the town, and by the game's own number a fight (fights.ts) */
export const PUNK = 142;

/** Enemies, in a cartridge that has none: one with numbers of its own and a picture, and where they are. */
export function withFoes(rom: Uint8Array): Uint8Array {
    const put = (address: number, bytes: readonly number[]): void => {
        rom.set(bytes, address - BANKS);
    };
    const snake = 0xd59589 + SNAKE * 0x5e;
    put(snake + 27, [1, ...word(1)]);
    put(snake + 33, [...word(18), ...word(0), ...word(1000), ...word(1), ...word(4), ...word(20)]);
    put(snake + 53, [3, 2]);
    put(snake + 56, [...word(3), ...word(5)]);
    /* fire whole, ice little, flashes half the time, paralysis never, hypnosis nearly always */
    put(snake + 63, [0, 2, 1, 3, 0]);
    put(snake + 70, [...word(4), ...word(62), ...word(4), ...word(72), ...word(64)]);
    put(snake + 87, [3, COOKIE, 4]);

    /* fights by number: who is in each, and how many */
    const fight = (
        number: number,
        ...foes: ReadonlyArray<readonly [count: number, foe: number]>
    ): void => {
        put(0xd0c60d + number * 8, pointer(0xd31000 + number * 0x20));
        put(0xd31000 + number * 0x20, [...foes.flatMap(([n, foe]) => [n, ...word(foe)]), 0xff]);
    };
    fight(1, [1, SNAKE]);
    fight(2, [1, GHOST], [0, SNAKE]);
    /* two lists for the town: what has always been there, and what comes with a mark */
    put(0xd01880 + (4 * 128 + 9) * 2, word(1));
    put(0xd0b880 + 4, pointer(0xd32000));
    put(0xd32000, [...word(COMES_WITH), 10, 5, 8, ...word(1), 3, ...word(2), 5, ...word(1)]);

    /* two squares side by side: the first's first tile is red, the second's is blue */
    const tiles = new Array<number>(32 * TILE_BYTES).fill(0);
    tiles.splice(0, TILE_BYTES, ...sheetTile(1));
    tiles.splice(16 * TILE_BYTES, TILE_BYTES, ...sheetTile(2));
    put(0xce62ee, [...pointer(0xe20000), 2]);
    put(0xe20000, pack(tiles));
    put(0xce6514 + 3 * 32 + 2, [...word(0x001f), ...word(0x7c00)]);

    put(0xcf7000, [
        ...word(3),
        ...word(PRESENT),
        40,
        60,
        ...word(MONEY),
        50,
        90,
        ...word(PUNK),
        70,
        60,
    ]);
    put(0xcf8985 + PUNK * 17, [1, ...word(284)]);
    put(0xcf8985 + PUNK * 17 + 6, [...word(363), 1]);
    return rom;
}

/** What the Manual's pictures take: somebody who walks about, and a window with its letters. */
export function withPictures(rom: Uint8Array): Uint8Array {
    const put = (address: number, bytes: readonly number[]): void => {
        rom.set(bytes, address - BANKS);
    };
    /* every figure is one tile high and two wide, and turned round as it faces us */
    for (let i = 0; i < FIGURES; i++) put(0xef133f + i * 4, pointer(0xef4000));
    const drawn = 0xe5a000;
    put(0xef4000, [1, 2 << 4, 0, 1 << 1, 0, 0, 0, 0, drawn >> 16]);
    put(0xef4000 + 9 + 4 * 2, word((drawn & 0xffff) | 1));
    put(drawn, [...sheetTile(1), ...sheetTile(2)]);
    put(0xc30000 + 32 + 2, [...word(0x001f), ...word(0x7c00)]);

    /* each of the windows' tiles is of one colour: the first part the second, the digits the third */
    const half = 0x1000;
    const ofTwo = (row: readonly [number, number]): number[] =>
        Array.from({ length: half / 2 }, () => [...row]).flat();
    put(0xe00000, pack([...ofTwo([0, 0xff]), ...ofTwo([0xff, 0xff])]));
    for (let group = 0; group < 8; group++)
        put(0xe01fc8 + group * 8, [0, 0x7fff, 0x03e0, 0x7c00].flatMap(word));
    /* each letter is four wide, with ink in its first column */
    put(0xc3f054, [...pointer(0xe10c7a), ...pointer(0xe10cda)]);
    put(0xe10c7a, new Array<number>(96).fill(4));
    put(0xe10cda, new Array<number>(96 * 32).fill(0x7f));
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
