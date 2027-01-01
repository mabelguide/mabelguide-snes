import type { Machine } from '../console/machine.js';
import { TILE_PX } from '../console/tiles.js';
import { RAM, ROM } from './addresses.js';
import { TILES_ACROSS } from './palace-rooms.js';

/*
 * What there is to find and to open in a room, from the cartridge's own lists of each and from where
 * its loader puts them. Places are in the room's own pixels, from its top left corner.
 */

export interface Spot {
    readonly x: number;
    readonly y: number;
}

export interface Chest extends Spot {
    readonly isBig: boolean;
    /** the game's own number for what is in it */
    readonly holds: number;
    /** its place in the room's own count of chests, from 0 */
    readonly number: number;
    /** the room has it; the cartridge's list has some that no room draws */
    readonly isThere: boolean;
}
export interface Door extends Spot {
    readonly kind: 'small-key' | 'big-key' | 'bomb' | 'dash';
    /** its place in the room's own count of doors, from 0 */
    readonly number: number;
}
export interface Key extends Spot {
    readonly from: 'enemy' | 'pot' | 'floor' | 'torch';
    readonly isBig: boolean;
}
export interface Stairs extends Spot {
    readonly goesUp: boolean;
    readonly to: number;
}
/** Someone or something of the kinds asked for, by the game's own number for the kind. */
export interface Being extends Spot {
    readonly kind: number;
}

const CHESTS = 168;
const BIG_CHEST = 0x8000;
const LIST_END = 0xff;
const BLOCK_PX = 16;
const KEY = 0xe4;
const BIG_KEY = 0xe5;
/* in a dungeon, a small key out of reach on a torch */
const KEY_ON_TORCH = 0x3b;
/* what a list says in place of a row when who it names before it carries a key */
const CARRIES = { small: 0xfe, big: 0xfd } as const;
/* a row whose column is past the room is a machine of the room's, and no being */
const FIRST_MACHINE = 0xe0;
const KEY_UNDER_POT = 0x08;
/** the save has a bit for the first four of a room's doors only */
export const DOORS_SAVED = 4;

const DOOR_KINDS: ReadonlyMap<number, Door['kind']> = new Map([
    [0x1c, 'small-key'],
    [0x1e, 'big-key'],
    [0x20, 'small-key'],
    [0x22, 'small-key'],
    [0x24, 'small-key'],
    [0x26, 'small-key'],
    [0x28, 'dash'],
    [0x2a, 'bomb'],
    [0x2e, 'bomb'],
]);
/* from the tile a door is drawn from to its middle, in tiles, by the way it is: north, south, west,
 * east */
const DOOR_MIDDLES: readonly Spot[] = [
    { x: 2, y: 1.5 },
    { x: 2, y: 2 },
    { x: 1.5, y: 2 },
    { x: 1.5, y: 2 },
];

const read16 = (machine: Machine, address: number): number =>
    machine.read(address) | (machine.read(address + 1) << 8);

/* a tile of either layer, by its number in it */
const spotOf = (tile: number, middle: Spot): Spot => ({
    x: ((tile % TILES_ACROSS) + middle.x) * TILE_PX,
    y: ((Math.floor(tile / TILES_ACROSS) % TILES_ACROSS) + middle.y) * TILE_PX,
});

/** The chests of a loaded room. */
export function chestsOf(machine: Machine, room: number): Chest[] {
    const chests: Chest[] = [];
    for (let i = 0; i < CHESTS; i++) {
        const at = ROM.chests + i * 3;
        const listed = read16(machine, at);
        if ((listed & ~BIG_CHEST) !== room) continue;
        const number = chests.length;
        const isBig = (listed & BIG_CHEST) !== 0;
        const placed = machine.word(RAM.chests + number * 2);
        const middle = isBig ? { x: 2, y: 1.5 } : { x: 1, y: 1 };
        chests.push({
            number,
            isBig,
            holds: machine.read(at + 2),
            isThere: placed !== 0,
            ...spotOf((placed & 0x3fff) >> 1, middle),
        });
    }
    return chests;
}

