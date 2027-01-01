import type { AssetOutput, Condition, LocationMeta, MapLandmark } from '@mabelguide/sdk';
import { shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { OUTLINE } from './colours.js';
import { sheetOf, TILE_PX, tileAt, type FieldMap, type Layer } from './field.js';
import type { MapOnFile, Place } from './gazetteer.js';
import { ENCODING, Painter } from './paint.js';
import { toWorld } from './places.js';
import { fullName, pinsOf } from './room-pins.js';
import type { Rom } from './rom.js';
import { holesOf, isGround, type Room, type Rooms } from './rooms.js';

/*
 * A room as the app's Map has it: the game's own tiles from the player's cartridge, all its layers
 * together, with nothing of the rooms beside it on the sheet.
 */

const HYSTERESIS_MS = 200;
const RGBA = 4;
const RGB = 0xffffff;
export const UNITS_A_PX = UNITS_A_TILE / TILE_PX;

const KEEPS_TO_THE_GROUND = 16;
/* the view's middle stays this far from a map's edges, in tiles: it is 16 by 14 */
const VIEW = { left: 8, right: 7, top: 7, bottom: 7 } as const;

const within = (n: number, low: number, high: number): number =>
    high < low ? n : Math.max(low, Math.min(high, n));

/**
 * How far a layer is moved against the first one, in tiles. One that goes slower than the ground (a
 * sky, far mountains) lies as he sees it from the middle of the room.
 */
function shiftOf({ shift, follows }: Layer, field: FieldMap, room: Room): [number, number] {
    const middle = [
        within(room.left + room.across / 2, VIEW.left, field.across - 1 - VIEW.right),
        within(room.top + room.down / 2, VIEW.top, field.down - 1 - VIEW.bottom),
    ] as const;
    const along = (axis: 0 | 1): number =>
        shift[axis] +
        Math.round((middle[axis] * (follows[axis] - KEEPS_TO_THE_GROUND)) / KEEPS_TO_THE_GROUND);
    return [along(0), along(1)];
}

/** Mist, clouds or branches that go by between him and the place: they would only hide it. */
const goesBy = ({ isThirdOver, layers: [, , third] }: FieldMap): boolean =>
    isThirdOver && (third.isMoving || third.follows.some(f => f !== KEEPS_TO_THE_GROUND));

type Tiles = (x: number, y: number, isMine: boolean) => void;

/* calls `at` with each tile of a room's square, and whether it is the room's */
function eachTile({ of, rooms, across }: Rooms, room: Room, at: Tiles): void {
    const number = rooms.indexOf(room);
    for (let y = room.top; y < room.top + room.down; y++)
        for (let x = room.left; x < room.left + room.across; x++)
            at(x, y, of[y * across + x] === number);
}

export function paintRoom(rom: Rom, { field, rooms }: MapOnFile, room: Room) {
    const painter = new Painter(rom, field);
    const [first, second, third] = field.layers;
    const [secondBy, thirdBy] = [shiftOf(second, field, room), shiftOf(third, field, room)];
    const isThirdLeftOut = goesBy(field);
    const width = room.across * TILE_PX;
    const height = room.down * TILE_PX;
    const whole = new Uint32Array(width * height);
    const holes = holesOf(rooms);
    const number = rooms.rooms.indexOf(room);
    eachTile(rooms, room, (x, y, isMine) => {
        if (!isMine && holes[y * rooms.across + x] !== number) return;
        const tile = painter.tile(
            tileAt(first, x, y),
            tileAt(second, x + secondBy[0], y + secondBy[1]),
            isThirdLeftOut ? 0 : tileAt(third, x + thirdBy[0], y + thirdBy[1]),
        );
        /* real dark inside a room stays empty, as it is around it */
        if (!isMine && tile.every(pixel => (pixel & RGB) === 0)) return;
        const at = ((y - room.top) * width + x - room.left) * TILE_PX;
        for (let line = 0; line < TILE_PX; line++)
            whole.set(tile.subarray(line * TILE_PX, (line + 1) * TILE_PX), at + line * width);
    });
    return { width, height, pixels: new Uint8Array(whole.buffer, 0, whole.length * RGBA) };
}

const DOOR = 0x20;
const STOPS_HIM = 0xf7;

/** Where one can walk, what stands in the way, and the doors. */
function outlineOf(rom: Rom, { field, rooms }: MapOnFile, room: Room) {
    const sheet = sheetOf(rom, field);
    const kinds: Array<'wall' | 'ground' | 'door' | 'none'> = [];
    eachTile(rooms, room, (x, y, isMine) => {
        const kind = sheet.kind(sheet.tile(x, y));
        if (!isMine) kinds.push('none');
        else if (kind[0] !== STOPS_HIM && (kind[0] & DOOR) !== 0) kinds.push('door');
        else kinds.push(isGround(kind) ? 'ground' : 'wall');
    });
    return (['wall', 'ground', 'door'] as const).flatMap(kind => {
        const path = shapeOf({ kinds, across: room.across }, kind);
        return path === '' ? [] : [{ fill: OUTLINE[kind], paths: [path] }];
    });
}

/** Three corners the app may measure a map by. */
export const cornersOf = (left: number, top: number, across: number, down: number): MapLandmark[] =>
    (
        [
            [left, top],
            [left + across, top],
            [left, top + down],
        ] as const
    ).map(([x, y], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld(x * TILE_PX, y * TILE_PX),
        kind: 'calibration',
    }));

export function roomOutputs(rom: Rom, map: MapOnFile, place: Place, reachedWhen?: Condition): AssetOutput[] {
    const { id, room, names } = place;
    const view: [number, number] = [room.across * UNITS_A_TILE, room.down * UNITS_A_TILE];
    const name = fullName(place);
    const levels = names.length > 0 ? { levels: [...names] } : {};
    const location: LocationMeta = {
        name,
        ...levels,
        ...(reachedWhen ? { reachedWhen } : {}),
        map: {
            viewBox: view,
            hysteresisMs: HYSTERESIS_MS,
            layers: [
                {
                    id,
                    name,
                    ...levels,
                    priority: 1,
                    rooms: [],
                    svg: `maps/${id}.svg`,
                    affine: [
                        UNITS_A_PX,
                        0,
                        -room.left * UNITS_A_TILE,
                        0,
                        -UNITS_A_PX,
                        -room.top * UNITS_A_TILE,
                    ],
                    headingOffsetDeg: 0,
                    headingSign: 1,
                    landmarks: [
                        ...pinsOf(rom, map, place),
                        ...cornersOf(room.left, room.top, room.across, room.down),
                    ],
                },
            ],
        },
    };
    return [
        {
            kind: 'floorplan',
            id,
            drawing: { width: view[0], height: view[1], layers: outlineOf(rom, map, room) },
        },
        { kind: 'image', id, purpose: 'map', encoding: ENCODING, ...paintRoom(rom, map, room) },
        { kind: 'location', id, location },
    ];
}
