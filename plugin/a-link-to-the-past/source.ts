import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { RAM, SAVE } from './addresses.js';
import {
    AREAS_SET,
    DARK_WORLD_SEEN,
    DUNGEON_ITEMS_SET,
    HERE_SET,
    IN_A_DUNGEON,
    MET_SET,
    ROOMS_SET,
    STORY_SET,
} from './flags.js';
import { storyBytes } from './story.js';
import { ENEMIES_AT, ENEMIES_BYTES, enemiesNear, seenNow, type Around } from './enemies.js';
import { MET_BYTES } from './enemy-reference.js';
import { findPalace, type Palace } from './palaces.js';
import { GAME_ID, US_BUILD } from './game-id.js';
import { FOUND_PIECES, piecesFound } from './heart-pieces.js';
import { BAG_COUNTERS, IN_DUNGEON, readItems } from './items.js';
import { DARK, FIRST_FAR_AREA, toWorld, WATERFALL } from './overworld-size.js';
import { DARK_WORLD, LIGHT_WORLD, MENUS } from './places.js';

/*
 * The running game, read from the console's work RAM. Five reads a sample: what is on the screen, the
 * room he is in, where he left the open, who is near him, and the save as it is in play. Any failing gives no sample.
 */

const WORK_RAM = 0x7e0000n;
/* from the module to which level he is on */
const SCREEN_AT = RAM.module;
const SCREEN_BYTES = RAM.level + 1 - SCREEN_AT;
const ROOM_AT = RAM.doorsOpened;
const ROOM_BYTES = RAM.roomLoaded + 2 - ROOM_AT;
const OUTSIDE_AT = RAM.outsideY;
const OUTSIDE_BYTES = RAM.outsideArea + 2 - OUTSIDE_AT;

/** every room the save has a word for */
const ROOMS = 0x128;
const DUNGEON_ITEMS_BYTES = 6;
/* said rather than left out: "not in that room", or "not out in that area", has to be so, not unknown */
const NOWHERE = 0xff;
const HEALTH_A_HEART = 8;
/* the count of keys where the game keeps none: outside a dungeon */
const NO_KEYS = 0xff;
/* the four bits of a room's word for the parts of it he has been in */
const EVERY_QUARTER = 0x0f;
/** crystals are seven of the byte's bits */
const CRYSTALS = 0x7f;
/* the story's step from which the player has been in the dark world: the wizard beaten */
const WIZARD_BEATEN = 3;
/* where the player stands in their picture, from its top left corner */
const FEET = { x: 8, y: 16 } as const;
/* up, down, left, right */
const HEADINGS: ReadonlyMap<number, number> = new Map([
    [0, 0],
    [2, 180],
    [4, 270],
    [6, 90],
]);

/* he walks about: in a room, in the open, in a far corner, or there with a message or the menu over it */
const AMONG_THEM: ReadonlySet<number> = new Set([0x07, 0x09, 0x0b, 0x0e]);

type Phase = GameState['phase'];

/* The game's main module, by what the player is doing. One not here is the title, its menus, or
 * something between two places: nothing of the save is said then. */
const PLAYING: ReadonlyMap<number, Phase> = new Map([
    [0x07, 'in_stage'],
    [0x09, 'in_stage'],
    [0x0b, 'in_stage'],
    /* a message, or one of the game's own menus */
    [0x0e, 'paused'],
    [0x0f, 'in_stage'],
    [0x10, 'in_stage'],
    [0x11, 'in_stage'],
    [0x12, 'cutscene'],
    [0x13, 'cutscene'],
    [0x15, 'cutscene'],
    [0x16, 'cutscene'],
    [0x18, 'cutscene'],
]);
/* the title, its file menus and its demo, and saving and quitting to it */
const TITLES: ReadonlySet<number> = new Set([0x00, 0x01, 0x02, 0x03, 0x04, 0x14, 0x17]);
const ENDINGS: ReadonlySet<number> = new Set([0x19, 0x1a]);

