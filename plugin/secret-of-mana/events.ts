import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { MAPS, ROM } from './addresses.js';

/*
 * The game's events, as far as the map needs them: where one takes the heroes. An event is a list
 * of orders of one byte and what belongs to it, ended by 0; everything from 0x50 on is something
 * said.
 */

const EVENTS_A_BANK = 0x400;
const EVENTS = 0x7ff;
const DOOR_BYTES = 4;
const MOST_ORDERS = 0x2000;
const END = 0;
const TWO_BYTES_FROM = 0x10;
const LONGER_FROM = 0x30;
const JUMP = 0x10;
const CALL = 0x20;
const DOOR = 0x18;
const FAMILY = 0xf8;
/* the bytes an order takes, where that isn't one */
const LENGTHS = new Map([
    ...[0x30, 0x31, 0x32, 0x33, 0x34, 0x36, 0x37, 0x42, 0x43].map(o => [o, 3] as const),
    ...[0x38, 0x3b, 0x3c].map(o => [o, 2] as const),
    ...[0x39, 0x3a, 0x48, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e].map(o => [o, 4] as const),
    ...[0x40, 0x41].map(o => [o, 5] as const),
]);

const lengthOf = (order: number): number => {
    if (order < TWO_BYTES_FROM) return 1;
    return order < LONGER_FROM ? 2 : (LENGTHS.get(order) ?? 1);
};

function startOf(rom: Cartridge, event: number): number {
    const table = ROM.eventStarts[event < EVENTS_A_BANK ? 0 : 1];
    return (table & 0xff0000) | rom.word(table + (event % EVENTS_A_BANK) * 2);
}

/** Every door an event may take one through, in the order it has them, with what it calls. */
export function doorsOf(rom: Cartridge, event: number, seen = new Set<number>()): number[] {
    if (seen.has(event) || event >= EVENTS) return [];
    seen.add(event);
    const doors: number[] = [];
    let at = startOf(rom, event);
    for (let i = 0; ; i++) {
        guard(i < MOST_ORDERS, () => `event ${event} has no end`);
        const order = rom.byte(at);
        if (order === END) return doors;
        if (order < LONGER_FROM && order >= TWO_BYTES_FROM) {
            const number = ((order & 7) << 8) | rom.byte(at + 1);
            const family = order & FAMILY;
            if (family === JUMP || family === CALL)
                for (const door of doorsOf(rom, number, seen)) doors.push(door);
            else if (family === DOOR && (order & 4) === 0) doors.push(number);
        }
        at += lengthOf(order);
    }
}

export interface Door {
    readonly map: number;
    /** the field one comes out on, and on which of the two layers */
    readonly x: number;
    readonly y: number;
    readonly layer: 0 | 1;
}

export function doorAt(rom: Cartridge, number: number): Door {
    const at = ROM.doors + number * DOOR_BYTES;
    const row = rom.byte(at + 2);
    return {
        map: rom.word(at) % MAPS,
        x: rom.byte(at + 1) >> 1,
        y: row >> 1,
        layer: (row & 1) === 0 ? 0 : 1,
    };
}

export const DOORS = 1024;

/* what a field of a map sets off: an event, or at once a door */
const DOORS_FROM = 0x800;
const FLIGHTS_FROM = 0xc00;

/** The maps something set off on a map may lead to, each once. */
export function leadsTo(rom: Cartridge, what: number): number[] {
    if (what >= FLIGHTS_FROM) return [];
    const doors = what >= DOORS_FROM ? [what - DOORS_FROM] : doorsOf(rom, what);
    return [...new Set(doors.map(door => doorAt(rom, door).map))];
}
