import type { FloorplanLayer, LocalManifest, MapLandmark } from '@mabelguide/sdk';
import { OUTLINE } from './colours.js';
import { rectangle, shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { kindIn, type Kind, type KindRange } from './kinds.js';
import { GROUND_ACROSS } from './overworld.js';
import { toWorld, WORLD_PX } from './overworld-size.js';
import type { WorldPlace } from './places.js';

/*
 * A world as the app's Map has it: an outline from how the game says each tile behaves, and the pins.
 * The picture (overworld.ts) lies on the same square, a pixel of the game to a pixel.
 */

const VIEW = GROUND_ACROSS * UNITS_A_TILE;
const SCALE = VIEW / WORLD_PX;
const HYSTERESIS_MS = 200;

/* the game's own number for how a tile behaves, by what it is to the player; the rest is ground */
const KINDS: readonly KindRange[] = [
    ['solid', 0x01, 0x03],
    ['water', 0x08, 0x08],
    ['shallow', 0x09, 0x09],
    ['solid', 0x10, 0x13],
    ['solid', 0x18, 0x1b],
    ['hole', 0x20, 0x20],
    ['solid', 0x26, 0x27],
    ['ledge', 0x28, 0x2f],
    ['solid', 0x42, 0x44],
    ['solid', 0x46, 0x46],
    ['lift', 0x50, 0x57],
];
export const kindOf = (ground: number): Kind => kindIn(KINDS, ground);

export function outlineOf(ground: Uint8Array): FloorplanLayer[] {
    const kinds = Array.from(ground, kindOf);
    const whole = rectangle(0, 0, GROUND_ACROSS, GROUND_ACROSS);
    const drawn = new Set(kinds);
    drawn.delete('ground');
    return [
        { fill: OUTLINE.ground, paths: [whole] },
        ...[...drawn].map(kind => ({
            fill: OUTLINE[kind],
            paths: [shapeOf({ kinds, across: GROUND_ACROSS }, kind)],
        })),
    ];
}

/* three corners, which say where the drawing lies */
const CORNERS: MapLandmark[] = [
    [0, 0],
    [WORLD_PX, 0],
    [0, WORLD_PX],
].map(([x = 0, y = 0], i) => ({
    id: `corner_${i + 1}`,
    label: `Corner ${i + 1}`,
    world: toWorld(x, y),
    kind: 'calibration',
}));

export const VIEW_BOX: [number, number] = [VIEW, VIEW];

/** A world's place in the app's list, with its one floor. */
export function worldLocation(
    { id, name, world, reachedWhen }: WorldPlace,
    pins: readonly MapLandmark[],
): LocalManifest['locations'][string] {
    return {
        name,
        ...(reachedWhen ? { reachedWhen } : {}),
        map: {
            viewBox: VIEW_BOX,
            hysteresisMs: HYSTERESIS_MS,
            layers: [
                {
                    id,
                    name,
                    priority: 1,
                    rooms: [world],
                    svg: `maps/${id}.svg`,
                    affine: [SCALE, 0, 0, 0, -SCALE, 0],
                    headingOffsetDeg: 0,
                    headingSign: 1,
                    landmarks: [...pins, ...CORNERS],
                },
            ],
        },
    };
}
