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
const GIVE = 0x1e;
const MONEY = 0x36;
/* the bytes an order takes, where that isn't one */
const LENGTHS = new Map([
    ...[0x30, 0x31, 0x32, 0x33, 0x34, 0x36, 0x37, 0x42, 0x43, 0x5b].map(o => [o, 3] as const),
    ...[0x38, 0x3b, 0x3c, 0x54, 0x55, 0x56, 0x57, 0x59, 0x5a, 0x5c].map(o => [o, 2] as const),
    ...[0x39, 0x3a, 0x48, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e].map(o => [o, 4] as const),
    ...[0x40, 0x41].map(o => [o, 5] as const),
]);

/* this one has two bytes more behind some of its numbers */
const COLOURS = 0x2d;
const isLong = (number: number): boolean =>
    number === 5 || number === 6 || (number >= 0x80 && number < 0x90);

/** The bytes of the order that begins here. */
export const lengthAt = (rom: Cartridge, at: number): number => {
    const order = rom.byte(at);
    if (order < TWO_BYTES_FROM) return 1;
    if (order === COLOURS && isLong(rom.byte(at + 1))) return 4;
    return order < LONGER_FROM ? 2 : (LENGTHS.get(order) ?? 1);
};

const numberAt = (rom: Cartridge, at: number): number =>
    ((rom.byte(at) & 7) << 8) | rom.byte(at + 1);

function startOf(rom: Cartridge, event: number): number {
    const table = ROM.eventStarts[event < EVENTS_A_BANK ? 0 : 1];
    return (table & 0xff0000) | rom.word(table + (event % EVENTS_A_BANK) * 2);
}

/** Goes through an event's orders, and at once through those of any it calls or goes on to. */
function walk(
    rom: Cartridge,
    event: number,
    seen: Set<number>,
    visit: (order: number, at: number) => void,
): void {
    if (seen.has(event) || event >= EVENTS) return;
    seen.add(event);
    let at = startOf(rom, event);
    for (let i = 0; ; i++) {
        guard(i < MOST_ORDERS, () => `event ${event} has no end`);
        const order = rom.byte(at);
        if (order === END) return;
        visit(order, at);
        if ((order & FAMILY) === JUMP || (order & FAMILY) === CALL)
            walk(rom, numberAt(rom, at), seen, visit);
        at += lengthAt(rom, at);
    }
}

/** Every door an event may take one through, in the order it has them, with what it calls. */
export function doorsOf(rom: Cartridge, event: number): number[] {
    const doors: number[] = [];
    walk(rom, event, new Set(), (order, at) => {
        if ((order & FAMILY) === DOOR && (order & 4) === 0) doors.push(numberAt(rom, at));
    });
    return doors;
}

/** What an event gives, with what it calls: things by the game's number, and money. */
export function givenBy(rom: Cartridge, event: number): { things: number[]; money: number } {
    const given = { things: new Array<number>(), money: 0 };
    walk(rom, event, new Set(), (order, at) => {
        if (order === GIVE) given.things.push(rom.byte(at + 1));
        if (order === MONEY) given.money += rom.word(at + 1);
    });
    return given;
}

const UP = 0x29;
/** The marks an event puts up by one, with what it calls. */
export function raisedBy(rom: Cartridge, event: number): number[] {
    const marks: number[] = [];
    walk(rom, event, new Set(), (order, at) => {
        if (order === UP) marks.push(rom.byte(at + 1));
    });
    return marks;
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
/* a map the makers tried things out on: a door to it was left behind where nobody can walk */
const TRYING_OUT = 15;

/* what a field of a map sets off: an event, or at once a door */
const DOORS_FROM = 0x800;
const FLIGHTS_FROM = 0xc00;

/** The doors something set off on a map may take one through. */
export function doorsBy(rom: Cartridge, what: number): number[] {
    if (what >= FLIGHTS_FROM) return [];
    return what >= DOORS_FROM ? [what - DOORS_FROM] : doorsOf(rom, what);
}

/** The maps something set off on a map may lead to, each once. */
export function leadsTo(rom: Cartridge, what: number): number[] {
    return [...new Set(doorsBy(rom, what).map(door => doorAt(rom, door).map))].filter(
        map => map !== TRYING_OUT,
    );
}
