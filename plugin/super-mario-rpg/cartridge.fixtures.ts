import type { InputFile } from '@mabelguide/sdk';

/*
 * A made-up cartridge laid out as the real one is: every room has the same sheet, a field with
 * a pond, and across a strip of black another room's floor. The addresses are written out, not
 * the reader's own, so a slip in its table shows. Nothing of the game is in it.
 */

const SIZE = 0x400000;
const BANKS = 0xc00000;
const ROOMS = 512;
const ROOM_BYTES = 18;
const EVENTS_A_BANK = 1536;

export const word = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];

/** Packs bytes as the game's are: a byte nobody reads, runs of one byte, or bytes as they are. */
export function pack(bytes: readonly number[]): number[] {
    const out: number[] = [0];
    for (let at = 0; at < bytes.length; ) {
        let run = 1;
        while (run < 259 && bytes[at + run] === bytes[at]) run++;
        if (run >= 4) out.push(0xf1, run - 4, bytes[at] ?? 0);
        else {
            run = Math.min(16, bytes.length - at);
            out.push(run - 1, ...bytes.slice(at, at + run));
        }
        at += run;
    }
    return [...out, 0xff];
}

/* the console's own colours: five bits each of red, green and blue */
const RED = 0x001f;
const GREEN = 0x03e0;
export const SEEN = { red: [255, 0, 0, 255], green: [0, 255, 0, 255], black: [0, 0, 0, 255] };

/* what a square of the sheet is made of, and what a cell of the ground is */
const FIELD = 1;
const WALL_CELL = 0;
const GROUND_CELL = 1;
const WATER_CELL = 2;
const HIGH_CELL = 3;
const BRIDGE_CELL = 4;
const DOOR_CELL = 5;
const DEEP_CELL = 6;

/** The field: squares 2 to 7 across and 2 to 6 down; the other room's floor is from 12 on. */
export const FIELD_AT = { left: 32, top: 32, width: 96, height: 80 } as const;
const isField = (x: number, y: number): boolean =>
    y >= 2 && y <= 6 && ((x >= 2 && x <= 7) || (x >= 12 && x <= 14));

/** cells of the ground, by column and row */
export const POND = { column: 2, row: 8, surface: 2 } as const;
export const MOUND = { column: 3, row: 8, level: 4 } as const;
/** the far square of a ledge as high as the mound, two squares from the ground below it */
export const LEDGE = { column: 1, row: 5 } as const;
const LEDGE_SQUARES = ['1:5', '1:6', '2:6'];
/** the other room's only square, so deep that its water's surface is above the picture */
export const DEEP = { column: 6, row: 8, bed: 2, left: 192, width: 48 } as const;
/** a chest that hangs higher than anything drawn in its room */
export const HUNG = { column: 2, row: 6, steps: 6 } as const;
/** ground with a bridge over it, and a doorway in the wall */
export const BRIDGE = { column: 3, row: 11, level: 8 } as const;
export const DOOR = { column: 4, row: 8, level: 2 } as const;
function cellAt(column: number, row: number): number {
    if (column === POND.column && row === POND.row) return WATER_CELL;
    if (column === MOUND.column && row === MOUND.row) return HIGH_CELL;
    if (column === DEEP.column && row === DEEP.row) return DEEP_CELL;
    if (LEDGE_SQUARES.includes(`${column}:${row}`)) return HIGH_CELL;
    if (column === BRIDGE.column && row === BRIDGE.row) return BRIDGE_CELL;
    if (column === DOOR.column && row === DOOR.row) return DOOR_CELL;
    return column >= 1 && column <= 3 && row >= 5 && row <= 12 ? GROUND_CELL : WALL_CELL;
}

interface MadeUpRoom {
    readonly entry?: number;
    readonly ways?: readonly number[];
    readonly floors?: readonly number[];
    readonly things?: readonly number[];
    /** left, top, right and bottom, in squares */
    readonly edges?: readonly [number, number, number, number];
}

const spot = (x: number, y: number, level = 0): number[] => [x, y, level];
const chest = (event: number, holds: number, at: readonly number[]): number[] => [
    0x10,
    0,
    0,
    ...word(0),
    0,
    ...word(event),
    holds,
    ...at,
];

