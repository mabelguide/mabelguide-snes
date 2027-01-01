import fs from 'node:fs';
import type { InputFile } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { RAM, ROM, ROUTINE } from './addresses.js';

/*
 * A made-up cartridge: where the real one has its loading routines, this has a few instructions of
 * ours, which draw one red line in the corner of each area. Nothing in it is the game's.
 */

const ROM_BYTES = 0x100000;
const RTL = 0x6b;
const at = (address: number): number => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);
const word = (n: number): [number, number] => [n & 0xff, (n >> 8) & 0xff];
/* STA to work RAM, by its whole address */
const store = (offset: number) => [0x8f, ...word(offset), 0x7e];
const putByte = (offset: number, value: number) => [0xa9, value, ...store(offset)];
const putWord = (offset: number, value: number) => [
    ...putByte(offset, value & 0xff),
    ...putByte(offset + 1, value >> 8),
];
/** a tile of a room's layer, as the game's lists of places give it */
const tileAt = (column: number, row: number): number => (row * 64 + column) * 2;

/** the tile the made-up loader puts in the first of the moving tiles: a line of colour 1 */
const LINE_TILE = 448;
export const WALL = 0x01;
/** in the made-up light world, the one area of four screens */
export const BIG_AREA = 9;
export const HEART_AREA = 3;
export const MERCHANT = { area: 0x18, column: 8, row: 9, kind: 0x75 };
/** in blocks from its area's corner */
export const HEART = { column: 5, row: 6 };

/**
 * The made-up dungeon: B1 is rooms 0x21, 0x22 beside it and 0x40, which the pause map has where its
 * number doesn't; 1F is room 0x11, of which only the top left quarter is anything.
 */
export const PALACE = {
    number: 4,
    id: 'dungeon-3',
    entrance: 1,
    basement: { room: 0x21, beside: 0x22, moved: 0x40 },
    ground: 0x11,
    /** of the first room, in tiles */
    chest: { column: 10, row: 12 },
    bigChest: { column: 40, row: 40 },
    /** a locked door in the east wall, and the same in the next room's west wall */
    door: { column: 61, row: 14 },
    boss: { row: 4, column: 6, kind: 0x53 },
    pot: { column: 20, row: 50 },
    /** in the open: the door that leads into it, in blocks of an area */
    way: { area: 5, column: 7, row: 9 },
    /** where the way in puts him, by the game's own count */
    start: { x: 512 + 100, y: 2 * 512 + 400 },
} as const;
/** a house with a chest in it */
export const HOUSE = { room: 0x104, entrance: 2, way: { area: 6, column: 3, row: 4 } } as const;

type Put = (address: number, bytes: readonly number[]) => void;

/* the ways in from the open; every list not used names an area no world has */
function putDoors(put: Put): void {
    put(ROM.doorAreas, new Array<number>(129 * 2).fill(0xff));
    put(ROM.holeAreas, new Array<number>(19 * 2).fill(0xff));
    [PALACE, HOUSE].forEach(({ entrance, way }, i) => {
        put(ROM.doorAreas + i * 2, word(way.area));
        put(ROM.doorBlocks + i * 2, word((way.row * 64 + way.column) * 2));
        put(ROM.doorEntrances + i, [entrance]);
    });
    put(ROM.entrancePalaces, new Array<number>(0x85).fill(0xff));
    put(ROM.entrancePalaces + PALACE.entrance, [PALACE.number]);
    put(ROM.entranceRooms + PALACE.entrance * 2, word(PALACE.basement.room));
    put(ROM.entranceRooms + HOUSE.entrance * 2, word(HOUSE.room));
    put(ROM.entranceX + PALACE.entrance * 2, word(PALACE.start.x));
    put(ROM.entranceY + PALACE.entrance * 2, word(PALACE.start.y));
}

/* the pause map's own tables, for the one dungeon there is */
function putFloors(put: Put): void {
    const [squares, drawings] = [ROM.floorSquares + 0x40, ROM.floorSquares + 0x100];
    const floors = new Array<number>(50).fill(0x0f);
    const { basement, ground } = PALACE;
    floors.splice(6, 2, basement.room, basement.beside);
    floors.splice(16, 1, basement.moved);
    floors.splice(25 + 1, 1, ground);
    put(ROM.floorSquares + PALACE.number, word(squares));
    put(squares, floors);
    put(ROM.floorCounts + PALACE.number, word(0x11));
    /* drawing 0 is a whole room, drawing 1 its top left quarter */
    put(ROM.roomDrawings + PALACE.number, word(drawings));
    put(drawings, [0, 0, 0, 1]);
    put(ROM.quarterDrawings, [1, 1, 1, 1, 1, 0x0b00, 0x0b00, 0x0b00].flatMap(word));
}

