import { extent, guard } from '@mabelguide/sdk';
import { BOSS, EVENT, ROM, STATE_CHECK } from './addresses.js';
import type { Rom } from './rom.js';

/*
 * Every room of the game, from the cartridge: where it is on its area's map, what is in it, and the
 * doors to the next. No list of rooms is kept here: from the first, each is found through a door.
 */

/** A door as the room it is in has it. */
export interface Door {
    readonly id: number;
    /** the room it leads to, or 0 for an elevator's own way */
    readonly to: number;
    /** the screen of that room it comes out in */
    readonly screenX: number;
    readonly screenY: number;
    /** it is a lift, not a door */
    readonly isLift: boolean;
}

/** What a room is in one state of the story. */
export interface RoomState {
    /** where the cartridge has this, in the rooms' bank */
    readonly at: number;
    /** what the game looks at to choose this one, and of which event or boss (`STATE_CHECK`) */
    readonly check: number;
    readonly argument: number;
    readonly level: number;
    readonly tileSet: number;
    /** how far the picture behind moves as the room does, or that it is a picture of its own */
    readonly behindX: number;
    readonly behindY: number;
    /** the list of what is placed in it */
    readonly placed: number;
    /** the list of who is in it */
    readonly beings: number;
    /** the list of the kinds whose tiles the room loads */
    readonly beingSet: number;
    /** how the picture behind is loaded */
    readonly behind: number;
    readonly code: number;
}

export interface Room {
    /** its address in its bank, which is how the game names it */
    readonly id: number;
    readonly area: number;
    /** on its area's map, in screens */
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly doors: readonly Door[];
    /** as it is drawn (`isDrawn`), then every other */
    readonly state: RoomState;
    readonly states: readonly RoomState[];
    /** as it is but for the flight at the end, when doors are barred that never are before */
    readonly inPlay: readonly RoomState[];
}

/** Something placed in a room, in blocks from its corner. */
export interface Placed {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    /** an item's or a door's own bit, among others */
    readonly value: number;
}

const HEAD_BYTES = 11;
const PLACED_BYTES = 6;
const BEING_BYTES = 16;
const LAST_BEING = 0xffff;
const LIFT = 0x80;
/* past the longest list the game has, which one read as a list by mistake would run past */
const MOST_IN_LIST = 100;
const CERES = 6;

/** a word follows these checks, a byte those two, and nothing the rest */
const ARGUMENT_BYTES: ReadonlyMap<number, number> = new Map([
    [STATE_CHECK.door, 2],
    [STATE_CHECK.event, 1],
    [STATE_CHECK.boss, 1],
    [STATE_CHECK.mainBoss, 0],
    [STATE_CHECK.morphBall, 0],
    [STATE_CHECK.morphBallAndMissiles, 0],
    [STATE_CHECK.powerBombs, 0],
    [STATE_CHECK.speedBooster, 0],
]);

/**
 * Whether a room is drawn as it is once this has happened: as she finds it for most of the game,
 * which is with the planet awake, and with a boss gone, who is otherwise part of the picture. That
 * is the Wrecked Ship with its power back, too.
 */
function isDrawn(check: number, argument: number, area: number): boolean {
    if (check === STATE_CHECK.event) return argument === EVENT.zebesAwake;
    if (check === STATE_CHECK.boss) return area !== CERES && argument !== BOSS.torizo;
    return check === STATE_CHECK.morphBallAndMissiles || check === STATE_CHECK.otherwise;
}

function readState(rom: Rom, offset: number, check: number, argument = 0): RoomState {
    const at = ROM.rooms + offset;
    return {
        at: offset,
        check,
        argument,
        level: rom.long(at),
        tileSet: rom.byte(at + 3),
        beings: rom.word(at + 8),
        beingSet: rom.word(at + 10),
        behindX: rom.byte(at + 12),
        behindY: rom.byte(at + 13),
        code: rom.word(at + 18),
        placed: rom.word(at + 20),
        behind: rom.word(at + 22),
    };
}