/** events: the real ones' numbers for chests and save blocks, and three of our own */
const LEAVES = 5;
const REDDENS = 6;
const ASKS_FIRST = 7;
const DIVES = 8;
const MAY_COME_BACK = 9;
const STARTS_AGAIN = 10;
const GOES_BACK = 11;
const RIDES = 12;
const SCENE = 13;
const PARTS_ONCE = 14;
const LAST_FROM_WORLD = 3870;
const SWALLOWS = 15;
const HIDDEN = 1546;
/** hidden behind no chest: a thing, and a Frog Coin; and one that never marks itself */
export const FINDS_THING = 16;
export const FINDS_COIN = 17;
export const NEVER_MARKS = 18;
const DREAMS = 19;
/** sets him down in two rooms that no way leads into */
export const SETS_DOWN = 21;
/** the 21st thing one can carry */
const COOKIE = 20;

const TO_WORLD = 0x4000;
const IN_A_ROW = 0x8000;
const IS_THERE = 0x80;

export const MADE_ROOMS: Readonly<Record<number, MadeUpRoom>> = {
    16: {
        entry: ASKS_FIRST,
        ways: [
            ...word(189),
            ...spot(2, 6),
            ...spot(1, 1),
            /* two squares in a row, going up the screen */
            ...word(TO_WORLD | IN_A_ROW | 18),
            ...spot(1, 11),
            1,
        ],
        /* set off from the floor, though the mound stands four high */
        floors: [
            ...[...word(LEAVES), ...spot(MOUND.column, MOUND.row)],
            ...[...word(DIVES), ...spot(POND.column, POND.row)],
            /* a spot that only sets him down in the same room again */
            ...[...word(STARTS_AGAIN), ...spot(3, 12)],
            /* a way to the world's map that a scene takes the place of once */
            ...[...word(PARTS_ONCE), ...spot(3, 5)],
        ],
        things: [
            0,
            ...chest(32, 32, spot(2, 10, 3)),
            ...chest(34, 0, spot(3, 10, 3)),
            ...chest(HIDDEN, COOKIE, spot(2, 11, 3)),
            /* a chest whose own event says more than its number */
            ...chest(99, 0, spot(1, 10)),
            /* a save block, and somebody who only talks */
            ...[0x01, 0, 0, ...word(0), 0, ...word(80)],
            ...[0, ...spot(1, 8)],
            ...[0x20, ...spot(1, 9)],
        ],
    },
    189: {
        entry: REDDENS,
        ways: [...word(16), ...spot(2, 12), ...spot(2, 6)],
        /* a spot whose event may bring him back here, or not, and one that always does: the wrong way */
        floors: [
            ...[...word(MAY_COME_BACK), ...spot(2, 7)],
            ...[...word(GOES_BACK), ...spot(1, 14)],
        ],
        things: [
            0,
            /* two pipes, the second not there yet */
            ...[0x01, 0, 0, ...word(0), 0, ...word(LEAVES)],
            ...[0, ...spot(IS_THERE | 3, 10)],
            ...[0, ...spot(1, 10)],
            /* somebody who takes him down the river */
            ...[0x01, 0, 0, ...word(0), 0, ...word(RIDES)],
            ...[0, ...spot(IS_THERE | 3, 12)],
            ...[0, ...spot(1, 12)],
            /* somebody whose scene ends here again, and one who waits off the floor for a scene */
            ...[0x01, 0, 0, ...word(0), 0, ...word(SCENE)],
            ...[0, ...spot(IS_THERE | 1, 8)],
            ...[0, ...spot(2, 8)],
            ...[0x01, 0, 0, ...word(0), 0, ...word(LEAVES)],
            ...[0, ...spot(IS_THERE | 9, 60)],
            ...[0, ...spot(9, 61)],
            /* and who lets a bed to him */
            ...[0x00, 0, 0, ...word(0), 0, ...word(DREAMS)],
            ...[0, ...spot(IS_THERE | 2, 11)],
        ],
    },
    /* a room with no way out of its own in either state, and the one that leads into it */
    52: { ways: [], things: [0, ...chest(99, 0, spot(2, 10))] },
    494: { ways: [], things: [0, ...chest(99, 0, spot(2, 10))] },
    /* its way is level with the ground around it, though the mound it goes into stands four high */
    203: { ways: [...word(16), ...spot(MOUND.column, MOUND.row), ...spot(2, 6)] },
    204: {
        ways: [
            /* under the bridge, on it, and through the door */
            ...[...word(16), ...spot(BRIDGE.column, BRIDGE.row), ...spot(2, 6)],
            ...[...word(203), ...spot(BRIDGE.column, BRIDGE.row, 1), ...spot(2, 6)],
            ...[...word(76), ...spot(DOOR.column, DOOR.row, 1), ...spot(2, 6)],
            /* deep in the ledge */
            ...[...word(205), ...spot(LEDGE.column, LEDGE.row), ...spot(2, 6)],
        ],
        /* a script's spot under the bridge */
        floors: [...word(RIDES), ...spot(BRIDGE.column, BRIDGE.row)],
    },
    /* a room wholly under water */
    78: { ways: [...word(207), ...spot(DEEP.column, DEEP.row), ...spot(2, 6)] },
    /* one that only somebody in another room takes him to */
    207: {
        ways: [],
        things: [
            0,
            ...[0x01, 0, 0, ...word(0), 0, ...word(SWALLOWS)],
            ...[0, ...spot(IS_THERE | 3, 10)],
            ...[0, ...spot(1, 10)],
        ],
    },
    77: { ways: [], things: [0, ...chest(99, 0, spot(HUNG.column, HUNG.row, HUNG.steps))] },
    /* one that nothing leads into, and one whose edges leave out the other room on its sheet */
    300: { ways: [] },
    301: {
        edges: [0, 0, 9, 11],
        ways: [
            ...[...word(16), ...spot(2, 6), ...spot(2, 6)],
            ...[...word(189), ...spot(DEEP.column, DEEP.row), ...spot(2, 6)],
        ],
    },
    /* two things hidden at one spot, one after the other, both no chests to the game */
    302: {
        ways: [],
        things: [
            0,
            ...[0x00, 0, 0, ...word(0), 0, ...word(FINDS_THING)],
            ...[0, ...spot(2, 8)],
            ...[0x00, 0, 0, ...word(0), 0, ...word(FINDS_COIN)],
            ...[0, ...spot(2, 8)],
        ],
    },
    /* and one that only the map of the world leads into */
    206: { ways: [] },
    49: { ways: [...word(52), ...spot(2, 12), ...spot(2, 6)] },
};