interface Raw {
    /** a byte or a word of work RAM's first part, by its offset */
    readonly byte: (offset: number) => number;
    readonly word: (offset: number) => number;
    /** a word of the room's own part, and of where he left the open */
    readonly ofRoom: (offset: number) => number;
    readonly outside: (offset: number) => number;
    /** a byte of the save */
    readonly saved: (offset: number) => number;
    /** everybody near him (enemies.ts) */
    readonly beings: Bytes;
    /** the save's bytes from an offset on */
    readonly savedPart: (offset: number, length: number) => number[];
}
const savedWord = ({ saved }: Raw, offset: number): number =>
    saved(offset) | (saved(offset + 1) << 8);

const outOfPlay = (phase: Phase, asOf: number): GameState => ({
    phase,
    provenance: { source: 'ram', asOf },
    locationId: MENUS,
    position: null,
    objectives: {},
    flags: {},
});

const inWorld = (area: number) => (area >= DARK ? DARK_WORLD : LIGHT_WORLD);

type Place = Pick<GameState, 'locationId' | 'position'>;

/* In a dungeon: rooms lie as the game numbers them, and the map's floors say where each is drawn. */
function placeInDungeon(raw: Raw, id: string): Place {
    const headingDeg = HEADINGS.get(raw.byte(RAM.facing));
    if (headingDeg === undefined) return { locationId: id, position: null };
    const [x, y, z] = toWorld(raw.word(RAM.x) + FEET.x, raw.word(RAM.y) + FEET.y);
    return { locationId: id, position: { x, y, z, roomId: raw.word(RAM.room), headingDeg } };
}

/* In a house or a cave: he is shown at the door he went in by. A game loaded indoors has no door. */
function placeAtDoor(raw: Raw): Place {
    const area = raw.outside(RAM.outsideArea);
    const [left, top] = [raw.outside(RAM.outsideX), raw.outside(RAM.outsideY)];
    if ((left === 0 && top === 0) || area >= FIRST_FAR_AREA) {
        const { id } = raw.saved(SAVE.dark) === 0 ? LIGHT_WORLD : DARK_WORLD;
        return { locationId: id, position: null };
    }
    const { id, world } = inWorld(area);
    const [x, y, z] = toWorld(left + FEET.x, top + FEET.y);
    /* facing the door he went in by */
    return { locationId: id, position: { x, y, z, roomId: world, headingDeg: 0 } };
}

const palaceOf = (raw: Raw): Palace | undefined =>
    raw.byte(RAM.indoors) === 0 ? undefined : findPalace(raw.ofRoom(RAM.palace) & 0xff);

/* What he has of the dungeon he is in; the maps and keys of the others are no use here. */
function dungeonThingsOf(raw: Raw): string[] {
    const palace = palaceOf(raw);
    if (!palace) return [];
    const bit = 0x8000 >> (palace.number / 2);
    const has = (offset: number) => (savedWord(raw, offset) & bit) !== 0;
    const keys = raw.saved(SAVE.keys);
    const { map, compass, bigKey, smallKeys } = IN_DUNGEON;
    return [
        ...(has(SAVE.maps) ? [map[0]] : []),
        ...(has(SAVE.compasses) ? [compass[0]] : []),
        ...(has(SAVE.bigKeys) ? [bigKey[0]] : []),
        ...(keys !== NO_KEYS && keys > 0 ? [smallKeys[0]] : []),
    ];
}

function placeOf(raw: Raw): Place {
    if (raw.byte(RAM.indoors) !== 0) {
        const palace = palaceOf(raw);
        return palace ? placeInDungeon(raw, palace.id) : placeAtDoor(raw);
    }
    const area = raw.byte(RAM.area);
    const headingDeg = HEADINGS.get(raw.byte(RAM.facing));
    if (area >= FIRST_FAR_AREA || headingDeg === undefined) {
        const { id } = raw.saved(SAVE.dark) === 0 ? LIGHT_WORLD : DARK_WORLD;
        return { locationId: id, position: null };
    }
    const { id, world } = inWorld(area);
    const [x, y, z] = toWorld(raw.word(RAM.x) + FEET.x, raw.word(RAM.y) + FEET.y);
    return { locationId: id, position: { x, y, z, roomId: world, headingDeg } };
}

