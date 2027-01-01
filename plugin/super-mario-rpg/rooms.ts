import { guard } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { ROM, ROOMS } from './addresses.js';

/* What the cartridge says of each room: its edges, its graphics, its ways out, who is in it. */

const ROOM_BYTES = 18;
const SEVEN_BITS = 0x7f;

/** A square of the ground: across, down (two rows of diamonds to a full step), and how high, in half steps. */
export interface Spot {
    readonly x: number;
    readonly y: number;
    readonly level: number;
}

export interface Way {
    /** a room, or a point of the map of the world */
    readonly to: { readonly kind: 'room' | 'world'; readonly number: number };
    readonly at: Spot;
    /** how many squares in a row are this way, and whether the row goes down or up the screen */
    readonly squares: number;
    readonly goesDown: boolean;
    readonly showsName: boolean;
    readonly arrives: Spot | null;
}

export type ThingKind = 'thing' | 'chest' | 'monster';

export interface Thing {
    readonly kind: ThingKind;
    readonly at: Spot;
    /** there at the start of a game */
    readonly isThere: boolean;
    /** the event it starts, or the fight */
    readonly event: number;
    /** what a chest holds, by the chest's own number for it */
    readonly holds: number;
    readonly looks: number;
    /** for a thing, what he does to start its event: 1 to 5 talk to it, above that touch it */
    readonly starts: number;
    /** for a monster, which pack of enemies it brings */
    readonly pack: number;
}

export interface Room {
    readonly number: number;
    readonly graphics: number;
    /** the text with its name; 0 for none */
    readonly name: number;
    /** in squares of 16 pixels, the last ones with it */
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    /** how far the second and third layer lie from the first, in the same squares */
    readonly shifts: ReadonlyArray<readonly [x: number, y: number]>;
    /** as the picture chip takes them: shown, mixed in, and how */
    readonly screens: { readonly main: number; readonly sub: number; readonly math: number };
}

const signed = (bits: number): number => ((bits & SEVEN_BITS) ^ 0x40) - 0x40;

export function roomOf(rom: Cartridge, number: number): Room {
    const at = ROM.rooms + number * ROOM_BYTES;
    const byte = (i: number): number => rom.byte(at + i);
    const first = rom.word(at);
    const screens = ROM.screens + (byte(14) & 15) * 3;
    return {
        number,
        graphics: first & 0x1ff,
        name: first >> 9,
        left: byte(2) & SEVEN_BITS,
        top: byte(3) & SEVEN_BITS,
        right: byte(4) & SEVEN_BITS,
        bottom: byte(5) & SEVEN_BITS,
        shifts: [
            [0, 0],
            [signed(byte(6)), signed(byte(7))],
            [signed(byte(8)), signed(byte(9))],
        ],
        screens: {
            main: rom.byte(screens),
            sub: rom.byte(screens + 1),
            math: rom.byte(screens + 2),
        },
    };
}

/** Where a room's part of a list begins and ends: a word for each room, the next one is its end. */
function partOf(rom: Cartridge, list: number, room: number): { at: number; end: number } {
    guard(room < ROOMS - 1, () => `room ${room} has no end in its lists`);
    const bank = list & 0xff0000;
    return { at: bank + rom.word(list + room * 2), end: bank + rom.word(list + room * 2 + 2) };
}

export const spotAt = (rom: Cartridge, at: number): Spot => ({
    x: rom.byte(at) & SEVEN_BITS,
    y: rom.byte(at + 1) & SEVEN_BITS,
    /* the cartridge counts whole steps, and the ground has halves too */
    level: (rom.byte(at + 2) & 31) * 2,
});

export function waysOf(rom: Cartridge, room: number): Way[] {
    const list = (ROM.ways & 0xff0000) + rom.word(ROM.ways);
    const { at: first, end } = partOf(rom, list, room);
    const ways: Way[] = [];
    let at = first;
    while (at < end) {
        const word = rom.word(at);
        const isWorld = (word & 0x4000) !== 0;
        const isRow = (word & 0x8000) !== 0;
        const bytes = isWorld ? 5 : 8;
        const row = isRow ? rom.byte(at + bytes) : 0;
        ways.push({
            to: { kind: isWorld ? 'world' : 'room', number: word & (isWorld ? 0xff : 0x1ff) },
            at: spotAt(rom, at + 2),
            squares: (row & SEVEN_BITS) + 1,
            goesDown: (row & 0x80) !== 0,
            showsName: (word & 0x800) !== 0,
            arrives: isWorld ? null : spotAt(rom, at + 5),
        });
        at += bytes + (isRow ? 1 : 0);
    }
    guard(at === end, () => `room ${room}: its ways out don't end where the next ones begin`);
    return ways;
}

/** A spot that starts an event when he comes to it: a door that a script opens, a scene. */
export interface Floor {
    readonly event: number;
    readonly at: Spot;
}

/* the music and the event of the room itself come first */
const HEAD_BYTES = 3;
const FLOOR_BYTES = 5;

export function floorsOf(rom: Cartridge, room: number): Floor[] {
    const { at: first, end } = partOf(rom, ROM.floors, room);
    const floors: Floor[] = [];
    let at = first === end ? end : first + HEAD_BYTES;
    while (at < end) {
        const word = rom.word(at);
        floors.push({ event: word & 0xfff, at: spotAt(rom, at + 2) });
        at += FLOOR_BYTES + (word >> 15);
    }
    guard(at === end, () => `room ${room}: its floors don't end where the next ones begin`);
    return floors;
}

const chestsBefore = new WeakMap<Cartridge, readonly number[]>();

/**
 * How many chests the rooms before one have: the game numbers its chests so, from room to room, and
 * keeps a bit for each by that number.
 */
export function firstChestOf(rom: Cartridge, room: number): number {
    let counts = chestsBefore.get(rom);
    if (!counts) {
        let sum = 0;
        counts = Array.from({ length: ROOMS - 1 }, (_, i) => {
            const before = sum;
            sum += thingsOf(rom, i).filter(({ kind }) => kind === 'chest').length;
            return before;
        });
        chestsBefore.set(rom, counts);
    }
    return need(counts[room], `room ${room} among the chests`);
}

const KINDS: readonly ThingKind[] = ['thing', 'chest', 'monster'];
const GROUP_BYTES = 8;
const THING_BYTES = 4;

export function thingsOf(rom: Cartridge, room: number): Thing[] {
    const { at: first, end } = partOf(rom, ROM.things, room);
    const things: Thing[] = [];
    let at = first === end ? end : first + 1;
    while (at < end) {
        const kind = KINDS[(rom.byte(at) >> 4) & 3];
        guard(kind !== undefined, () => `room ${room}: a kind of thing nobody knows`);
        const count = (rom.byte(at) & 15) + 1;
        const looks = (rom.word(at + 3) >> 2) & 0x3ff;
        const event = rom.word(at + 6) & 0xfff;
        const starts = rom.word(at + 6) >> 12;
        at += GROUP_BYTES;
        for (let i = 0; i < count; i++, at += THING_BYTES) {
            const own = rom.byte(at);
            const isThing = kind === 'thing';
            things.push({
                kind,
                at: spotAt(rom, at + 1),
                isThere: (rom.byte(at + 1) & 0x80) !== 0,
                event: event + (isThing ? own >> 5 : 0),
                holds: kind === 'chest' ? own : 0,
                looks: looks + (isThing ? own & 7 : 0),
                starts,
                pack: kind === 'monster' ? (event & 0x1ff) + (own >> 4) : 0,
            });
        }
    }
    guard(at === end, () => `room ${room}: its things don't end where the next ones begin`);
    return things;
}
