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
/* what is no part of his room is black */
const OPAQUE = 255;

/** Every drawn pixel that hangs together with one of the cells, a whole stretch of a row at a time. */
function hangsTogether({ drawn, width, height }: Painted, from: readonly number[]): Uint8Array {
    const mine = new Uint8Array(width * height);
    const endOf = (at: number, last: number): number => {
        const gap = drawn.indexOf(0, at);
        return gap < 0 ? last : Math.min(gap, last);
    };
    const next = [...from];
    for (let i = next.pop(); i !== undefined; i = next.pop()) {
        if (mine[i] || !drawn[i]) continue;
        const row = i - (i % width);
        const begin = Math.max(row, drawn.lastIndexOf(0, i) + 1);
        const end = endOf(i, row + width);
        mine.fill(1, begin, end);
        /* one pixel of each stretch above and below that touches this one */
        for (const beside of [-width, width]) {
            const last = end + beside;
            if (last <= 0 || begin + beside >= drawn.length) continue;
            let at = drawn.indexOf(1, begin + beside);
            while (at >= 0 && at < last) {
                next.push(at);
                at = drawn.indexOf(1, endOf(at, last));
            }
        }
    }
    return mine;
}

/** The rows and columns that hold any of it, first and last; none where nothing is his. */
function edgesOf(mine: Uint8Array, width: number) {
    let edges: { left: number; right: number; top: number; bottom: number } | undefined;
    for (let y = 0; y * width < mine.length; y++) {
        const row = mine.subarray(y * width, (y + 1) * width);
        const [first, last] = [row.indexOf(1), row.lastIndexOf(1)];
        if (first < 0) continue;
        edges = {
            left: Math.min(edges?.left ?? first, first),
            right: Math.max(edges?.right ?? last, last),
            top: edges?.top ?? y,
            bottom: y,
        };
    }
    return edges;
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
    const edges = need(edgesOf(mine, width), `room ${room.number}: no picture where its ground is`);
    const { left, right } = edges;
    /* spread-ok: a room has a few chests */
    const top = Math.min(edges.top, ...hangs.map(y => y - sheetTop));
    /* spread-ok: a room has a few chests */
    const bottom = Math.max(edges.bottom, ...hangs.map(y => y - sheetTop));
    const [across, down] = [right - left + 1, bottom - top + 1];
    const out = new Uint8Array(across * down * RGBA);
    for (let i = 0; i < across * down; i++) out[i * RGBA + 3] = OPAQUE;
    for (let y = edges.top; y <= edges.bottom; y++) {
        const [begin, end] = [y * width + left, y * width + right + 1];
        const row = mine.subarray(begin, end);
        for (let x = row.indexOf(1); x >= 0; ) {
            const gap = row.indexOf(0, x);
            const stop = gap < 0 ? across : gap;
            const to = ((y - top) * across + x) * RGBA;
            out.set(pixels.subarray((begin + x) * RGBA, (begin + stop) * RGBA), to);
            x = row.indexOf(1, stop);
        }
    }
    return { left: sheetLeft + left, top: sheetTop + top, width: across, height: down, pixels: out };
}