/* The save hears of what he did in a room when he leaves it; until then the room itself says. */
function roomsOf(raw: Raw): number[] {
    const rooms = raw.savedPart(SAVE.rooms, ROOMS * 2);
    const room = raw.word(RAM.room);
    const isSettled = raw.byte(RAM.indoors) !== 0 && raw.ofRoom(RAM.roomLoaded) === room;
    if (!isSettled || room >= ROOMS) return rooms;
    const now =
        ((raw.ofRoom(RAM.roomFinds) >> 4) & 0x0ff0) |
        (raw.ofRoom(RAM.doorsOpened) & 0xf000) |
        (raw.ofRoom(RAM.quartersSeen) & 0x000f);
    rooms[room * 2] = (rooms[room * 2] ?? 0) | (now & 0xff);
    rooms[room * 2 + 1] = (rooms[room * 2 + 1] ?? 0) | (now >> 8);
    return rooms;
}

function countsOf(raw: Raw): Record<string, number> {
    const { saved } = raw;
    const crystals = saved(SAVE.crystals) & CRYSTALS;
    let found = 0;
    for (let left = crystals; left !== 0; left &= left - 1) found++;
    const keys = saved(SAVE.keys);
    return {
        hearts: saved(SAVE.health) / HEALTH_A_HEART,
        heartsMax: saved(SAVE.healthMax) / HEALTH_A_HEART,
        magic: saved(SAVE.magic),
        rupees: savedWord(raw, SAVE.rupees),
        bombs: saved(SAVE.items + 3),
        arrows: saved(SAVE.arrows),
        heartPieces: saved(SAVE.heartPieces),
        [BAG_COUNTERS.bombs]: saved(SAVE.bombBag),
        [BAG_COUNTERS.arrows]: saved(SAVE.quiver),
        ...(keys === NO_KEYS ? {} : { keys }),
        /* a nought would tell of them */
        ...(found > 0 ? { crystals: found } : {}),
    };
}
/* out on the maps the game keeps the room he left, which he isn't in */
function hereOf(raw: Raw): number[] {
    const room = [raw.byte(RAM.room), raw.byte(RAM.room + 1)];
    if (raw.byte(RAM.indoors) !== 0) return [...room, NOWHERE];
    const area = raw.byte(RAM.area);
    return [...(area >= FIRST_FAR_AREA ? room : [NOWHERE, NOWHERE]), area];
}
const isDarkWorldSeen = ({ saved }: Raw): boolean =>
    saved(SAVE.dark) !== 0 ||
    saved(SAVE.progress) >= WIZARD_BEATEN ||
    (saved(SAVE.crystals) & CRYSTALS) !== 0;

function aroundIn(raw: Raw, rooms: readonly number[], roomId: number): Around {
    const room = raw.word(RAM.room);
    return {
        roomId,
        level: raw.byte(RAM.level),
        isDark: (raw.byte(RAM.area) & DARK) !== 0,
        screen: { x: raw.word(RAM.screenX), y: raw.word(RAM.screenY) },
        ...(raw.byte(RAM.indoors) === 0
            ? {}
            : { room: { id: room, quarters: (rooms[room * 2] ?? 0) & EVERY_QUARTER } }),
    };
}

/* A house is no place of the Map: who is in one is met there, and has no mark. */
const hasMap = (raw: Raw): boolean =>
    raw.byte(RAM.indoors) === 0 ? raw.byte(RAM.area) < FIRST_FAR_AREA : palaceOf(raw) !== undefined;

