import type { AssetOutput, Condition, LocationMeta, MapLandmark, MapLayer } from '@mabelguide/sdk';
import { shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { OUTLINE } from './colours.js';
import type { Floor, Gazetteer } from './gazetteer.js';
import { TILES_ACROSS, type Ground } from './ground.js';
import { happened } from './marks.js';
import { beenSince } from './been.js';
import { FOE_AREAS } from './foe-areas.js';
import { BEEN_THERE } from './names.js';
import { toWorld } from './places.js';
import { pinsOf } from './room-pins.js';
import { roomThings } from './room-things.js';
import type { Room } from './rooms.js';
import { BLOCK_PX } from './sheet.js';

/*
 * A place as the app's Map has it: a floor for each of its rooms, drawn from the game's own blocks
 * in the player's cartridge, with nothing of the rooms beside it on the sheet.
 */

const HYSTERESIS_MS = 200;
const RGBA = 4;
const ENCODING = { format: 'webp', lossless: true } as const;
const UNITS_A_BLOCK = TILES_ACROSS * UNITS_A_TILE;
const UNITS_A_PX = UNITS_A_BLOCK / BLOCK_PX;
const BLACK = 0xff000000;

/* calls `at` with each block of a room's square, and whether it is the room's */
function eachBlock(
    { at: floorAt }: { at: (x: number, y: number) => Floor | undefined },
    { room }: Floor,
    at: (x: number, y: number, isMine: boolean) => void,
): void {
    for (let y = room.top; y < room.top + room.down; y++)
        for (let x = room.left; x < room.left + room.across; x++)
            at(x, y, floorAt(x * BLOCK_PX, y * BLOCK_PX)?.room === room);
}

export function paintFloor(gazetteer: Gazetteer, floor: Floor) {
    const { world, drawings } = gazetteer;
    const { room } = floor;
    const [width, height] = [room.across * BLOCK_PX, room.down * BLOCK_PX];
    const whole = new Uint32Array(width * height);
    eachBlock({ at: (x, y) => gazetteer.at(x, y) }, floor, (x, y, isMine) => {
        if (!isMine) return;
        const { tiles, colours } = world.sector(x, y);
        /* where nothing is drawn the console shows black */
        const block = drawings.block(tiles, colours, world.block(x, y)).map(c => c || BLACK);
        const at = ((y - room.top) * width + x - room.left) * BLOCK_PX;
        for (let line = 0; line < BLOCK_PX; line++)
            whole.set(block.subarray(line * BLOCK_PX, (line + 1) * BLOCK_PX), at + line * width);
    });
    return { width, height, pixels: new Uint8Array(whole.buffer, 0, whole.length * RGBA) };
}

/** Where one can walk, wade or swim, what stands in the way, and what leads somewhere. */
function outlineOf(gazetteer: Gazetteer, floor: Floor) {
    const { room } = floor;
    const across = room.across * TILES_ACROSS;
    const kinds = new Array<Ground | 'none'>(across * room.down * TILES_ACROSS).fill('none');
    eachBlock({ at: (x, y) => gazetteer.at(x, y) }, floor, (x, y, isMine) => {
        if (!isMine) return;
        const at = ((y - room.top) * across + x - room.left) * TILES_ACROSS;
        for (const [i, kind] of gazetteer.ground.block(x, y).entries())
            kinds[at + Math.floor(i / TILES_ACROSS) * across + (i % TILES_ACROSS)] = kind;
    });
    return (['wall', 'ground', 'water', 'door'] as const).flatMap(kind => {
        const path = shapeOf({ kinds, across }, kind);
        return path === '' ? [] : [{ fill: OUTLINE[kind], paths: [path] }];
    });
}

/** Three corners the app may measure a map by. */
const cornersOf = ({ left, top, across, down }: Room): MapLandmark[] =>
    (
        [
            [left, top],
            [left + across, top],
            [left, top + down],
        ] as const
    ).map(([x, y], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld(x * BLOCK_PX, y * BLOCK_PX),
        kind: 'calibration',
    }));