function readStates(rom: Rom, room: number, area: number) {
    const states: RoomState[] = [];
    const inPlay: RoomState[] = [];
    let drawn: RoomState | undefined;
    let at = room + HEAD_BYTES;
    for (;;) {
        const check = rom.word(at);
        at += 2;
        if (check === STATE_CHECK.otherwise) {
            const state = readState(rom, at & 0xffff, check);
            return {
                state: drawn ?? state,
                states: [...states, state],
                inPlay: [...inPlay, state],
            };
        }
        const bytes = ARGUMENT_BYTES.get(check);
        guard(bytes !== undefined && states.length < MOST_IN_LIST, 'a room’s states are not a list');
        const argument = bytes === 1 ? rom.byte(at) : rom.word(at);
        const state = readState(rom, rom.word(at + bytes), check, argument);
        states.push(state);
        if (check !== STATE_CHECK.event || argument !== EVENT.escape) inPlay.push(state);
        if (isDrawn(check, argument, area)) drawn ??= state;
        at += bytes + 2;
    }
}

/* A room's doors have no end marked: they are as many as its door blocks name (`doorsNamed`). */
function readDoors(rom: Rom, list: number, count: number): Door[] {
    return Array.from({ length: count }, (_, i) => {
        const id = rom.word(ROM.rooms + list + i * 2);
        const at = ROM.doors + id;
        return {
            id,
            to: rom.word(at),
            screenX: rom.byte(at + 6),
            screenY: rom.byte(at + 7),
            isLift: (rom.byte(at + 2) & LIFT) !== 0,
        };
    });
}

function readRoom(rom: Rom, id: number, doorsNamed: (level: Level) => number): Room {
    const at = ROM.rooms + id;
    const area = rom.byte(at + 1);
    const states = readStates(rom, at, area);
    const doors = extent(
        states.states.map(s => doorsNamed(readLevel(rom, s.level))),
        'a room’s states',
    ).max;
    return {
        id,
        area,
        x: rom.byte(at + 2),
        y: rom.byte(at + 3),
        width: rom.byte(at + 4),
        height: rom.byte(at + 5),
        doors: readDoors(rom, rom.word(at + 9), doors),
        ...states,
    };
}

/** A room's blocks as the game unpacks them. */
export interface Level {
    /** a word each: which block, whether it is turned, and how it behaves (the top four bits) */
    readonly blocks: Uint16Array;
    /** a byte each, by what the block is: which slope, which door, how far to copy from */
    readonly more: Uint8Array;
    /** the blocks behind, where the room has any of its own */
    readonly behind: Uint16Array | null;
}

const words = (bytes: Uint8Array, from: number, count: number): Uint16Array =>
    Uint16Array.from({ length: count }, (_, i) => {
        const at = from + i * 2;
        return (bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8);
    });

export function readLevel(rom: Rom, address: number): Level {
    const bytes = rom.unpack(address);
    const size = (bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8);
    const count = size / 2;
    const behindAt = 2 + size + count;
    return {
        blocks: words(bytes, 2, count),
        more: bytes.slice(2 + size, behindAt),
        behind: bytes.length >= behindAt + size ? words(bytes, behindAt, count) : null,
    };
}

/** What is placed in a room in one of its states. */
export function placedIn(rom: Rom, state: RoomState): Placed[] {
    const out: Placed[] = [];
    if (state.placed === 0) return out;
    for (let at = ROM.rooms + state.placed; rom.word(at) !== 0; at += PLACED_BYTES) {
        guard(out.length < MOST_IN_LIST, 'what is placed in a room is not a list');
        out.push({
            id: rom.word(at),
            x: rom.byte(at + 2),
            y: rom.byte(at + 3),
            value: rom.word(at + 4),
        });
    }
    return out;
}

/** Someone in a room, in pixels from its corner. */
export interface Being {
    readonly id: number;
    readonly x: number;
    readonly y: number;
}

export function beingsIn(rom: Rom, state: RoomState): Being[] {
    const out: Being[] = [];
    for (let at = ROM.beings + state.beings; rom.word(at) !== LAST_BEING; at += BEING_BYTES) {
        guard(out.length < MOST_IN_LIST, 'who is in a room is not a list');
        out.push({ id: rom.word(at), x: rom.word(at + 2), y: rom.word(at + 4) });
    }
    return out;
}

/** Every room, found through the doors from the planet's first and from the station's. */
export function findRooms(rom: Rom, doorsNamed: (level: Level) => number): Room[] {
    const found = new Map<number, Room>();
    const next = [ROM.landingSite, ROM.ceres].map(address => address & 0xffff);
    for (let id = next.pop(); id !== undefined; id = next.pop()) {
        if (found.has(id)) continue;
        const room = readRoom(rom, id, doorsNamed);
        found.set(id, room);
        for (const { to } of room.doors) if (to !== 0) next.push(to);
    }
    return [...found.values()].sort((a, b) => a.id - b.id);
}