/** What the game says now; `met` is whom he has met since the title, and gains whoever is on the screen. */
export function stateOf(raw: Raw, asOf: number, met: number[] = []): GameState {
    const module = raw.byte(RAM.module);
    const phase = PLAYING.get(module);
    if (phase === undefined)
        return outOfPlay(
            TITLES.has(module) ? 'title' : ENDINGS.has(module) ? 'cutscene' : 'loading',
            asOf,
        );
    const { held, bottles } = readItems(raw.saved);
    const place = placeOf(raw);
    const rooms = roomsOf(raw);
    const around = aroundIn(raw, rooms, place.position?.roomId ?? 0);
    const isAmongThem = AMONG_THEM.has(module);
    if (isAmongThem)
        for (const index of seenNow(raw.beings, around))
            met[index >> 3] = (met[index >> 3] ?? 0) | (1 << (index & 7));
    const isMet = (index: number) => ((met[index >> 3] ?? 0) & (1 << (index & 7))) !== 0;
    const state: GameState = {
        phase,
        provenance: { source: 'ram', asOf },
        ...place,
        enemies: isAmongThem && hasMap(raw) ? enemiesNear(raw.beings, around, isMet) : [],
        inventory: [...held, ...dungeonThingsOf(raw)],
        objectives: {},
        flags: {
            [DARK_WORLD_SEEN]: isDarkWorldSeen(raw),
            [IN_A_DUNGEON]: palaceOf(raw) !== undefined,
        },
        flagSets: {
            [AREAS_SET]: raw.savedPart(SAVE.areas, WATERFALL + 1),
            [ROOMS_SET]: rooms,
            [MET_SET]: Array.from({ length: MET_BYTES }, (_, i) => met[i] ?? 0),
            [DUNGEON_ITEMS_SET]: raw.savedPart(SAVE.compasses, DUNGEON_ITEMS_BYTES),
            [STORY_SET]: storyBytes(raw.saved),
            [HERE_SET]: hereOf(raw),
        },
        counters: { ...countsOf(raw), ...bottles },
    };
    return { ...state, counters: { ...state.counters, [FOUND_PIECES]: piecesFound(state) } };
}

function readRaw(memory: GameMemory): Raw | null {
    const read = (offset: number, length: number): Bytes | null =>
        memory.read(WORK_RAM + BigInt(offset), length);
    const screen = read(SCREEN_AT, SCREEN_BYTES);
    const room = read(ROOM_AT, ROOM_BYTES);
    const outside = read(OUTSIDE_AT, OUTSIDE_BYTES);
    const beings = read(ENEMIES_AT, ENEMIES_BYTES);
    const save = read(RAM.save, SAVE.bytes);
    if (!screen || !room || !outside || !beings || !save) return null;
    return {
        beings,
        byte: offset => screen.readUInt8(offset - SCREEN_AT),
        word: offset => screen.readUInt16LE(offset - SCREEN_AT),
        ofRoom: offset => room.readUInt16LE(offset - ROOM_AT),
        outside: offset => outside.readUInt16LE(offset - OUTSIDE_AT),
        saved: offset => save.readUInt8(offset),
        savedPart: (offset, length) => [...save.data.subarray(offset, offset + length)],
    };
}

export const source: GamePlugin = {
    gameId: GAME_ID,
    stateSchemaVersion: 2,
    capabilities: ['stats', 'location', 'inventory', 'map_2d'],
    supportedBuildIds: new Map([[US_BUILD, { region: 'US' }]]),
    executableHints: ['retroarch', 'snes9x', 'snes9x-x64.exe'],
    createSession: memory => {
        let met: number[] = [];
        return {
        poll: () => {
            const frame = () => memory.read(WORK_RAM + BigInt(RAM.frame), 1)?.readUInt8(0) ?? null;
            const sample = seqlockSample(frame, () => readRaw(memory));
            if (!sample) return null;
            /* another save may be begun from there */
            if (TITLES.has(sample.value.byte(RAM.module))) met = [];
            return stateOf(sample.value, Date.now(), met);
        },
        close: () => {},
    };
    },
};
