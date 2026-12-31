import type { Machine } from '../console/machine.js';
import { ROM } from './addresses.js';
import { ROOM_PX, ROOMS_ACROSS } from './palaces.js';

/*
 * A dungeon's floors as the cartridge's own pause map lays them out: which rooms are on each floor,
 * where each lies in the floor's square, and which quarters of a room are any part of the dungeon.
 */

const SQUARE = 5;
const CELLS = SQUARE * SQUARE;
/* a cell of a floor's square with no room */
const NO_ROOM = 0x0f;
const QUARTERS = 4;
/* the pause map's own drawing of a quarter that is nothing */
const NO_QUARTER = 0x0b00;

export interface FloorRoom {
    readonly room: number;
    /** its quarters that are part of the dungeon: top left, top right, bottom left, bottom right */
    readonly quarters: readonly boolean[];
}

/** Rooms that lie together on a floor as they do in the game's own numbering of rooms. */
export interface Sheet {
    readonly rooms: readonly FloorRoom[];
    /** where room 0 would lie on the floor's square, in rooms */
    readonly left: number;
    readonly top: number;
}

export interface Floor {
    /** as the game counts it: 0 is 1F, -1 is B1 */
    readonly number: number;
    /** one, but where the game moves a room on its map from where its number has it */
    readonly sheets: readonly Sheet[];
}

const bankOf = (table: number): number => table & 0xff0000;

export const columnOf = (room: number): number => room % ROOMS_ACROSS;
export const rowOf = (room: number): number => Math.floor(room / ROOMS_ACROSS);
/** a room's top left corner where the game has it, in its pixels */
export const cornerOf = (room: number): { left: number; top: number } => ({
    left: columnOf(room) * ROOM_PX,
    top: rowOf(room) * ROOM_PX,
});

function sheetsOf(cells: ReadonlyArray<FloorRoom | null>): Sheet[] {
    const sheets = new Map<string, { left: number; top: number; rooms: FloorRoom[] }>();
    cells.forEach((cell, i) => {
        if (!cell) return;
        const left = (i % SQUARE) - columnOf(cell.room);
        const top = Math.floor(i / SQUARE) - rowOf(cell.room);
        const key = `${left}:${top}`;
        const sheet = sheets.get(key) ?? { left, top, rooms: [] };
        sheet.rooms.push(cell);
        sheets.set(key, sheet);
    });
    /* the biggest first: it is the floor, and the others lie beside it */
    return [...sheets.values()].sort((a, b) => b.rooms.length - a.rooms.length);
}

/** The floors of a dungeon that have a room, lowest first. */
export function floorsOf(machine: Machine, palace: number): Floor[] {
    const word = (address: number) => machine.read(address) | (machine.read(address + 1) << 8);
    const grid = bankOf(ROM.floorSquares) | word(ROM.floorSquares + palace);
    const drawings = bankOf(ROM.roomDrawings) | word(ROM.roomDrawings + palace);
    const shape = word(ROM.floorCounts + palace);
    const [below, above] = [shape & 0xf, (shape >> 4) & 0xf];
    let drawn = 0;
    const roomAt = (cell: number): FloorRoom | null => {
        const room = machine.read(grid + cell);
        if (room === NO_ROOM) return null;
        const drawing = machine.read(drawings + drawn++) * QUARTERS;
        const quarters = Array.from(
            { length: QUARTERS },
            (_, q) => word(ROM.quarterDrawings + (drawing + q) * 2) !== NO_QUARTER,
        );
        return { room, quarters };
    };
    return Array.from({ length: below + above }, (_, floor) => ({
        number: floor - below,
        sheets: sheetsOf(Array.from({ length: CELLS }, (_, i) => roomAt(floor * CELLS + i))),
    })).filter(floor => floor.sheets.length > 0);
}

/** What the game calls a floor. */
export const floorName = (floor: number): string => (floor < 0 ? `B${-floor}` : `${floor + 1}F`);
