import type { InputFile } from '@mabelguide/sdk';

/*
 * A made-up cartridge laid out as the real one is: the first place of the game with its four maps, a
 * way from one of them to a village, and a world to fly over. The addresses are written out, not the
 * reader's own, so a slip in its table shows. Nothing of the game is in it.
 */

const SIZE = 0x200000;
const BANKS = 0xc00000;
const MAPS = 512;
const TILE_BYTES = 32;

/* the marks, blocks, tiles and colours of the only set there is */
const SET = 1;
const LAST_BLOCK = 191;
/** Red, green, blue and white, the first four colours a tile here may have. */
export const COLOURS = { R: 0x001f, G: 0x03e0, B: 0x7c00, W: 0x7fff } as const;

/** What a letter stands for: a block, and the four bytes that say what it is to walk on. */
const BLOCKS: Readonly<Record<string, readonly [block: number, colour: number, ground: number[]]>> =
    {
        '.': [0, 0, [3, 0, 0, 0]],
        G: [1, 2, [4, 0, 0, 0]],
        W: [2, 1, [3, 0, 0, 0]],
        /* stairs; the other level; a slanting edge, solid at its lower left; a bush */
        S: [3, 2, [0, 0, 0x20, 0]],
        L: [4, 2, [1, 0, 0, 0]],
        T: [5, 2, [4, 0, 0x14, 0]],
        B: [6, 2, [3, 0, 0xc8, 1]],
        /* a field that sets something off by itself, and one that leads back */
        O: [7, 2, [4, 0x80, 0, 0]],
        R: [8, 2, [4, 0x10, 0, 0]],
        /* the first layer's colour through a hole: a block with nothing drawn */
        N: [9, 0, [4, 0, 0, 0]],
        M: [10, 3, [4, 0, 0, 0]],
        /* the last block sets something off wherever it lies */
        D: [LAST_BLOCK, 4, [4, 0, 0, 0]],
    };
const blockOf = (letter: string): number => BLOCKS[letter]?.[0] ?? 0;
export const blocksIn = (rows: readonly string[]): number[] => [...rows.join('')].map(blockOf);

/** Each map's layers. The third is walked on its second layer. */
export const ROWS = {
    stream: [['WWDW', 'GOGO', 'SLTB', 'RGGG']],
    log: [['GG', 'GG']],
    way: [['GGG']],
    small: [['WWWW', 'WWWW', 'WWWW', 'WWWW'], ['GMN' + '.'.repeat(27)]],
} as const;
export const STREAM = 128;
export const LOG = 256;
export const WAY = 129;
export const SMALL = 130;
const VILLAGE = 131;
/** The mark that opens the wall in the log. */
export const OPENED = 9;

export const word = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];
const long = (n: number): number[] => [...word(n), (n >> 16) & 0xff];

const tileOf = (colour: number): number[] =>
    Array.from({ length: TILE_BYTES }, (_, i) => {
        const plane = (i >> 4) * 2 + (i & 1);
        return ((colour >> plane) & 1) === 1 ? 0xff : 0;
    });

type Put = (address: number, bytes: readonly number[]) => void;

/** Lists one behind the other, and where each map's begins: a map's ends where the next one's does. */
function putLists(
    put: Put,
    table: number,
    { from, lists }: { from: number; lists: ReadonlyMap<number, readonly number[]> },
): void {
    let at = from;
    for (let map = 0; map <= MAPS; map++) {
        put(table + map * 2, word(at & 0xffff));
        const list = lists.get(map) ?? [];
        put((table & 0xff0000) | at, list);
        at += list.length;
    }
}

/** Pieces as they come: each as big as its rows, with nothing packed. */
function putMaps(put: Put): void {
    put(0xcd0000, [...word(0x100), ...word(0x200), ...word(0x300)]);
    const pieces: (readonly string[])[] = [
        ...ROWS.stream,
        ...ROWS.log,
        ...ROWS.way,
        ...ROWS.small,
        ['M'],
    ];
    pieces.forEach((rows, i) => {
        const at = 0xcd1000 + i * 0x100;
        put(0xcd0006 + i * 2, word(at & 0xffff));
        put(at, [((rows[0]?.length ?? 1) - 1) * 2, (rows.length - 1) * 2, ...blocksIn(rows)]);
    });
    const always = (piece: number): number[] => [0, 0x0f, piece, 0, 0];
    putLists(put, 0xc85000, {
        from: 0x5800,
        lists: new Map([
            [STREAM, always(1)],
            [WAY, always(3)],
            [SMALL, [...always(4), 0xff, ...always(5)]],
            /* and once a mark stands at 2 or 3, a piece on its second field */
            [LOG, [...always(2), OPENED, 0x23, 6, 1 << 1, 0]],
        ]),
    });
    const header = (events: number, look = 0): number[] => [SET, SET, SET, events, 0, look, 0, 0];
    putLists(put, 0xc87000, {
        from: 0x7800,
        lists: new Map([
            /* somebody stands there too, eight bytes behind the header */
            [STREAM, [...header(1), 16, 0x25, 31, 59, 6, 1, ...word(0x6103)]],
            /*
             * a chest with a mark of its own, one that is there later, one with an orb that stands
             * while no more than one is found, and a seed, once for each way it looks
             */
            [
                WAY,
                [
                    ...header(0),
                    ...[0xd0, 0x00, 1, 0, 0, 235, ...word(0x4680)],
                    ...[0xd9, 0x11, 2, 0, 0, 235, ...word(0x4681)],
                    ...[0xb8, 0x01, 0, 0, 0, 235, ...word(0x4670)],
                    ...[0xdd, 0x00, 3, 0, 0, 235, ...word(0x4682)],
                    ...[0x90, 0x00, 0, 0, 0, 223, ...word(0x412e)],
                    ...[0x90, 0x1f, 0, 0, 0, 223, ...word(0x412e)],
                ],
            ],
            /* the second layer is mixed into the first */
            [SMALL, header(0, 1)],
            [LOG, header(0)],
        ]),
    });
}