/* the room loader draws the same in every room: two chests, a locked door on each side, and stairs */
function putRooms(put: Put): void {
    const { chest, bigChest, door, boss, pot, basement, ground } = PALACE;
    const beside = tileAt(0, door.row);
    put(ROUTINE.loadRoom, [
        ...putWord(RAM.chests, tileAt(chest.column, chest.row)),
        ...putWord(RAM.chests + 2, tileAt(bigChest.column, bigChest.row) | 0x8000),
        ...putWord(RAM.doors, 4),
        ...putWord(RAM.doorKinds, 0x1c),
        ...putWord(RAM.doorsAt, tileAt(door.column, door.row)),
        ...putWord(RAM.doorWays, 3),
        ...putWord(RAM.doorKinds + 2, 0x1e),
        ...putWord(RAM.doorsAt + 2, beside),
        ...putWord(RAM.doorWays + 2, 2),
        ...putWord(RAM.staircasesUp, 2),
        ...putWord(RAM.staircasesAll, 2),
        ...putByte(RAM.leadsTo + 1, ground),
        RTL,
    ]);
    const chests: Array<readonly [listed: number, holds: number]> = [
        [basement.room, 0x24],
        [basement.room | 0x8000, 0x0b],
        [HOUSE.room, 0x36],
    ];
    put(ROM.chests, new Array<number>(168 * 3).fill(0x7f));
    chests.forEach(([listed, holds], i) => put(ROM.chests + i * 3, [...word(listed), holds]));
    /* past the tables of rooms: an empty list of each, and the first room's own */
    const [nobody, somebody] = [ROM.roomThings + 0x300, ROM.roomThings + 0x310];
    const [noPots, pots] = [ROM.roomPots + 0x300, ROM.roomPots + 0x310];
    for (let room = 0; room < 0x140; room++) {
        const isFirst = room === basement.room;
        put(ROM.roomThings + room * 2, word(isFirst ? somebody : nobody));
        put(ROM.roomPots + room * 2, word(isFirst ? pots : noPots));
    }
    put(nobody, [0, 0xff]);
    /* the boss, who carries a key */
    put(somebody, [0, boss.row, boss.column, boss.kind, 0xfe, 0, 0xe4, 0xff]);
    put(noPots, [0xff, 0xff]);
    put(pots, [...word(tileAt(pot.column, pot.row)), 0x08, 0xff, 0xff]);
}

export function fakeCartridge(): Uint8Array {
    const rom = new Uint8Array(ROM_BYTES);
    const put = (address: number, bytes: readonly number[]) => rom.set(bytes, at(address));
    for (const address of Object.values(ROUTINE)) put(address, [RTL]);
    /* colour 1 is red */
    put(ROUTINE.finishColours, [0xa9, 0x1f, ...store(RAM.colours + 2), RTL]);
    /* the line, and block 1 in the area's corner */
    put(ROUTINE.drawArea, [
        ...[0xa9, 0xff, ...store(RAM.animatedTiles)],
        ...[0xa9, 0x01, ...store(RAM.areaMap)],
        RTL,
    ]);
    put(ROM.map16 + 8, word(LINE_TILE));
    put(ROM.ground + LINE_TILE, [WALL]);
    put(ROM.isSmallArea, new Array<number>(0x80).fill(1));
    put(ROM.isSmallArea + BIG_AREA, [0]);
    for (const table of ROM.areaThings) {
        const [empty, hearts] = [table + 0x200, table + 0x210];
        put(empty, [0xff]);
        put(hearts, [1, 1, 0x10, HEART.row, HEART.column, 0xeb, 0xff]);
        /* the merchant, in the area he has in the real one, at the first stage of the story */
        const merchant = table + 0x220;
        put(merchant, [MERCHANT.row, MERCHANT.column, MERCHANT.kind, 0xff]);
        for (let area = 0; area <= 0x81; area++)
            put(table + area * 2, word(area === HEART_AREA ? hearts : empty));
        put(table + MERCHANT.area * 2, word(merchant));
    }
    putDoors(put);
    putFloors(put);
    putRooms(put);
    put(
        0x00ffc0,
        [...'THE LEGEND OF ZELDA'.padEnd(21)].map(c => c.charCodeAt(0)),
    );
    put(0x00ffde, word(0xaf0d));
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (from, length) => bytes.slice(from, from + length),
});

/** The player's own cartridge, where .env.local.example's variable names it: a test on it is skipped without. */
export const CARTRIDGE = process.env.ALTTP_ROM;
export function realCartridge(): Uint8Array {
    const input = fileOf(fs.readFileSync(need(CARTRIDGE, 'no cartridge')));
    return input.read(input.size % 1024, input.size);
}
