import type { AssetOutput, LocationMeta, MapLandmark, MapLayer, RoomThing } from '@mabelguide/sdk';
import { shapeOf, UNITS_A_TILE } from '../console/outline.js';
import type { Picture } from '../console/tiles.js';
import { need } from '../console/need.js';
import { OUTLINE } from './colours.js';
import { cutFields, cutPicture, frameOf } from './frame.js';
import { partOf, placeName, WORLD, WORLD_NAME, type Part, type Place } from './gazetteer.js';
import { fieldsOf, outlineOf } from './ground.js';
import type { Maps } from './maps.js';
import { BLOCK_PX, inkOf, paint } from './paint.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { reachedWhen } from './reached.js';
import { toWorld, WORLD_ROOM } from './places.js';
import { thingPins } from './thing-pins.js';
import { LOCKED_WAYS, roomThings } from './usables.js';
import { cameFrom, type Entry } from './way-back.js';
import { waysOf, waysOverTime, type TimedWay, type Way } from './ways.js';
import {
    canLand,
    paintWorld,
    squareMaps,
    SQUARE_PX,
    SQUARES,
    WORLD_TILE_PX,
    WORLD_TILES,
    worldTiles,
} from './world.js';

/* A place as the app's Map has it: a floor for each of its maps, and the world as one of its own. */

const HYSTERESIS_MS = 200;
const ENCODING = { format: 'webp', lossless: true } as const;
/* what the story hasn't changed yet: a map is drawn as it is when the story first gets there */
const UNTOUCHED = (): number => 0;

export const layerId = (map: number): string => `map-${map}`;

type Outline = { fill: string; paths: string[] }[];

interface Drawn {
    readonly id: string;
    readonly name: string;
    readonly room: number;
    /** the drawing's units to a dot of the game */
    readonly scale: number;
    /** the dot of the game the picture's upper left is */
    readonly left: number;
    readonly top: number;
    readonly picture: Picture;
    readonly outline: Outline;
    readonly pins: MapLandmark[];
    readonly things: RoomThing[];
}

/** Three corners the app may measure a map by. */
const cornersOf = ({ left, top, picture }: Drawn): MapLandmark[] =>
    (
        [
            [left, top],
            [left + picture.width, top],
            [left, top + picture.height],
        ] as const
    ).map(([x, y], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld(x, y),
        kind: 'calibration',
    }));

const sizeOf = ({ picture, scale }: Drawn): [number, number] => [
    picture.width * scale,
    picture.height * scale,
];

const layerOf = (drawn: Drawn): MapLayer => ({
    id: drawn.id,
    name: drawn.name,
    priority: 1,
    rooms: [drawn.room],
    svg: `maps/${drawn.id}.svg`,
    viewBox: sizeOf(drawn),
    affine: [drawn.scale, 0, -drawn.left * drawn.scale, 0, -drawn.scale, -drawn.top * drawn.scale],
    headingOffsetDeg: 0,
    headingSign: 1,
    landmarks: [...drawn.pins, ...cornersOf(drawn)],
    ...(drawn.things.length > 0 ? { things: drawn.things } : {}),
});

function outputsOf(id: string, name: string, floors: readonly Drawn[]): AssetOutput[] {
    const first = need(floors[0], `${id} has no floors`);
    const reached = reachedWhen(id);
    const location: LocationMeta = {
        name,
        ...(reached ? { reachedWhen: reached } : {}),
        map: {
            viewBox: sizeOf(first),
            hysteresisMs: HYSTERESIS_MS,
            layers: floors.map(layerOf),
        },
    };
    return [
        ...floors.flatMap((drawn): AssetOutput[] => {
            const [width, height] = sizeOf(drawn);
            return [
                {
                    kind: 'floorplan',
                    id: drawn.id,
                    drawing: { width, height, layers: drawn.outline },
                },
                {
                    kind: 'image',
                    id: drawn.id,
                    purpose: 'map',
                    encoding: ENCODING,
                    ...drawn.picture,
                },
            ];
        }),
        { kind: 'location', id, location },
    ];
}

/** The one other place a way leads to, whatever else it may do on the way there. */
function placeBeyond(here: Part, { to }: Pick<Way, 'to'>): string | null {
    const places = new Set(to.flatMap(map => partOf(map)?.place ?? []));
    places.delete(here.place);
    const [place] = places;
    return places.size === 1 && place !== undefined ? place : null;
}

/** Where a way leads, in words: within a place only the part, and nothing where the story decides. */
export function wayName(here: Part, { to }: Pick<Way, 'to'>): string {
    if (to.length === 0) return 'Back the way you came';
    const away = placeBeyond(here, { to });
    if (away !== null) return `To ${placeName(away)}`;
    /* where a fight or a scene comes first, on a map of its own, it is named by what comes after */
    const parts = to.flatMap(map => partOf(map) ?? []);
    const [first] = parts;
    if (!first || parts.some(part => part.place !== here.place)) return 'A way on';
    if (first.map === here.map) return 'To another part of this floor';
    return `To: ${first.name}`;
}

/** The floor a way comes out on, in the place it opens: none where the story decides, or on the same floor. */
export function floorBeyond(
    here: Part,
    { to }: Pick<Way, 'to'>,
    place: string | null,
): string | null {
    const parts = to.flatMap(map => partOf(map) ?? []);
    const [arrival] = parts.filter(part => part.place === (place ?? here.place));
    const isSure = place !== null || parts.every(part => part.place === here.place);
    return arrival && isSure && arrival.map !== here.map ? layerId(arrival.map) : null;
}

