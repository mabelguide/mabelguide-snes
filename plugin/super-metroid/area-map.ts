import { extent, type AssetOutput, type LocalManifest, type MapLandmark } from '@mabelguide/sdk';
import { ROM } from './addresses.js';
import { BLOCK_PX, SCREEN_BLOCKS, SCREEN_PX, usedScreens } from './blocks.js';
import { beenIn, roomSeen } from './flags.js';
import { foundLists } from './found-lists.js';
import { LISTS_ASSET } from './kinds.js';
import { cellOf, pinsCellOf, pinsOf } from './pins.js';
import { PLACES, toWorld, type Place } from './places.js';
import type { Rom } from './rom.js';
import { Outline, UNITS_A_PX } from './room-outline.js';
import { isShownByStation, roomRows, type ListedRoom } from './room-list.js';
import { readTileSet, RoomTiles, type TileSet } from './room-tiles.js';
import { readLevel, type Level, type Room } from './rooms.js';
import { meshOf, pack, type Packing, type Strip } from './sheet.js';
import { stepPinsIn } from './step-pins.js';

/*
 * An area as the app's Map has it: its rooms where the game's own map has them, drawn from the
 * room's own blocks, each hidden until she has been in it.
 */

const HYSTERESIS_MS = 200;
const ENCODING = { format: 'webp', lossless: true } as const;
const RGBA = 4;
const UNITS_A_SCREEN = SCREEN_PX * UNITS_A_PX;

interface Drawn {
    readonly room: Room;
    readonly level: Level;
    /** its screens that are anything, from the top left */
    readonly used: readonly boolean[];
}

type MapLayer = NonNullable<LocalManifest['locations'][string]['map']>['layers'][number];

/** The area's square of the map, in screens. */
interface Frame {
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
}

const screensOf = ({ room, used }: Drawn) =>
    used.flatMap((is, i) =>
        is ? [{ column: room.x + (i % room.width), row: room.y + Math.floor(i / room.width) }] : [],
    );

function frameOf(rooms: readonly Drawn[]): Frame {
    const screens = rooms.flatMap(screensOf);
    const columns = extent(
        screens.map(s => s.column),
        'an area’s columns',
    );
    const rows = extent(
        screens.map(s => s.row),
        'an area’s rows',
    );
    return {
        left: columns.min,
        top: rows.min,
        across: columns.max - columns.min + 1,
        down: rows.max - rows.min + 1,
    };
}

function stripsOf(drawn: Drawn): Strip[] {
    const strips: Array<{ cell: string; column: number; row: number; length: number }> = [];
    for (const { column, row } of screensOf(drawn)) {
        const last = strips.at(-1);
        if (last && last.row === row && last.column + last.length === column) last.length++;
        else strips.push({ cell: cellOf(drawn.room), column, row, length: 1 });
    }
    return strips;
}

/** Draws an area's rooms, each into the parts of the picture its strips were given. */
function drawAtlas(rom: Rom, rooms: readonly Drawn[], packing: Packing) {
    const width = packing.across * SCREEN_PX;
    const height = packing.down * SCREEN_PX;
    const whole = new Uint32Array(width * height);
    const sets = new Map<number, TileSet>();
    for (const { room, level } of rooms) {
        /* what is in this one's file is a picture of who is in it, not of the room */
        if (room.id === (ROM.ceresLast & 0xffff)) continue;
        const { tileSet } = room.state;
        const set = sets.get(tileSet) ?? readTileSet(rom, tileSet, room.area);
        sets.set(tileSet, set);
        const tiles = new RoomTiles(rom, room, level, set);
        const cell = cellOf(room);
        for (const strip of packing.strips) {
            if (strip.cell !== cell) continue;
            const from = { x: strip.column - room.x, y: strip.row - room.y };
            for (let i = 0; i < strip.length * SCREEN_BLOCKS * SCREEN_BLOCKS; i++) {
                const across = strip.length * SCREEN_BLOCKS;
                const [x, y] = [i % across, Math.floor(i / across)];
                const block = tiles.block(
                    (from.y * SCREEN_BLOCKS + y) * room.width * SCREEN_BLOCKS +
                        from.x * SCREEN_BLOCKS +
                        x,
                );
                const at =
                    (strip.atRow * SCREEN_PX + y * BLOCK_PX) * width +
                    strip.atColumn * SCREEN_PX +
                    x * BLOCK_PX;
                for (let line = 0; line < BLOCK_PX; line++)
                    whole.set(
                        block.subarray(line * BLOCK_PX, (line + 1) * BLOCK_PX),
                        at + line * width,
                    );
            }
        }
    }
    return { width, height, pixels: new Uint8Array(whole.buffer, 0, whole.length * RGBA) };
}

const cornersOf = ({ left, top, across, down }: Frame): MapLandmark[] =>
    [
        [0, 0],
        [across, 0],
        [0, down],
    ].map(([x = 0, y = 0], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld((left + x) * SCREEN_PX, (top + y) * SCREEN_PX),
        kind: 'calibration',
    }));

