import { need } from '../console/need.js';
import { SQUARE_PX, type Painted } from './graphics.js';
import type { Cell } from './ground.js';
import type { Room } from './rooms.js';

/*
 * The game keeps several rooms on one sheet with black between them, and a room's own edges take
 * the others in. Only what hangs together with the ground he can get to is his room.
 */

export interface Part {
    /** where it begins on the whole sheet, in pixels */
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    /** RGBA, a row at a time */
    readonly pixels: Uint8Array;
}

const RGBA = 4;
const BLACK = [0, 0, 0, 255] as const;

/** Every drawn pixel that hangs together with one of the cells. */
function hangsTogether({ drawn, width, height }: Painted, from: readonly number[]): Uint8Array {
    const mine = new Uint8Array(width * height);
    const next = [...from];
    for (let i = next.pop(); i !== undefined; i = next.pop()) {
        if (mine[i] || !drawn[i]) continue;
        mine[i] = 1;
        const x = i % width;
        if (x > 0) next.push(i - 1);
        if (x < width - 1) next.push(i + 1);
        if (i >= width) next.push(i - width);
        if (i < width * (height - 1)) next.push(i + width);
    }
    return mine;
}

/** A room as it is within its own edges, the sky behind it too. */
export const wholeOf = ({ width, height, pixels }: Painted, room: Room): Part => ({
    left: room.left * SQUARE_PX,
    top: room.top * SQUARE_PX,
    width,
    height,
    pixels,
});

/** `hangs`: how far down the sheet each thing is that must be on the picture, drawn there or not. */
export function partOf(
    painted: Painted,
    room: Room,
    cells: readonly Cell[],
    hangs: readonly number[],
): Part {
    const { width, height, pixels } = painted;
    const [sheetLeft, sheetTop] = [room.left * SQUARE_PX, room.top * SQUARE_PX];
    const from = cells
        .filter(({ kind }) => kind !== 'wall')
        .map(({ x, y }) => ({ x: x - sheetLeft, y: y - sheetTop }))
        .filter(({ x, y }) => x >= 0 && y >= 0 && x < width && y < height)
        .map(({ x, y }) => y * width + x);
    const mine = hangsTogether(painted, from);
    const [lefts, tops]: [number[], number[]] = [[], []];
    for (let i = mine.indexOf(1); i >= 0; i = mine.indexOf(1, i + 1)) {
        lefts.push(i % width);
        tops.push(Math.floor(i / width));
    }
    const edge = (values: readonly number[], pick: (a: number, b: number) => number): number =>
        need(
            values.length === 0 ? undefined : values.reduce((a, b) => pick(a, b)),
            `room ${room.number}: no picture where its ground is`,
        );
    const [left, right] = [edge(lefts, Math.min), edge(lefts, Math.max)];
    /* spread-ok: a room has a few chests */
    const top = Math.min(edge(tops, Math.min), ...hangs.map(y => y - sheetTop));
    /* spread-ok: a room has a few chests */
    const bottom = Math.max(edge(tops, Math.max), ...hangs.map(y => y - sheetTop));
    const [across, down] = [right - left + 1, bottom - top + 1];
    const out = new Uint8Array(across * down * RGBA);
    for (let i = 0; i < across * down; i++) {
        const at = (top + Math.floor(i / across)) * width + left + (i % across);
        out.set(mine[at] ? pixels.subarray(at * RGBA, (at + 1) * RGBA) : BLACK, i * RGBA);
    }
    return { left: sheetLeft + left, top: sheetTop + top, width: across, height: down, pixels: out };
}