const EVENTS: Readonly<Record<number, readonly number[]>> = {
    /* somebody's own orders first, which are passed over; then to room 203 */
    [LEAVES]: [16, 0x02, 0x68, 0x68, 0x68, ...word(203), ...spot(4, 4), 0xfe],
    [DIVES]: [0x68, ...word(76), ...spot(4, 4), 0xfe],
    [MAY_COME_BACK]: [0x68, ...word(189), ...spot(4, 4), 0x68, ...word(76), ...spot(4, 4), 0xfe],
    [STARTS_AGAIN]: [0x68, ...word(16), ...spot(4, 4), 0xfe],
    [GOES_BACK]: [0x68, ...word(189), ...spot(4, 4), 0xfe],
    [RIDES]: [0x68, ...word(69), ...spot(4, 4), 0xfe],
    [SCENE]: [0x68, ...word(34), ...spot(4, 4), 0x68, ...word(189), ...spot(4, 4), 0xfe],
    [SWALLOWS]: [0x68, ...word(77), ...spot(2, 6), 0xfe],
    [PARTS_ONCE]: [0x68, ...word(191), ...spot(4, 4), 0x4b, ...word(18), 0xfe],
    /* from the map of the world, as the story has it: two states of a place, one after the other */
    [LAST_FROM_WORLD]: [0x68, ...word(207), ...spot(2, 6), 0xfe, 0x68, ...word(206), ...spot(2, 6), 0xfe],
    [REDDENS]: [0x8a, 0x01, 33, 0xfe],
    /* the same colours, but only where the story has come so far */
    [ASKS_FIRST]: [0xd8, 0, 0, 0, 0x8a, 0x01, 33, 0xfe],
    /* asks for its own mark, sets it, counts one more hidden chest, and gives */
    [FINDS_THING]: [0xda, 0x9b, 0, 0, 0xa2, 0x9b, 0x50, COOKIE, 0xaa, 0x28, 0xfe],
    [FINDS_COIN]: [0xd8, 0xca, 0, 0, 0xa0, 0xca, 0x53, 1, 0xaa, 0x28, 0xfe],
    /* a night at the inn */
    [DREAMS]: [0x68, ...word(502), ...spot(4, 4), 0xfe],
    [SETS_DOWN]: [0x68, ...word(300), ...spot(2, 6), 0x68, ...word(302), ...spot(2, 6), 0xfe],
    [NEVER_MARKS]: [0xd8, 0xca, 0, 0, 0xa0, 0xcb, 0xaa, 0x28, 0xfe],
    /* counts one more of the hidden chests */
    [HIDDEN]: [0xaa, 0x28, 0xfe],
};

