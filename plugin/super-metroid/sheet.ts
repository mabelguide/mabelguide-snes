import { extent, meshWithCells } from '@mabelguide/sdk';
import { SCREEN_PX } from './blocks.js';
import { toWorld } from './places.js';

/*
 * An area's picture: every screen of it that is anything, packed close in one picture, and a flat mesh
 * that says where each part lies. The whole area as one picture would be mostly nothing, and three
 * times what a tablet can hold. The app draws such a mesh with ordinary images, in the game's own
 * pixels (MAP-598 in the core repo), and only the rooms she has been in.
 */

/** Screens beside each other in one room, and where they lie on the area's map, in screens. */
export interface Strip {
    readonly cell: string;
    readonly column: number;
    readonly row: number;
    readonly length: number;
}

export interface Packed extends Strip {
    /** where it is in the picture, in screens */
    readonly atColumn: number;
    readonly atRow: number;
}

export interface Packing {
    readonly across: number;
    readonly down: number;
    readonly strips: readonly Packed[];
}

/** Lays the strips in rows, the longest first, each in the first row with room for it. */
export function pack(strips: readonly Strip[]): Packing {
    const screens = strips.reduce((sum, s) => sum + s.length, 0);
    const longest = extent(
        strips.map(s => s.length),
        'an area’s screens',
    ).max;
    const across = Math.max(Math.ceil(Math.sqrt(screens)), longest);
    const rows: number[] = [];
    const packed = [...strips]
        .sort((a, b) => b.length - a.length)
        .map(strip => {
            const free = rows.findIndex(used => used + strip.length <= across);
            const atRow = free < 0 ? rows.length : free;
            const atColumn = rows[atRow] ?? 0;
            rows[atRow] = atColumn + strip.length;
            return { ...strip, atColumn, atRow };
        });
    return { across, down: rows.length, strips: packed };
}

const HEAD_BYTES = 32;
const VERTEX_BYTES = 36;
const VERSION = 1;
const WHITE = 0xffffffff;
/* two triangles that leave out opposite corners */
const CORNERS = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 0],
    [0, 1],
    [1, 1],
] as const;

/** The mesh: a rectangle for each strip, lying flat where the strip does. */
export function meshOf({ strips }: Packing): Uint8Array {
    const count = strips.length * CORNERS.length;
    const data = new Uint8Array(HEAD_BYTES + count * VERTEX_BYTES);
    const view = new DataView(data.buffer);
    data.set([0x47, 0x53, 0x33, 0x44]); /* GS3D */
    view.setUint32(4, VERSION, true);
    view.setUint32(8, count, true);
    let at = HEAD_BYTES;
    for (const strip of strips)
        for (const [u, v] of CORNERS) {
            const world = toWorld(
                (strip.column + u * strip.length) * SCREEN_PX,
                (strip.row + v) * SCREEN_PX,
            );
            [...world, u, v].forEach((n, i) => view.setFloat32(at + i * 4, n, true));
            [strip.atColumn, strip.atRow, strip.length, 1].forEach((n, i) =>
                view.setUint16(at + 20 + i * 2, n * SCREEN_PX, true),
            );
            view.setUint32(at + 28, WHITE, true);
            at += VERTEX_BYTES;
        }
    return meshWithCells(
        data,
        strips.flatMap(({ cell }) => [cell, cell]),
    );
}
