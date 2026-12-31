import {
    append,
    extent,
    type AssetOutput,
    type FloorplanLayer,
    type LocalManifest,
    type MapLandmark,
} from '@mabelguide/sdk';
import { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { blankPicture, TILE_PX, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { OUTLINE } from './colours.js';
import { rectangle, shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { kindIn, type Kind, type KindRange } from './kinds.js';
import { toWorld } from './overworld-size.js';
import {
    columnOf,
    cornerOf,
    floorName,
    floorsOf,
    rowOf,
    type Floor,
    type FloorRoom,
    type Sheet,
} from './palace-floors.js';
import { cellOf, joinDoors, placedAt, roomPins, stairPins, type PlacedPin } from './palace-pins.js';
import { behaviourOf, drawRoom, loadRoom, TILES_ACROSS } from './palace-rooms.js';
import { ROOM_PX, type Palace } from './palaces.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { holdsInDungeon, isIn, quarterSeen, roomSeen } from './room-flags.js';
import { stepPinsInRoom } from './step-pins.js';
import { entrancesOf, type WorldDoor } from './world-doors.js';

/*
 * A dungeon as the app's Map has it: a floor for each of the game's, its rooms where the pause map
 * puts them, each quarter of a room hidden until he has been in it.
 */

const HYSTERESIS_MS = 200;
const QUARTERS = [0, 1, 2, 3] as const;
const HALF = TILES_ACROSS / 2;
const UNITS_A_ROOM = TILES_ACROSS * UNITS_A_TILE;
const SCALE = UNITS_A_TILE / TILE_PX;
const ENCODING = { format: 'webp', lossless: true } as const;

/* how a tile under a roof behaves, by what it is to the player */
const KINDS: readonly KindRange[] = [
    ['solid', 0x01, 0x04],
    ['water', 0x08, 0x08],
    ['shallow', 0x09, 0x0a],
    ['hazard', 0x0d, 0x0d],
    ['solid', 0x10, 0x1b],
    ['ledge', 0x1c, 0x1c],
    ['stairs', 0x1d, 0x1f],
    ['hole', 0x20, 0x20],
    ['solid', 0x26, 0x27],
    ['ledge', 0x28, 0x2f],
    ['stairs', 0x30, 0x3f],
    ['solid', 0x43, 0x43],
    ['hazard', 0x44, 0x44],
    ['stairs', 0x5e, 0x5f],
    ['lift', 0x70, 0x7f],
    ['door', 0x80, 0xaf],
    ['solid', 0xc0, 0xcf],
    ['door', 0xf0, 0xff],
];

/** Where the drawing starts on the floors' square and how big it is, in rooms: the same for every
 * floor, so a staircase is in one place on both. */
interface Frame {
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
}

interface Built {
    readonly picture: Picture;
    readonly outline: FloorplanLayer[];
    readonly pins: PlacedPin[];
}

type MapLayer = NonNullable<LocalManifest['locations'][string]['map']>['layers'][number];

const cellIn = (sheet: Sheet, room: number) => ({
    column: columnOf(room) + sheet.left,
    row: rowOf(room) + sheet.top,
});

function frameOf(floors: readonly Floor[]): Frame {
    const cells = floors.flatMap(f => f.sheets.flatMap(s => s.rooms.map(r => cellIn(s, r.room))));
    const columns = extent(
        cells.map(c => c.column),
        'a dungeon’s columns',
    );
    const rows = extent(
        cells.map(c => c.row),
        'a dungeon’s rows',
    );
    return {
        left: columns.min,
        top: rows.min,
        across: columns.max - columns.min + 1,
        down: rows.max - rows.min + 1,
    };
}

/* a quarter's own tiles, out of the room's */
function quarterTiles(behaviour: Uint8Array, quarter: number): Kind[] {
    const [left, top] = [(quarter & 1) * HALF, (quarter >> 1) * HALF];
    return Array.from({ length: HALF * HALF }, (_, i) =>
        kindIn(
            KINDS,
            behaviour[(top + Math.floor(i / HALF)) * TILES_ACROSS + left + (i % HALF)] ?? 0,
        ),
    );
}

/** The outline as it is put together: each kind's shapes, with the quarter each is of. */
class Outline {
    private readonly shapes = new Map<Kind, { paths: string[]; cells: string[] }>();

    add(kind: Kind, cell: string, path: string): void {
        const shape = this.shapes.get(kind) ?? { paths: [], cells: [] };
        shape.paths.push(path);
        shape.cells.push(cell);
        this.shapes.set(kind, shape);
    }

    addRoom(behaviour: Uint8Array, room: FloorRoom, at: { left: number; top: number }): void {
        for (const quarter of QUARTERS) {
            if (!room.quarters[quarter]) continue;
            const cell = cellOf(room.room, quarter);
            const left = at.left + (quarter & 1) * HALF;
            const top = at.top + (quarter >> 1) * HALF;
            const kinds = quarterTiles(behaviour, quarter);
            /* the whole quarter first, which is also what uncovers its part of the picture */
            this.add('solid', cell, rectangle(left, top, HALF, HALF));
            for (const kind of new Set(kinds))
                if (kind !== 'solid')
                    this.add(kind, cell, shapeOf({ kinds, across: HALF, left, top }, kind));
        }
    }

    layers(): FloorplanLayer[] {
        const order = Object.keys(OUTLINE);
        return [...this.shapes]
            .sort(([a], [b]) =>
                a === 'solid' ? -1 : b === 'solid' ? 1 : order.indexOf(a) - order.indexOf(b),
            )
            .map(([kind, shape]) => ({ fill: OUTLINE[kind], ...shape }));
    }
}

/** What a dungeon is built from: the cartridge, the dungeon, and what its rooms are to each other. */
interface Site {
    readonly rom: Uint8Array;
    readonly palace: Palace;
    readonly entrance: number;
    readonly floors: readonly Floor[];
    readonly frame: Frame;
}

function buildSheets(site: Site, sheets: readonly Sheet[], frame: Frame): Built {
    const picture = blankPicture(frame.across * ROOM_PX, frame.down * ROOM_PX);
    const outline = new Outline();
    const pins: PlacedPin[] = [];
    const floorOf = (room: number) =>
        site.floors.find(f => f.sheets.some(s => s.rooms.some(r => r.room === room)))?.number;
    for (const sheet of sheets)
        for (const room of sheet.rooms) {
            const { column, row } = cellIn(sheet, room.room);
            const [left, top] = [column - frame.left, row - frame.top];
            const machine = loadRoom(site.rom, room.room, site.entrance);
            /* read before the room's behaviour, whose making marks the chests */
            const things = roomPins(machine, site.palace, room);
            const here = { place: site.palace.id, room: room.room };
            const found = [
                ...things,
                ...stepPinsInRoom(machine, here, things),
                ...stairPins(machine, room.room, floorOf),
            ];
            /* every sheet's pins are placed as the first one's are */
            const by = shiftOf(sheets, sheet);
            append(
                pins,
                found.map(p => ({ ...p, x: p.x + by.x, y: p.y + by.y })),
            );
            drawRoom(machine, room.quarters, {
                picture,
                left: left * ROOM_PX,
                top: top * ROOM_PX,
            });
            outline.addRoom(behaviourOf(machine), room, {
                left: left * TILES_ACROSS,
                top: top * TILES_ACROSS,
            });
        }
    return { picture, outline: outline.layers(), pins: joinDoors(pins) };
}

/* how far a sheet's rooms lie from where the floor's first sheet would have them */
function shiftOf(sheets: readonly Sheet[], sheet: Sheet): { x: number; y: number } {
    const [first = sheet] = sheets;
    return { x: (sheet.left - first.left) * ROOM_PX, y: (sheet.top - first.top) * ROOM_PX };
}

const cornersOf = (sheet: Sheet, frame: Frame): MapLandmark[] =>
    [
        [0, 0],
        [frame.across, 0],
        [0, frame.down],
    ].map(([across = 0, down = 0], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld(
            (frame.left - sheet.left + across) * ROOM_PX,
            (frame.top - sheet.top + down) * ROOM_PX,
        ),
        kind: 'calibration',
    }));

/** One of a floor's sheets as a floor of the Map: the whole floor is drawn on each, and the one shown
 * is the one whose rooms he is in, since each has him somewhere else. */
function layerOf(
    { palace, frame }: Site,
    floor: Floor,
    n: number,
    { pins }: Pick<Built, 'pins'>,
): MapLayer {
    const sheet = need(floor.sheets[n], 'a floor has the sheet asked for');
    const back = shiftOf(floor.sheets, sheet);
    const rooms = floor.sheets.flatMap(s => s.rooms);
    const elsewhere = floor.sheets.filter(s => s !== sheet && s !== floor.sheets[0]);
    const others = elsewhere.flatMap(s => s.rooms.map(r => r.room));
    const seen = {
        any: [...rooms.map(r => roomSeen(r.room)), holdsInDungeon('map', palace.number)],
    };
    const own = sheet.rooms.map(r => r.room);
    const name = floorName(floor.number);
    return {
        id: layerId(palace, floor, n),
        name,
        levels: [palace.name, name],
        priority: n + 1,
        rooms: own,
        svg: `maps/${layerId(palace, floor, 0)}.svg`,
        affine: [
            SCALE,
            0,
            (sheet.left - frame.left) * UNITS_A_ROOM,
            0,
            -SCALE,
            (sheet.top - frame.top) * UNITS_A_ROOM,
        ],
        headingOffsetDeg: 0,
        headingSign: 1,
        /* the floor is offered once: the sheet he is on, or else the first */
        revealWhen:
            n > 0 ? isIn(own) : others.length > 0 ? { all: [seen, { not: isIn(others) }] } : seen,
        exploredWhen: Object.fromEntries(
            rooms.flatMap(({ room, quarters }) =>
                QUARTERS.filter(q => quarters[q]).map(q => [cellOf(room, q), quarterSeen(room, q)]),
            ),
        ),
        landmarks: [
            ...pins.map(p => placedAt(p, { x: -back.x, y: -back.y })),
            ...cornersOf(sheet, frame),
        ],
    };
}

const layerId = (palace: Palace, floor: Floor, sheet: number): string =>
    `${palace.id}-${floorName(floor.number).toLowerCase()}${sheet === 0 ? '' : `-${sheet + 1}`}`;

/* a way out to the world outside for each way in from it */
function waysOut(palace: Palace, doors: ReadonlyArray<WorldDoor & { opens: string }>): PlacedPin[] {
    return doors
        .filter(d => d.into.palace === palace.number && !d.isHole)
        .map(({ entrance, into, opens }) => {
            const { left, top } = cornerOf(into.room);
            const quarter =
                (into.y - top < ROOM_PX / 2 ? 0 : 2) + (into.x - left < ROOM_PX / 2 ? 0 : 1);
            return {
                room: into.room,
                x: into.x,
                y: into.y,
                pin: {
                    id: `out${entrance}`,
                    label: 'Way out',
                    kind: 'exit',
                    category: PIN_CATEGORIES.ways,
                    cell: cellOf(into.room, quarter),
                    opensPlace: opens,
                },
            };
        });
}

/** Rooms he can drop into that the pause map draws as another of the dungeon's. */
function sideRooms(machine: Machine, floors: readonly Floor[]): number[] {
    const STAND_INS = 3;
    const word = (at: number) => machine.read(at) | (machine.read(at + 1) << 8);
    const drawn = new Set(floors.flatMap(f => f.sheets.flatMap(s => s.rooms.map(r => r.room))));
    return Array.from({ length: STAND_INS }, (_, i) => ({
        room: word(ROM.mapStandIns + i * 2),
        as: word(ROM.mapStandIns + (STAND_INS + i) * 2),
    }))
        .filter(({ as }) => drawn.has(as))
        .map(({ room }) => room);
}

const SIDE_ROOM = 'Side room';

function sideOutputs(site: Site, room: number): { layer: MapLayer; outputs: AssetOutput[] } {
    const sheet: Sheet = { left: 0, top: 0, rooms: [{ room, quarters: QUARTERS.map(() => true) }] };
    const frame = { left: columnOf(room), top: rowOf(room), across: 1, down: 1 };
    const built = buildSheets(site, [sheet], frame);
    const id = `${site.palace.id}-side`;
    const view: [number, number] = [UNITS_A_ROOM, UNITS_A_ROOM];
    return {
        layer: {
            id,
            name: SIDE_ROOM,
            levels: [site.palace.name, SIDE_ROOM],
            /* after every floor: it is never the one to open at */
            priority: 100,
            rooms: [room],
            svg: `maps/${id}.svg`,
            affine: [SCALE, 0, -frame.left * UNITS_A_ROOM, 0, -SCALE, -frame.top * UNITS_A_ROOM],
            headingOffsetDeg: 0,
            headingSign: 1,
            viewBox: view,
            revealWhen: roomSeen(room),
            landmarks: [...built.pins.map(p => placedAt(p)), ...cornersOf(sheet, frame)],
        },
        outputs: outputsOf(id, view, built),
    };
}

const outputsOf = (
    id: string,
    [width, height]: readonly [number, number],
    { picture, outline }: Built,
): AssetOutput[] => [
    { kind: 'floorplan', id, drawing: { width, height, layers: outline } },
    { kind: 'image', id, purpose: 'map', encoding: ENCODING, ...picture },
];

/** Everything the Map has of a dungeon: its floors, their pictures and their pins. `doors` are the ways
 * into it from both worlds, each with the place it is in. */
export function palaceOutputs(
    rom: Uint8Array,
    palace: Palace,
    doors: ReadonlyArray<WorldDoor & { opens: string }>,
): AssetOutput[] {
    const machine = new Machine(rom);
    const floors = floorsOf(machine, palace.number);
    const entrance = entrancesOf(machine).findIndex(e => e.palace === palace.number);
    const site: Site = { rom, palace, entrance, floors, frame: frameOf(floors) };
    const { frame } = site;
    const view: [number, number] = [frame.across * UNITS_A_ROOM, frame.down * UNITS_A_ROOM];
    const out = waysOut(palace, doors);
    const outputs: AssetOutput[] = [];
    const layers = floors.flatMap(floor => {
        const built = buildSheets(site, floor.sheets, frame);
        const ways = out.flatMap(way => {
            const sheet = floor.sheets.find(s => s.rooms.some(r => r.room === way.room));
            if (!sheet) return [];
            const by = shiftOf(floor.sheets, sheet);
            return [{ ...way, x: way.x + by.x, y: way.y + by.y }];
        });
        const pins = [...built.pins, ...ways];
        const id = layerId(palace, floor, 0);
        append(outputs, outputsOf(id, view, built));
        /* the same picture for each of the floor's sheets: the app looks for one by the floor's id */
        for (let n = 1; n < floor.sheets.length; n++)
            outputs.push({
                kind: 'image',
                id: layerId(palace, floor, n),
                purpose: 'map',
                encoding: ENCODING,
                ...built.picture,
            });
        return floor.sheets.map((_, n) => layerOf(site, floor, n, { pins }));
    });
    const sides = sideRooms(machine, floors).map(room => sideOutputs(site, room));
    const rooms = floors.flatMap(f => f.sheets.flatMap(s => s.rooms));
    return [
        ...outputs,
        ...sides.flatMap(s => s.outputs),
        {
            kind: 'location',
            id: palace.id,
            location: {
                name: palace.name,
                levels: [palace.name],
                reachedWhen: { any: rooms.map(r => roomSeen(r.room)) },
                map: {
                    viewBox: view,
                    hysteresisMs: HYSTERESIS_MS,
                    layers: [...layers, ...sides.map(s => s.layer)],
                },
            },
        },
    ];
}