/** A room's own squares of the map. Two rooms share a few: those say nothing of which she was in. */
function ownScreens(drawn: Drawn, all: readonly Drawn[]) {
    const others = new Set(
        all
            .filter(d => d !== drawn)
            .flatMap(screensOf)
            .map(s => `${s.column},${s.row}`),
    );
    return screensOf(drawn).filter(s => !others.has(`${s.column},${s.row}`));
}

/** An area's rooms, each with its pins and what says she has been in it. */
export function roomsIn(rom: Rom, area: number, everyRoom: readonly Room[]) {
    const rooms = everyRoom
        .filter(room => room.area === area)
        .map((room): Drawn => {
            const level = readLevel(rom, room.state.level);
            return { room, level, used: usedScreens(room, level) };
        });
    const byId = new Map(everyRoom.map(room => [room.id, room]));
    return rooms.map(drawn => {
        const { room, level } = drawn;
        const own = ownScreens(drawn, rooms);
        const seen = roomSeen(room, own);
        const listed: ListedRoom = {
            cell: cellOf(room),
            seen,
            isHidden: !isShownByStation(rom, area, screensOf(drawn)),
            isRecorded: own.length > 0,
        };
        return { ...drawn, seen, listed, ...pinsOf({ rom, room, level, rooms: byId, seen }) };
    });
}

/* the game keeps no map of the station she starts on, and nobody goes back there */
const isListed = ({ id }: Place): boolean => id !== 'ceres';

/** The lists of what there are many of, over every area, and that of the rooms. */
export function listOutput(rom: Rom, everyRoom: readonly Room[]): AssetOutput {
    const areas = PLACES.map((place, area) => ({ place, area, rooms: roomsIn(rom, area, everyRoom) }));
    return {
        kind: 'notes',
        id: LISTS_ASSET,
        json: JSON.stringify({
            ...foundLists(areas.map(({ place, rooms }) => ({ place: place.id, rooms }))),
            rooms: areas
                .filter(({ place }) => isListed(place))
                .flatMap(({ place, area, rooms }) => roomRows(place.id, area, rooms.map(r => r.listed))),
        }),
    };
}

/** Everything the Map has of one area: its picture, the outline and the pins. */
export function areaOutputs(
    rom: Rom,
    place: Place,
    area: number,
    everyRoom: readonly Room[],
): AssetOutput[] {
    const rooms = roomsIn(rom, area, everyRoom);
    const frame = frameOf(rooms);
    const seen = new Map(rooms.map(d => [d.room, d.seen] as const));
    const pins = rooms.flatMap(d => d.pins);
    /* what is shut until its own condition, whatever the level shows of the rooms */
    const secretWhen = Object.fromEntries([
        ...[...seen].map(([room, when]) => [pinsCellOf(room), when] as const),
        ...rooms.flatMap(({ secrets }) => Object.entries(secrets)),
        /* a room the game's own map keeps back: no level but Everything draws so much as its outline */
        ...rooms.filter(d => d.listed.isHidden).map(d => [cellOf(d.room), d.seen] as const),
    ]);
    const outline = new Outline(rom);
    for (const drawn of rooms) {
        const { room } = drawn;
        outline.addRoom(drawn, cellOf(room), [room.x - frame.left, room.y - frame.top]);
    }
    const packing = pack(rooms.flatMap(stripsOf));
    const view: [number, number] = [frame.across * UNITS_A_SCREEN, frame.down * UNITS_A_SCREEN];
    const { id, name } = place;
    const layer: MapLayer = {
        id,
        name,
        levels: [name],
        priority: 1,
        rooms: rooms.map(({ room }) => room.id),
        svg: `maps/${id}.svg`,
        affine: [
            UNITS_A_PX,
            0,
            -frame.left * UNITS_A_SCREEN,
            0,
            -UNITS_A_PX,
            -frame.top * UNITS_A_SCREEN,
        ],
        headingOffsetDeg: 0,
        headingSign: 1,
        exploredWhen: {
            /* the app wants each pin's cell here too: once open, there is nothing more to it */
            ...Object.fromEntries(
                Object.keys(secretWhen).map(cell => [cell, { flag: beenIn(area) }]),
            ),
            ...Object.fromEntries([...seen].map(([room, when]) => [cellOf(room), when])),
        },
        secretWhen,
        landmarks: [
            ...pins,
            ...stepPinsIn(
                place.id,
                rooms.map(d => d.room),
                pins,
            ),
            ...cornersOf(frame),
        ],
    };
    return [
        {
            kind: 'floorplan',
            id,
            drawing: { width: view[0], height: view[1], layers: outline.layers() },
        },
        {
            kind: 'image',
            id,
            purpose: 'atlas',
            encoding: ENCODING,
            ...drawAtlas(rom, rooms, packing),
        },
        { kind: 'mesh', id, data: meshOf(packing), atlas: id },
        {
            kind: 'location',
            id,
            location: {
                name,
                levels: [name],
                reachedWhen: { flag: beenIn(area) },
                map: { viewBox: view, hysteresisMs: HYSTERESIS_MS, layers: [layer] },
            },
        },
    ];
}