const sizeOf = ({ across, down }: Room): [number, number] => [
    across * UNITS_A_BLOCK,
    down * UNITS_A_BLOCK,
];

/* never true: no mark of the save says he has been there, so its name waits until he is */
const NOTHING_TELLS: Condition = { all: [happened(1), { not: happened(1) }] };

/** When a floor may be listed before he stands on it: a place may have rooms of several towns. */
function listedWhen(floor: Floor, floors: readonly Floor[]): Pick<MapLayer, 'revealWhen'> {
    if (floors.every(other => other.area === floor.area)) return {};
    const mark = BEEN_THERE.get(floor.area);
    if (mark !== undefined) return { revealWhen: beenSince(mark) };
    return { revealWhen: FOE_AREAS.get(floor.area)?.been ?? NOTHING_TELLS };
}

const layerOf = (gazetteer: Gazetteer, floor: Floor, floors: readonly Floor[]): MapLayer => ({
    id: floor.id,
    name: floor.name,
    priority: 1,
    rooms: [...floor.room.sectors],
    svg: `maps/${floor.id}.svg`,
    viewBox: sizeOf(floor.room),
    affine: [
        UNITS_A_PX,
        0,
        -floor.room.left * UNITS_A_BLOCK,
        0,
        -UNITS_A_PX,
        -floor.room.top * UNITS_A_BLOCK,
    ],
    headingOffsetDeg: 0,
    headingSign: 1,
    things: roomThings(gazetteer, floor),
    landmarks: [...pinsOf(gazetteer, floor), ...cornersOf(floor.room)],
    ...listedWhen(floor, floors),
});

/* tunnels and caves that belong to no one place, and rooms of more than one kind */
const CAVES = 'On the Way';
const MIXED = 'Indoors';

/** What a place is called for all of its rooms: what they share, a town or a kind of house. */
export function placeNameOf(floors: readonly Floor[]): string {
    const parts = new Set(floors.map(({ part }) => part));
    const [part] = parts.size === 1 ? parts : [];
    const area = floors
        .map(floor => floor.area)
        .find(name => floors.every(floor => floor.area.startsWith(name)));
    if (area !== undefined) return part ? `${area}, ${part}` : area;
    return part ?? (floors.every(floor => floor.part === null) ? CAVES : MIXED);
}

/* always true: a mark made or not */
const ALWAYS: Condition = { any: [happened(1), { not: happened(1) }] };

/**
 * A place with the same houses of several towns is called by what they are, "Hospital": no secret,
 * and kept back it would turn every sign with that word in it to a "?". Each room of it waits for
 * its own town.
 */
const isJustAKind = (floors: readonly Floor[]): boolean =>
    floors.some(({ part }) => part === placeNameOf(floors));

/** What says he has been there though this device never saw it: a town's own mark. */
export function reachedOf(floors: readonly Floor[]): Pick<LocationMeta, 'reachedWhen'> {
    if (isJustAKind(floors)) return { reachedWhen: ALWAYS };
    const mark = BEEN_THERE.get(placeNameOf(floors));
    return mark === undefined ? {} : { reachedWhen: beenSince(mark) };
}

export function placeOutputs(gazetteer: Gazetteer, floors: readonly Floor[]): AssetOutput[] {
    const [first] = floors;
    if (!first) return [];
    const location: LocationMeta = {
        name: placeNameOf(floors),
        ...reachedOf(floors),
        map: {
            viewBox: sizeOf(first.room),
            hysteresisMs: HYSTERESIS_MS,
            layers: floors.map(floor => layerOf(gazetteer, floor, floors)),
        },
    };
    return [
        ...floors.flatMap((floor): AssetOutput[] => {
            const [width, height] = sizeOf(floor.room);
            const { id } = floor;
            return [
                {
                    kind: 'floorplan',
                    id,
                    drawing: { width, height, layers: outlineOf(gazetteer, floor) },
                },
                {
                    kind: 'image',
                    id,
                    purpose: 'map',
                    encoding: ENCODING,
                    ...paintFloor(gazetteer, floor),
                },
            ];
        }),
        { kind: 'location', id: first.place, location },
    ];
}
