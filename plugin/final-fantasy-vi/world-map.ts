import { guardNotNull, type AssetOutput, type Condition, type MapLandmark } from '@mabelguide/sdk';
import { shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { WORLDS } from './addresses.js';
import { OUTLINE } from './colours.js';
import { TILE_PX } from './field.js';
import type { Gazetteer, Place } from './gazetteer.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { toWorld, WORLD_IDS } from './places.js';
import type { Rom } from './rom.js';
import { STEPS } from './steps.js';
import { cornersOf, ENCODING, UNITS_A_PX } from './room-map.js';
import { fullName } from './room-pins.js';
import { doorsOf } from './things.js';

/*
 * A world as he walks on it, from straight above: 256 by 256 tiles of the game's own. The game
 * tilts it and rounds it off as he goes; the tiles are these.
 */

const TILES = 256;
const RGBA = 4;
const HYSTERESIS_MS = 200;
/* what a world's graphics unpack to: which four small tiles make each tile, then the small tiles,
 * a half byte to a pixel, then which sixteen colours each of those has, a half byte to a tile */
const SMALL_AT = 0x400;
const COLOURS_AT = 0x2400;
const SMALL_BYTES = 32;
const SMALL_PX = 8;
const COLOURS = 128;
const CHANNEL_MAX = 31;

function coloursOf(rom: Rom, palette: number): Uint32Array {
    return Uint32Array.from({ length: COLOURS }, (_, i) => {
        const colour = i === 0 ? 0 : rom.word(palette + i * 2);
        const channel = (c: number): number =>
            Math.round((((colour >> (5 * c)) & CHANNEL_MAX) * 255) / CHANNEL_MAX) << (8 * c);
        return (0xff000000 | channel(0) | channel(1) | channel(2)) >>> 0;
    });
}

/** Each of a world's 256 tiles, drawn. */
function tilesOf(graphics: Uint8Array, colours: Uint32Array): Uint32Array[] {
    return Array.from({ length: TILES }, (_, tile) => {
        const out = new Uint32Array(TILE_PX * TILE_PX);
        for (let i = 0; i < out.length; i++) {
            const [x, y] = [i % TILE_PX, Math.floor(i / TILE_PX)];
            const small = graphics[tile * 4 + (y >> 3) * 2 + (x >> 3)] ?? 0;
            const pixel = (y & 7) * SMALL_PX + (x & 7);
            const pair = graphics[SMALL_AT + small * SMALL_BYTES + (pixel >> 1)] ?? 0;
            const group = graphics[COLOURS_AT + (small >> 1)] ?? 0;
            const colour =
                ((pixel & 1) === 0 ? pair & 15 : pair >> 4) |
                (((small & 1) === 0 ? group & 15 : group >> 4) << 4);
            out[i] = colours[colour & (COLOURS - 1)] ?? 0;
        }
        return out;
    });
}

function paintWorld(world: Uint8Array, tiles: readonly Uint32Array[]) {
    const size = TILES * TILE_PX;
    const whole = new Uint32Array(size * size);
    for (let i = 0; i < TILES * TILES; i++) {
        const tile = tiles[world[i] ?? 0];
        guardNotNull(tile, 'a tile past the last');
        const at = (Math.floor(i / TILES) * size + (i % TILES)) * TILE_PX;
        for (let line = 0; line < TILE_PX; line++)
            whole.set(tile.subarray(line * TILE_PX, (line + 1) * TILE_PX), at + line * size);
    }
    return {
        width: size,
        height: size,
        pixels: new Uint8Array(whole.buffer, 0, whole.length * RGBA),
    };
}

/* what the game says of a tile of a world: nobody walks there, and (of those) it is the sea */
const NOT_ON_FOOT = 0x10;
const IS_SEA = 0x40;

function outlineOf(rom: Rom, world: Uint8Array, kinds: number) {
    const all = Array.from(world, tile => {
        const kind = rom.byte(kinds + tile * 2);
        if ((kind & NOT_ON_FOOT) === 0) return 'ground';
        return (kind & IS_SEA) !== 0 ? 'water' : 'wall';
    });
    return (['water', 'ground', 'wall'] as const).map(kind => ({
        fill: OUTLINE[kind],
        paths: [shapeOf({ kinds: all, across: TILES }, kind)],
    }));
}

/** The places one can walk into, each once for every spot of it that lies apart. */
function placePins(rom: Rom, map: 0 | 1, gazetteer: Gazetteer): MapLandmark[] {
    const groups: Array<{
        readonly into: Place;
        readonly shutWhen: Condition | undefined;
        readonly spots: Array<[number, number]>;
    }> = [];
    for (const { x, y, to, toX, toY, shutWhen } of doorsOf(rom, map)) {
        const into = to === 'back' ? null : gazetteer.placeAt(to, toX, toY);
        if (!into) continue;
        const isNear = ([a, b]: readonly [number, number]): boolean =>
            Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1;
        const group = groups.find(g => g.into.map === into.map && g.spots.some(isNear));
        if (group) group.spots.push([x, y]);
        else groups.push({ into, shutWhen, spots: [[x, y]] });
    }
    return groups.map(({ into, shutWhen, spots }) => {
        const mean = (axis: 0 | 1): number =>
            (spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length + 0.5) * TILE_PX;
        const pinId = `place-${map}-${into.map}-${(spots[0] ?? []).join('-')}`;
        const locationId = WORLD_IDS[map];
        return {
            id: pinId,
            label: fullName(into),
            world: toWorld(mean(0), mean(1)),
            kind: 'exit',
            category: PIN_CATEGORIES.ways,
            area: into.id,
            opensPlace: into.id,
            ...(shutWhen ? { hiddenWhen: shutWhen } : {}),
            /* always there, and ringed while the story sends him to it */
            ...(STEP_PINS.has(pinId) ? { goal: { locationId, pinId, always: true } } : {}),
        };
    });
}

const STEP_PINS = new Set(STEPS.flatMap(({ pin }) => (pin === undefined ? [] : [pin])));

/* the same for both: that there is a second is the story's to tell */
export const WORLD_NAME = 'World Map';

export function worldOutputs(rom: Rom, map: 0 | 1, gazetteer: Gazetteer): AssetOutput[] {
    const { tiles, graphics, palette, kinds } = WORLDS[map];
    const id = WORLD_IDS[map];
    const world = rom.unpack(tiles);
    const view: [number, number] = [TILES * UNITS_A_TILE, TILES * UNITS_A_TILE];
    return [
        {
            kind: 'floorplan',
            id,
            drawing: { width: view[0], height: view[1], layers: outlineOf(rom, world, kinds) },
        },
        {
            kind: 'image',
            id,
            purpose: 'map',
            encoding: ENCODING,
            ...paintWorld(world, tilesOf(rom.unpack(graphics), coloursOf(rom, palette))),
        },
        {
            kind: 'location',
            id,
            location: {
                name: WORLD_NAME,
                map: {
                    viewBox: view,
                    hysteresisMs: HYSTERESIS_MS,
                    layers: [
                        {
                            id,
                            name: WORLD_NAME,
                            priority: 1,
                            rooms: [],
                            svg: `maps/${id}.svg`,
                            affine: [UNITS_A_PX, 0, 0, 0, -UNITS_A_PX, 0],
                            headingOffsetDeg: 0,
                            headingSign: 1,
                            landmarks: [
                                ...placePins(rom, map, gazetteer),
                                ...cornersOf(0, 0, TILES, TILES),
                            ],
                        },
                    ],
                },
            },
        },
    ];
}