function putSet(put: Put): void {
    /* one tile for each colour, sent as they are */
    put(0xcce270, [...long(0), ...long(0), ...long(0x1d0000), ...long(0)]);
    put(0x1d0000 | BANKS, [0, 1, 2, 3, 4].flatMap(tileOf));
    put(0xcce27e, [...word(0), ...word(0xe400), ...word(0xe403)]);
    put(0xcce400, [...word(0xc000), 4]);
    /* each block is one tile four times over, each word told whole */
    let bits = '';
    const colourOf = new Map(Object.values(BLOCKS).map(([block, colour]) => [block, colour]));
    for (let block = 0; block < 384; block++)
        for (let i = 0; i < 4; i++) {
            const tile = 0x0400 | (colourOf.get(block % 192) ?? 0);
            bits += `1111${tile.toString(2).padStart(16, '0')}`;
        }
    put(0xcb4000 + SET * 3, long(0x1e0000));
    put(
        0x1e0000 | BANKS,
        (bits.match(/.{8}/g) ?? []).map(b => parseInt(b, 2)),
    );
    put(0xcc8000 + SET * 210, Object.values(COLOURS).flatMap(word));
    for (const [block, , ground] of Object.values(BLOCKS)) {
        put(0xcb0000 + block * 4, ground);
        for (const half of [0, 1]) put(0xcb0400 + (SET * 2 + half) * 192 + block, [block]);
    }
    /* both layers are seen; or the second alone, half and half with the first */
    put(0xc80100, [0, 3, 0, 0, 0, 0, 0, ...word(COLOURS.B)]);
    put(0xc80109, [0, 2, 1, 0x42, 0, 0, 0, ...word(0)]);
}

function putWays(put: Put): void {
    const door = (n: number, map: number, layer: 0 | 1): void =>
        put(0xc83000 + n * 4, [...word(map | (5 << 9)), (7 << 1) | layer, 0]);
    [LOG, STREAM, VILLAGE, WAY].forEach((map, i) => door(i + 1, map, 0));
    door(5, SMALL, 1);
    /* the village by a door; the way by what an event says; and a flight */
    putLists(put, 0xc84000, {
        from: 0x4800,
        lists: new Map([[STREAM, [...word(0x803), ...word(5), ...word(0xc01)]]]),
    });
    put(0xc90000 + 5 * 2, word(0x1000));
    put(0xc91000, [0x60, 0x28, 0x18, 0x20, 6, 0]);
    put(0xc90000 + 6 * 2, word(0x1010));
    put(0xc91010, [0x30, 1, 2, 0x18, 4, 0]);
    /* the first chest calls what gives 300 GP; the other has a thing in it */
    put(0xca0000 + 0x280 * 2, word(0x1000));
    put(0xca1000, [0x26, 0x82, 0]);
    put(0xca0000 + 0x282 * 2, word(0x1010));
    put(0xca1010, [0x36, ...word(300), 0]);
    put(0xca0000 + 0x281 * 2, word(0x1020));
    put(0xca1020, [0x1e, 0xa4, 0]);
}

const SEA = 1;
const LAND = 2;
const HILL = 3;

/** A sea with one island, whose upper left tile is a hill, and three squares that lead to maps. */
function putWorld(put: Put): void {
    const run = (many: number, tile: number): number[] => [0xc0 | (many - 1), tile];
    const sea = Array.from({ length: 8 }, () => run(64, SEA)).flat();
    put(0xc69000, sea);
    put(0xc69100, [HILL, ...run(31, LAND), ...sea]);
    put(0xc69200, [...run(32, LAND), ...sea]);
    for (let row = 0; row < 512; row++) {
        const at = row === 0 ? 0x9100 : row < 32 ? 0x9200 : 0x9000;
        put(0xc68000 + row * 2, word(at));
    }
    /* four bits a dot, the left one low: the sea blue, the land green, the hill white */
    for (const [tile, colour] of [
        [SEA, 3],
        [LAND, 2],
        [HILL, 4],
    ] as const)
        put(0xc60000 + tile * TILE_BYTES, new Array<number>(TILE_BYTES).fill(colour * 0x11));
    put(0xc67e00, Object.values(COLOURS).flatMap(word));
    /* nowhere can one come down on the sea, and in the island's part not on the hill either */
    for (let part = 0; part < 16; part++)
        put(0xc67600 + part * 24, [(1 << SEA) | (part === 0 ? 1 << HILL : 0)]);
    /* 16 squares to a sixteenth: the first two of the first, and the first of the last */
    for (const square of [0, 1]) put(0xc67780 + square * 3, word(STREAM));
    put(0xc67780 + 15 * 16 * 3, word(VILLAGE));
}

export function madeUpCartridge(): Uint8Array {
    const rom = new Uint8Array(SIZE);
    const put: Put = (address, bytes) => {
        rom.set(bytes, address - BANKS);
    };
    put(
        0xc0ffc0,
        [...'Secret of MANA'.padEnd(21)].map(c => c.charCodeAt(0)),
    );
    put(0xc0ffde, word(0x51fc));
    putMaps(put);
    putSet(put);
    putWays(put);
    putWorld(put);
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
