import type { Picture } from '../console/tiles.js';
import type { Field } from './ground.js';

/* The part of a map worth showing: many are a few rooms in the corner of a great black sheet. */

/** In fields. */
export interface Frame {
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
}

/* about what the game's own screen shows round somebody at the edge */
const MARGIN = 8;
const RGBA = 4;

/** Everything one can stand on, with a margin round it, as far as the map goes. */
export function frameOf(fields: readonly Field[], across: number): Frame {
    const down = fields.length / across;
    let [left, top, right, bottom] = [across, down, 0, 0];
    for (const [i, { kind }] of fields.entries()) {
        if (kind === 'wall') continue;
        const [x, y] = [i % across, Math.floor(i / across)];
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
    }
    if (left >= right) return { left: 0, top: 0, across, down };
    left = Math.max(0, left - MARGIN);
    top = Math.max(0, top - MARGIN);
    return {
        left,
        top,
        across: Math.min(across, right + MARGIN) - left,
        down: Math.min(down, bottom + MARGIN) - top,
    };
}

export function cutPicture({ width, pixels }: Picture, frame: Frame, fieldPx: number): Picture {
    const [left, top] = [frame.left * fieldPx, frame.top * fieldPx];
    const [across, down] = [frame.across * fieldPx, frame.down * fieldPx];
    const out = new Uint8Array(across * down * RGBA);
    for (let y = 0; y < down; y++) {
        const from = ((top + y) * width + left) * RGBA;
        out.set(pixels.subarray(from, from + across * RGBA), y * across * RGBA);
    }
    return { width: across, height: down, pixels: out };
}

/** The fields within a frame, row by row. */
export const cutFields = <T>(fields: readonly T[], across: number, frame: Frame): T[] =>
    Array.from({ length: frame.across * frame.down }, (_, i) => {
        const [x, y] = [i % frame.across, Math.floor(i / frame.across)];
        return fields[(frame.top + y) * across + frame.left + x];
    }).filter((field): field is NonNullable<typeof field> => field !== undefined);
