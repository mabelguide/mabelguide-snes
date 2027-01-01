/*
 * The rooms of a map. The game lays a building's rooms, or a cave's, side by side on one sheet with
 * the dark between them, and one walks from one to another through a door. The Map shows the room he
 * is in, so each is a place of its own.
 *
 * Both sides find them here: the maps' builder from the cartridge, and the reader from the running
 * game's memory, where the same sheet is unpacked. So nothing of a room is kept in this plugin.
 */

/** A map's first layer and how its tiles behave: all that says where its rooms are. */
export interface Sheet {
    /** which list of behaviours its tiles have */
    readonly tileKinds: number;
    /** the size of what one can see of it, in tiles */
    readonly across: number;
    readonly down: number;
    /** the first layer's tile at a place */
    tile(x: number, y: number): number;
    /** the two bytes that say how a tile behaves */
    kind(tile: number): readonly [number, number];
}

export interface Room {
    /** where its corner is on the sheet, in tiles: the game's own place for it, and its name here */
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
}

/** Which room each tile of a sheet is of, by the room's place in `rooms`; -1 in the dark. */
export interface Rooms {
    readonly rooms: readonly Room[];
    readonly of: Int16Array;
    readonly across: number;
    readonly down: number;
}

/* the dark a sheet is filled with, whatever its tiles */
const DARK = 1;
/* and the dark that stops one, by the list of behaviours the sheet has: as black */
const DARK_WALLS: ReadonlyMap<number, readonly number[]> = new Map([
    [5, [15]],
    [6, [17]],
    [7, [8]],
    [9, [16, 17]],
    [10, [15]],
    [16, [11, 16]],
    [19, [30]],
    [23, [12, 14]],
    [24, [3, 62]],
    [31, [3]],
    [32, [14, 0]],
    [34, [0]],
    [36, [2, 105]],
    [37, [105]],
    [40, [50]],
]);

const COUNTER = 7;
const WAYS_OFF = 0x0f;

/** Whether one can stand on a tile: it isn't a wall or a counter, and one can step off it. */
export const isGround = ([first, second]: readonly [number, number]): boolean =>
    (first & COUNTER) !== COUNTER && (second & WAYS_OFF) !== 0;

const OFF_THE_SHEET = -2;
const AROUND = [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => [x, y] as const));

export function roomsOf(sheet: Sheet): Rooms {
    const { across, down } = sheet;
    const walls = DARK_WALLS.get(sheet.tileKinds) ?? [];
    const of = new Int16Array(across * down).fill(-1);
    const isDrawn = (x: number, y: number): boolean => {
        const tile = sheet.tile(x, y);
        return tile !== DARK && !walls.includes(tile);
    };
    const rooms: Room[] = [];
    for (let start = 0; start < of.length; start++) {
        if (of[start] !== -1 || !isDrawn(start % across, Math.floor(start / across))) continue;
        const number = rooms.length;
        const tiles = [start];
        of[start] = number;
        let [left, right, bottom] = [start % across, start % across, 0];
        for (const at of tiles) {
            const [x, y] = [at % across, Math.floor(at / across)];
            [left, right, bottom] = [Math.min(left, x), Math.max(right, x), Math.max(bottom, y)];
            for (const [dx, dy] of AROUND) {
                const [nx, ny] = [x + dx, y + dy];
                if (nx < 0 || ny < 0 || nx >= across || ny >= down) continue;
                const next = ny * across + nx;
                if (of[next] !== -1 || !isDrawn(nx, ny)) continue;
                of[next] = number;
                tiles.push(next);
            }
        }
        const top = Math.floor(start / across);
        rooms.push({ left, top, across: right - left + 1, down: bottom - top + 1 });
    }
    return { rooms, of, across, down };
}

const BESIDE = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
] as const;

/**
 * What lies in the middle of one room and is none of it, by the room's place in `rooms`; -1 for all
 * else. On some sheets the tile taken for the dark is a piece of the ground's edge.
 */
export function holesOf({ of, across, down }: Rooms): Int16Array {
    const holes = new Int16Array(of.length).fill(-1);
    const seen = new Uint8Array(of.length);
    for (let start = 0; start < of.length; start++) {
        if (of[start] !== -1 || seen[start]) continue;
        const tiles = [start];
        seen[start] = 1;
        const beside = new Set<number>();
        for (const at of tiles)
            for (const [dx, dy] of BESIDE) {
                const [nx, ny] = [(at % across) + dx, Math.floor(at / across) + dy];
                const isOnSheet = nx >= 0 && ny >= 0 && nx < across && ny < down;
                const next = ny * across + nx;
                const number = isOnSheet ? (of[next] ?? -1) : OFF_THE_SHEET;
                if (number !== -1) beside.add(number);
                else if (!seen[next]) {
                    seen[next] = 1;
                    tiles.push(next);
                }
            }
        const [only = -1] = beside;
        if (beside.size === 1 && only !== OFF_THE_SHEET) for (const at of tiles) holes[at] = only;
    }
    return holes;
}

/* he stands in a doorway or on a dark stair a step or two out of the room */
const NEAREST = 3;

/** The room a tile is of, or the one it is at the edge of; null far out in the dark. */
export function roomAt({ rooms, of, across, down }: Rooms, x: number, y: number): Room | null {
    for (let ring = 0; ring <= NEAREST; ring++)
        for (let dy = -ring; dy <= ring; dy++)
            for (let dx = -ring; dx <= ring; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
                const [nx, ny] = [x + dx, y + dy];
                if (nx < 0 || ny < 0 || nx >= across || ny >= down) continue;
                const room = rooms[of[ny * across + nx] ?? -1];
                if (room) return room;
            }
    return null;
}