/** What a way out that is locked says. */
function lockOf({ map }: Part, { to }: Pick<Way, 'to'>): Partial<MapLandmark> {
    const lock = LOCKED_WAYS.find(one => one.map === map && to.includes(one.to));
    return lock ? { context: lock.context, contextRevealWhen: lock.told } : {};
}

function wayPins(here: Part, ways: readonly TimedWay[]): MapLandmark[] {
    /* the app takes one pin of a floor as the way to a place; the others lead there all the same */
    const opened = new Set<string>([here.place]);
    return ways.map((way, i): MapLandmark => {
        const place = placeBeyond(here, way);
        const isFirst = place !== null && !opened.has(place);
        if (place !== null) opened.add(place);
        /* a floor is one of the place the mark opens, or of this one: a mark that opens none names none */
        const floor = place === null || isFirst ? floorBeyond(here, way, place) : null;
        return {
            id: `way-${here.map}-${i + 1}`,
            label: wayName(here, way),
            world: toWorld(way.x * BLOCK_PX, way.y * BLOCK_PX),
            kind: 'exit',
            category: PIN_CATEGORIES.ways,
            ...lockOf(here, way),
            ...(place === null ? {} : { area: place }),
            ...(isFirst ? { opensPlace: place } : {}),
            ...(floor === null ? {} : { opensFloor: floor }),
            ...(way.when === null ? {} : { hiddenWhen: { not: way.when } }),
        };
    });
}

export interface Read {
    readonly maps: Maps;
    /** the layer one walks on, by map */
    readonly walked: ReadonlyMap<number, 0 | 1>;
    readonly entries: readonly Entry[];
}

function drawPart({ maps, walked, entries }: Read, part: Part): Drawn {
    const { map, name } = part;
    const which = walked.get(map) ?? 0;
    const ground = need(maps.layers(map, UNTOUCHED)[which], `map ${map} has nothing to walk on`);
    const ways = waysOf(maps, map, which, UNTOUCHED);
    const onTheWay = new Set(ways.flatMap(way => way.fields));
    const { across } = ground;
    const fields = fieldsOf(maps, map, which, ground);
    const frame = frameOf(fields, across);
    const shown = cutFields(
        fields.map((field, i) => ({ ...field, isDoor: onTheWay.has(i) })),
        across,
        frame,
    );
    const whole = paint(inkOf(maps, map), maps.standing(map, UNTOUCHED), ground);
    return {
        id: layerId(map),
        name,
        room: map,
        scale: UNITS_A_TILE / BLOCK_PX,
        left: frame.left * BLOCK_PX,
        top: frame.top * BLOCK_PX,
        picture: cutPicture(whole, frame, BLOCK_PX),
        outline: outlineOf(shown, frame.across),
        pins: [
            ...wayPins(
                part,
                waysOverTime(maps, map, which).map(way => ({
                    ...way,
                    to:
                        way.to.length > 0
                            ? way.to
                            : cameFrom(entries, map, { way, fields, across }),
                })),
            ),
            ...thingPins(maps, part),
        ],
        things: roomThings(maps, part, which),
    };
}

export const placeOutputs = (read: Read, { id, name, parts }: Place): AssetOutput[] =>
    outputsOf(
        id,
        name,
        parts.map(part => drawPart(read, part)),
    );

/** A sign for each place over the middle of the squares one comes down on it in. */
function landingPins(squares: readonly number[]): MapLandmark[] {
    const byPlace = new Map<string, number[]>();
    for (const [i, map] of squares.entries()) {
        const place = partOf(map)?.place;
        if (place !== undefined) byPlace.set(place, [...(byPlace.get(place) ?? []), i]);
    }
    return [...byPlace].map(([place, all]) => {
        const middle = (of: (i: number) => number): number =>
            all.reduce((sum, i) => sum + of(i), 0) / all.length;
        const [x, y] = [middle(i => i % SQUARES), middle(i => Math.floor(i / SQUARES))];
        const far = (i: number): number =>
            Math.hypot((i % SQUARES) - x, Math.floor(i / SQUARES) - y);
        /* the square nearest the middle, so that a sign is never over another place's */
        const at = all.reduce((best, i) => (far(i) < far(best) ? i : best));
        return {
            id: `land-${place}`,
            label: placeName(place) ?? place,
            world: toWorld(
                ((at % SQUARES) + 0.5) * SQUARE_PX,
                (Math.floor(at / SQUARES) + 0.5) * SQUARE_PX,
            ),
            kind: 'exit',
            category: PIN_CATEGORIES.places,
            area: place,
            opensPlace: place,
        };
    });
}

/** The tile there is most of: the open sea. */
function commonest(tiles: Uint8Array): number {
    const counts = new Array<number>(256).fill(0);
    for (const tile of tiles) counts[tile] = (counts[tile] ?? 0) + 1;
    /* spread-ok: one for each of 256 tiles */
    return counts.indexOf(Math.max(...counts));
}

export function worldOutputs({ rom }: Maps): AssetOutput[] {
    const tiles = worldTiles(rom);
    const sea = commonest(tiles);
    const land = canLand(rom, tiles);
    const kinds = Array.from(tiles, (tile, i) => {
        if (tile === sea) return 'water';
        return land[i] ? 'ground' : 'wall';
    });
    const outline = (['water', 'wall', 'ground'] as const).map(kind => ({
        fill: OUTLINE[kind],
        paths: [shapeOf({ kinds, across: WORLD_TILES }, kind)],
    }));
    return outputsOf(WORLD, WORLD_NAME, [
        {
            id: WORLD,
            name: 'In flight',
            room: WORLD_ROOM,
            scale: UNITS_A_TILE / WORLD_TILE_PX,
            left: 0,
            top: 0,
            picture: paintWorld(rom, tiles),
            outline,
            pins: landingPins(squareMaps(rom)),
            things: [],
        },
    ]);
}
