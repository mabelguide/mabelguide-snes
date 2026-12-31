import type { Drawings } from './drawings.js';
import { paintNumber } from './places.js';
import { BLOCKS_ACROSS, BLOCKS_DOWN, SECTOR, SECTORS_ACROSS } from './sheet.js';
import type { World } from './world.js';

/*
 * The world's one sheet, cut into the places it holds: blocks that touch, corners too, with the
 * same tiles and colours. Between two rooms there is nothing but black.
 */

export interface Room {
    /** the tiles and colours it is drawn with, and which of the rooms drawn so it is */
    readonly paint: number;
    readonly number: number;
    /** the smallest box of blocks around it */
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
    /** the sectors any of it lies in, by their numbers */
    readonly sectors: readonly number[];
}

export interface Rooms {
    readonly all: readonly Room[];
    /** The room a block is in: null in the black between them. */
    at(x: number, y: number): Room | null;
}

const BLACK = 0xff000000;
const NONE = -1;
const EMPTY = -2;

type AtBlock = (x: number, y: number) => boolean;

/** Whether nothing is to be seen of a block, whatever has happened in the story. */
function blackIn(world: World, drawings: readonly Drawings[]): AtBlock {
    const known = new Map<string, boolean>();
    return (x, y) => {
        const { tiles, colours } = world.sector(x, y);
        const block = world.block(x, y);
        const key = `${tiles} ${colours} ${block}`;
        const isEmpty =
            known.get(key) ??
            drawings.every(d =>
                d.block(tiles, colours, block).every(pixel => pixel === 0 || pixel === BLACK),
            );
        known.set(key, isEmpty);
        return isEmpty;
    };
}

/** `canWalk`: black that can be walked on is part of its room (a street at night, a dark floor). */
export function roomsOf(world: World, drawings: readonly Drawings[], canWalk: AtBlock): Rooms {
    const isBlack = blackIn(world, drawings);
    const isEmpty: AtBlock = (x, y) => isBlack(x, y) && !canWalk(x, y);
    const paintAt = (x: number, y: number): number => {
        const { tiles, colours } = world.sector(x, y);
        return paintNumber(tiles, colours);
    };
    const of = new Int32Array(BLOCKS_ACROSS * BLOCKS_DOWN).fill(NONE);
    const all: Room[] = [];
    const counts = new Map<number, number>();

    /* takes in every block that can be reached from this one */
    const fill = (from: number): Room => {
        const paint = paintAt(from % BLOCKS_ACROSS, Math.floor(from / BLOCKS_ACROSS));
        const queue = [from];
        of[from] = all.length;
        const sectors = new Set<number>();
        let [left, top, right, bottom] = [BLOCKS_ACROSS, BLOCKS_DOWN, 0, 0];
        for (const at of queue) {
            const [x, y] = [at % BLOCKS_ACROSS, Math.floor(at / BLOCKS_ACROSS)];
            [left, right] = [Math.min(left, x), Math.max(right, x)];
            [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
            sectors.add(
                Math.floor(y / SECTOR.down) * SECTORS_ACROSS + Math.floor(x / SECTOR.across),
            );
            for (let v = Math.max(0, y - 1); v <= Math.min(BLOCKS_DOWN - 1, y + 1); v++)
                for (let u = Math.max(0, x - 1); u <= Math.min(BLOCKS_ACROSS - 1, x + 1); u++) {
                    const next = v * BLOCKS_ACROSS + u;
                    if (of[next] !== NONE || paintAt(u, v) !== paint || isEmpty(u, v)) continue;
                    of[next] = all.length;
                    queue.push(next);
                }
        }
        const number = (counts.get(paint) ?? 0) + 1;
        counts.set(paint, number);
        return {
            paint,
            number,
            left,
            top,
            across: right - left + 1,
            down: bottom - top + 1,
            sectors: [...sectors].sort((a, b) => a - b),
        };
    };

    for (let at = 0; at < of.length; at++) {
        if (of[at] !== NONE) continue;
        if (isEmpty(at % BLOCKS_ACROSS, Math.floor(at / BLOCKS_ACROSS))) of[at] = EMPTY;
        else all.push(fill(at));
    }
    return {
        all,
        at: (x, y) =>
            x < 0 || y < 0 || x >= BLOCKS_ACROSS || y >= BLOCKS_DOWN
                ? null
                : (all[of[y * BLOCKS_ACROSS + x] ?? NONE] ?? null),
    };
}
