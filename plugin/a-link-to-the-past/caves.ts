import type { Machine } from '../console/machine.js';
import { RAM } from './addresses.js';
import { columnOf, cornerOf } from './palace-floors.js';
import { loadRoom } from './palace-rooms.js';
import { beingsOf, chestsOf, stairsOf } from './palace-things.js';
import { ROOM_PX, ROOMS_ACROSS } from './palaces.js';
import type { WorldDoor } from './world-doors.js';

/*
 * What there is to find in the houses and caves, which the Map doesn't draw: each thing is put down
 * to the door out in the open that leads to it soonest.
 */

const HEART_PIECE = 0xeb;
const IN_THE_OPEN = 0xff;
/* a door drawn within this of a room's edge leads out of it */
const EDGE_PX = 64;
/* the kinds of door that lead out into the open */
const WAYS_OUT: ReadonlySet<number> = new Set([0x06, 0x0a, 0x0c, 0x0e, 0x10, 0x12]);

export interface Treasure {
    readonly room: number;
    readonly what: { readonly chest: number } | { readonly heartOnRight: boolean };
    /** where it is, by the game's own count */
    readonly x: number;
    readonly y: number;
}
export interface Cave<Door extends WorldDoor = WorldDoor> {
    readonly door: Door;
    readonly treasures: readonly Treasure[];
}

interface CaveRoom {
    readonly treasures: readonly Treasure[];
    readonly next: readonly number[];
}

/* from here on rooms are houses and lone caves, whose neighbours by number are nothing to them */
const FIRST_LONE_ROOM = 0x100;

/* the rooms beside this one that a door leads to */
function roomsBeside(machine: Machine, room: number): number[] {
    if (room >= FIRST_LONE_ROOM) return [];
    const beside: number[] = [];
    const add = (isThere: boolean, to: number) => {
        if (isThere) beside.push(to);
    };
    for (let i = 0; i < machine.word(RAM.doors) / 2; i++) {
        if (WAYS_OUT.has(machine.word(RAM.doorKinds + i * 2) & 0xfe)) continue;
        const tile = machine.word(RAM.doorsAt + i * 2) >> 1;
        const [x, y] = [(tile & 0x3f) * 8, ((tile >> 6) & 0x3f) * 8];
        const way = machine.word(RAM.doorWays + i * 2) & 3;
        add(way === 0 && y < EDGE_PX, room - ROOMS_ACROSS);
        add(way === 1 && y > ROOM_PX - EDGE_PX, room + ROOMS_ACROSS);
        add(way === 2 && x < EDGE_PX && columnOf(room) > 0, room - 1);
        add(way === 3 && x > ROOM_PX - EDGE_PX && columnOf(room) < ROOMS_ACROSS - 1, room + 1);
    }
    return beside;
}

function caveRoom(rom: Uint8Array, room: number, entrance: number): CaveRoom {
    const machine = loadRoom(rom, room, entrance);
    const { left, top } = cornerOf(room);
    const placed = (spot: { x: number; y: number }) => ({ x: left + spot.x, y: top + spot.y });
    const chests = chestsOf(machine, room).map((chest): Treasure => ({
        room,
        what: { chest: chest.number },
        ...placed(chest),
    }));
    const hearts = beingsOf(machine, room, new Set([HEART_PIECE])).map((heart): Treasure => ({
        room,
        what: { heartOnRight: heart.x >= ROOM_PX / 2 },
        ...placed(heart),
    }));
    /* a staircase keeps to its own half of the rooms' numbers */
    const stairs = stairsOf(machine).map(({ to }) => (room & 0x100) | to);
    return { treasures: [...chests, ...hearts], next: [...stairs, ...roomsBeside(machine, room)] };
}

/** The doors with something behind them, of all there are: one room may be two caves of two worlds,
 * and each thing in it goes to the door nearest it. `isDrawn` says which rooms a dungeon's own map shows. */
export function cavesOf<Door extends WorldDoor>(
    rom: Uint8Array,
    doors: readonly Door[],
    isDrawn: (room: number) => boolean,
): Cave<Door>[] {
    const intoCaves = doors.filter(d => d.into.palace === IN_THE_OPEN && !isDrawn(d.into.room));
    const rooms = new Map<number, CaveRoom>();
    const nearest = new Map<Treasure, { door: Door; steps: number; away: number }>();
    for (const door of intoCaves) {
        const { room: first, x, y } = door.into;
        const steps = new Map([[first, 0]]);
        for (const [room, step] of steps) {
            const known = rooms.get(room) ?? caveRoom(rom, room, door.entrance);
            rooms.set(room, known);
            for (const next of known.next)
                if (!steps.has(next) && !isDrawn(next)) steps.set(next, step + 1);
            for (const treasure of known.treasures) {
                const away = Math.hypot(treasure.x - x, treasure.y - y);
                const best = nearest.get(treasure);
                if (best && (best.steps < step || (best.steps === step && best.away <= away)))
                    continue;
                nearest.set(treasure, { door, steps: step, away });
            }
        }
    }
    return intoCaves.flatMap(door => {
        const treasures = [...nearest].filter(([, by]) => by.door === door).map(([t]) => t);
        return treasures.length > 0 ? [{ door, treasures }] : [];
    });
}