/** The doors of a loaded room that have to be opened with something. */
export function doorsOf(machine: Machine): Door[] {
    const doors: Door[] = [];
    for (let number = 0; number < machine.word(RAM.doors) / 2; number++) {
        const kind = DOOR_KINDS.get(machine.word(RAM.doorKinds + number * 2) & 0xfe);
        const middle = DOOR_MIDDLES[machine.word(RAM.doorWays + number * 2) & 3];
        if (!kind || !middle || number >= DOORS_SAVED) continue;
        const tile = machine.word(RAM.doorsAt + number * 2) >> 1;
        doors.push({ number, kind, ...spotOf(tile, middle) });
    }
    return doors;
}

/** The staircases of a loaded room that lead to another. */
export function stairsOf(machine: Machine): Stairs[] {
    const up = machine.word(RAM.staircasesUp) / 2;
    return Array.from({ length: machine.word(RAM.staircasesAll) / 2 }, (_, i) => ({
        goesUp: i < up,
        to: machine.read(0x7e0000 + RAM.leadsTo + 1 + i),
        ...spotOf(machine.word(RAM.staircases + i * 2), { x: 2, y: 2 }),
    }));
}

interface Row {
    readonly row: number;
    readonly column: number;
    readonly kind: number;
}
function rowsOf(machine: Machine, room: number): Row[] {
    const bank = ROM.roomThings & 0xff0000;
    const rows: Row[] = [];
    /* the first byte says how they are drawn over one another */
    let at = (bank | read16(machine, ROM.roomThings + room * 2)) + 1;
    for (; machine.read(at) !== LIST_END; at += 3)
        rows.push({
            row: machine.read(at),
            column: machine.read(at + 1),
            kind: machine.read(at + 2),
        });
    return rows;
}
const blockOf = ({ row, column }: Row): Spot => ({
    x: ((column & 0x1f) + 0.5) * BLOCK_PX,
    y: ((row & 0x1f) + 0.5) * BLOCK_PX,
});

/** Who and what stands in a room, of the kinds asked for. */
export const beingsOf = (machine: Machine, room: number, kinds: ReadonlySet<number>): Being[] =>
    rowsOf(machine, room)
        .filter(row => row.column < FIRST_MACHINE && kinds.has(row.kind))
        .map(row => ({ kind: row.kind, ...blockOf(row) }));

/** What a room's own machines drop or send out, of a kind numbered apart from the beings'. */
export const spawnersOf = (machine: Machine, room: number): Being[] =>
    rowsOf(machine, room)
        .filter(row => row.column >= FIRST_MACHINE)
        .map(row => ({ kind: row.kind, ...blockOf(row) }));

function keysUnderPots(machine: Machine, room: number): Key[] {
    const bank = ROM.roomPots & 0xff0000;
    const keys: Key[] = [];
    let at = bank | read16(machine, ROM.roomPots + room * 2);
    for (; read16(machine, at) !== 0xffff; at += 3) {
        if (machine.read(at + 2) !== KEY_UNDER_POT) continue;
        const tile = (read16(machine, at) & 0x1fff) >> 1;
        keys.push({ from: 'pot', isBig: false, ...spotOf(tile, { x: 1, y: 1 }) });
    }
    return keys;
}

/** The keys of a room that aren't in a chest. */
export function keysOf(machine: Machine, room: number): Key[] {
    const rows = rowsOf(machine, room);
    const keys = rows.flatMap((row, i): Key[] => {
        if (row.kind === KEY_ON_TORCH) return [{ from: 'torch', isBig: false, ...blockOf(row) }];
        if (row.kind !== KEY && row.kind !== BIG_KEY) return [];
        const carrier = rows[i - 1];
        const isCarried = row.row === CARRIES.small || row.row === CARRIES.big;
        if (isCarried && carrier)
            return [{ from: 'enemy', isBig: row.row === CARRIES.big, ...blockOf(carrier) }];
        return [{ from: 'floor', isBig: row.kind === BIG_KEY, ...blockOf(row) }];
    });
    return [...keys, ...keysUnderPots(machine, room)];
}