const solidTile = (): number[] => Array.from({ length: 32 }, (_, i) => (i < 16 && i % 2 === 0 ? 0xff : 0));

export const MACK = 224;
export const SPIKEY = 1;
export const DRY_BONES = 19;
/** the sprite of one who talks */
export const SOMEBODY = 0x40;
const JINX_ONE = 195;
export const SHIRT = 37;
/* as the cartridge has them: } is a hyphen there, and a word in quotes ends with # */
const letters = (text: string): number[] => [...text].map(c => c.charCodeAt(0));

export function madeUpCartridge(): Uint8Array {
    const rom = new Uint8Array(SIZE);
    const put = (address: number, bytes: readonly number[]): void => {
        rom.set(bytes, address - BANKS);
    };
    put(
        0xc07fc0,
        [...'SUPER MARIO RPG'.padEnd(21)].map(c => c.charCodeAt(0)),
    );
    put(0xc07fde, word(0x3bb4));
    /* packed blocks: a word for each, all of a run the same one but for those named */
    const blocks = (bank: number, count: number, bytes: readonly number[]): void => {
        put(bank, Array.from({ length: count }, () => word(count * 2)).flat());
        put(bank + count * 2, pack(bytes));
    };
    /* tile 1 is all of colour 1 */
    blocks(0xca0000, 80, [...Array.from({ length: 32 }, () => 0), ...solidTile()]);
    /* square 1 is four of that tile, in the second row of colours */
    const tile = word(0x0400 | 1);
    const ofFour = Array.from({ length: 128 }, () => 0);
    for (const at of [4, 6, 68, 70]) ofFour.splice(at, 2, ...tile);
    blocks(0xfb0000, 40, ofFour);
    blocks(
        0xd60000,
        70,
        Array.from({ length: 64 * 64 }, (_, i) =>
            word(isField(i % 64, Math.floor(i / 64)) ? FIELD : 0),
        ).flat(),
    );
    blocks(
        0xdb0000,
        1,
        Array.from({ length: 129 }, (_, row) =>
            Array.from({ length: 33 - (row & 1) }, (__, column) => word(cellAt(column, row))),
        ).flat(2),
    );
    put(0xfdc000 + WALL_CELL * 6, [0x80, 0, 0, 0, 0, 0]);
    /* water two deep: its surface is higher than what lies in it */
    put(0xfdc000 + WATER_CELL * 6, [0, 0, 0, 0, 0x80 | (POND.surface / 2), 0]);
    put(0xfdc000 + DEEP_CELL * 6, [DEEP.bed / 2, 0, 0, 0, 0x8a, 0]);
    put(0xfdc000 + HIGH_CELL * 6, [MOUND.level / 2, 0, 0, 0, 0, 0]);
    put(0xfdc000 + BRIDGE_CELL * 6, [0, BRIDGE.level / 2 - 1, 1, 0, 0, 0]);
    put(0xfdc000 + DOOR_CELL * 6, [0x80 | (DOOR.level / 2), 3, 0, 0, 0, 0]);
    /* the first layer only */
    put(0xdd0000, [1, 0, 0]);
    put(0xdd2440, [0, 0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 0, 0xff, 0, 0, 0]);
    /* row 1's first colour is green, and red in the row a script puts there */
    put(0xe4a002, word(GREEN));
    put(0xf7a000 + 33 * 30, word(RED));
    put(0xfa46ef + COOKIE * 15, [...'*Cookie'.padEnd(15)].map(c => c.charCodeAt(0)));

    /* a list of words, then the records or lines themselves behind it */
    const records = (at: number, of: ReadonlyMap<number, readonly number[]>, rest: readonly number[] = []): void => {
        const none = (at & 0xffff) + 512;
        put(at, Array.from({ length: 256 }, () => word(none)).flat());
        let next = none + 32;
        put((at & 0xff0000) + none, rest);
        for (const [n, bytes] of of) {
            put(at + n * 2, word(next));
            put((at & 0xff0000) + next, bytes);
            next += bytes.length;
        }
    };
    records(0xf90026, new Map([
        [MACK, [...word(480), 0, 7, 22, 25, 15, 20, 0, 0, 0, 0, 0x40, 0x20, 0, 0]],
        [SPIKEY, [...word(20), 0, 14, 6, 11, 4, 2, 0, 0, 0, 0b1000, 0x80, 0x40, 0, 0]],
        [DRY_BONES, [...word(0), 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]],
    ]));
    records(0xf9142a, new Map([
        [MACK, [...word(24), 20, 0xff, COOKIE, COOKIE]],
        [SPIKEY, [...word(1), 2, COOKIE, 0xff, COOKIE]],
    ]), [0, 0, 0, 0xff, 0xff, 0xff]);
    for (let n = 0; n < 256; n++) put(0xf992d1 + n * 13, letters('FOE'.padEnd(13)));
    for (const [n, name] of [[MACK, 'MACK'], [SPIKEY, 'LI}L SPIKEY'], [DRY_BONES, 'DRY BONES'], [JINX_ONE, 'JINX'], [JINX_ONE + 1, 'JINX']] as const)
        put(0xf992d1 + n * 13, letters(name.padEnd(13)));
    /* how an enemy and a person look: sixteen colours from a row of their own, tiles from 1 on */
    put(0xe50000 + (256 + SPIKEY) * 4, [...word(0x8201), ...word(1)]);
    put(0xe50000 + SOMEBODY * 4, [...word(0x8201), ...word(2)]);
    put(0xe51804, [...word(0x0020), ...word(0x3000)]);
    put(0xe53000 + 30, [...word(RED), ...word(GREEN)]);
    const leftHalf = Array.from({ length: 32 }, (_, i) => (i < 16 && i % 2 === 1 ? 0xf0 : 0));
    put(0xe80020, [...solidTile(), ...leftHalf]);
    put(0xe80020 + 256 * 32, solidTile());
    const setAt = (n: number, at: number, bytes: readonly number[]): void => {
        put(0xe52000 + n * 3, [...word(at & 0xffff), at >> 16]);
        put(at, [...word(bytes.length), ...bytes]);
    };
    /* where its movements and its pictures are listed, one and two of them; then the lists */
    const head = [...word(12), ...word(17), 1, 2, ...word(8), ...word(2), ...word(14), 8, 1, 0];
    /* the second picture: a grid of 3 by 3 mirrored, the last tile past 255 */
    setAt(1, 0xe59000, [...head, ...word(0xffff), ...word(0x8015), 0x48, ...word(0x100), 2, 0, 0, 0, 0, 0, 0, 0, 1]);
    /* the first has a square; the second has it again 16 to the right, before one it hides, and one upside down */
    setAt(2, 0xe69000, [
        ...[...head, ...word(21), ...word(26)],
        ...[0x80, 0xf0, 0xf8, 1, 0],
        ...[0x12, 0, 16, ...word(21), 0x80, 0xf0, 8, 2, 0x49, 0xf0, 16, ...word(2), 0],
    ]);

    /* what Shirt adds, and who wears it; a thing's line, and a move's */
    put(0xfa014d + SHIRT * 18, [0, 0, 1, 0, 0, 0, 0, 0, 0, 5, 0, 6, 0, 0xfe, 0, 0, 0, 0]);
    records(0xfa2f20, new Map([[SHIRT, [...letters(' Plain, stay}'), 1, ...letters(' pressed$'), 0]]]));
    put(0xfa20f1 + 12 + 2, [5]);
    records(0xfa2b80, new Map([[1, [...letters('Push "Y#!'), 0]]]));

    /* a word for each room, then what each has */
    const lists = (at: number, of: (room: number) => readonly number[]): void => {
        let next = (at & 0xffff) + ROOMS * 2;
        for (let room = 0; room < ROOMS; room++) {
            put(at + room * 2, word(next));
            put((at & 0xff0000) + next, of(room));
            next += of(room).length;
        }
    };
    put(0xdd0034, word(0x8000));
    lists(0xdd8000, room => MADE_ROOMS[room]?.ways ?? [...word(TO_WORLD | 18), ...spot(2, 6)]);
    lists(0xe0e000, room => {
        const { entry = 0, floors = [] } = MADE_ROOMS[room] ?? {};
        return [0, ...word(entry), ...floors];
    });
    lists(0xd48000, room => MADE_ROOMS[room]?.things ?? []);
    for (let room = 0; room < ROOMS; room++)
        put(0xdd0040 + room * ROOM_BYTES, [0, 0, ...(MADE_ROOMS[room]?.edges ?? [0, 0, 19, 11])]);
    for (const [i, bank] of [0xde0000, 0xdf0000, 0xe00000].entries()) {
        let next = EVENTS_A_BANK * 2;
        for (let n = 0; n < EVENTS_A_BANK; n++) {
            const event = EVENTS[i * EVENTS_A_BANK + n] ?? [0xfe];
            put(bank + n * 2, word(next));
            put(bank + next, event);
            next += event.length;
        }
    }
    return rom;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
