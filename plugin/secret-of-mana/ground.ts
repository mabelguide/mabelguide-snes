import { UNITS_A_TILE, shapeOf } from '../console/outline.js';
import { OUTLINE } from './colours.js';
import type { Maps } from './maps.js';
import { SHEET, type Layer } from './pieces.js';

/*
 * What a field is to walk on, from the bytes the game itself asks. A field may have a slanting edge:
 * then half of it is wall, cut from corner to corner.
 */

const GROUND_BYTES = 4;
const FLOOR = 7;
const WALL = 3;
const OTHER_LEVEL = 1;
const STAIRS = 2;
const SLANTING = 1;
/* a bush, a stone or a fence: solid until a weapon clears it, when the block in the last byte takes its place */
const CLEARED = 0xc;

export type Ground = 'wall' | 'ground' | 'level' | 'stairs' | 'blocked' | 'door';

/** A field's kind, and which corner of it is solid. */
export interface Field {
    readonly kind: Ground;
    readonly corner: Corner | null;
}

type Corner = 'lowerLeft' | 'upperRight' | 'upperLeft' | 'lowerRight';
const CORNERS = new Map<number, Corner>([
    [4, 'lowerLeft'],
    [5, 'upperRight'],
    [6, 'upperLeft'],
    [7, 'lowerRight'],
]);

function kindOf(floor: number, does: number): Ground {
    if (floor === WALL) return does === CLEARED ? 'blocked' : 'wall';
    if (does === STAIRS) return 'stairs';
    return floor === OTHER_LEVEL ? 'level' : 'ground';
}

export function fieldsOf(maps: Maps, map: number, which: 0 | 1, layer: Layer): Field[] {
    const grounds = maps.grounds(map, which);
    return Array.from({ length: layer.across * layer.down }, (_, i) => {
        const at = Math.floor(i / layer.across) * SHEET + (i % layer.across);
        const block = (layer.fields[at] ?? 0) * GROUND_BYTES;
        const [floor, edge] = [grounds[block] ?? WALL, grounds[block + 2] ?? 0];
        const kind = kindOf(floor & FLOOR, edge >> 4);
        const isCut = kind !== 'wall' && edge >> 4 === SLANTING;
        return { kind, corner: isCut ? (CORNERS.get(edge & FLOOR) ?? null) : null };
    });
}

const S = UNITS_A_TILE;
/* the solid half, from the field's upper left */
const HALVES: Record<Corner, string> = {
    lowerLeft: `v${S}h${S}Z`,
    upperRight: `h${S}v${S}Z`,
    upperLeft: `h${S}l-${S} ${S}Z`,
    lowerRight: `m${S} 0v${S}h-${S}Z`,
};

const KINDS = ['wall', 'ground', 'level', 'stairs', 'blocked', 'door'] as const;

/** The shapes of a map, with the fields that lead somewhere as doors. */
export function outlineOf(fields: readonly (Field & { isDoor: boolean })[], across: number) {
    const kinds = fields.map(({ kind, isDoor }): Ground => (isDoor ? 'door' : kind));
    const slants = fields
        .flatMap(({ corner, isDoor }, i) =>
            corner === null || isDoor
                ? []
                : `M${(i % across) * S} ${Math.floor(i / across) * S}${HALVES[corner]}`,
        )
        .join('');
    return [
        ...KINDS.flatMap(kind => {
            const path = shapeOf({ kinds, across }, kind);
            return path === '' ? [] : [{ fill: OUTLINE[kind], paths: [path] }];
        }),
        ...(slants === '' ? [] : [{ fill: OUTLINE.wall, paths: [slants] }]),
    ];
}
