/*! Derived from verdite-project/super-mario-rpg-disasm (MIT, Copyright (c) 2026 the tales-of-phantasia-disasm contributors) */
import { guard } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { spotAt, type Spot } from './rooms.js';

/*
 * The game's events, read only as far as a map needs: where one takes him, and the colours a room
 * puts on as it is entered. An event is a run of orders of one byte, or two after 0xfd, and what
 * belongs to them.
 */

/* how many bytes follow each order from 0x30 on; a dot for one the game has not got */
const FIRST_ORDER = 0x30;
const FOLLOW =
    '0033111013665243224.221100321.21111120100..02000322100245.22....001100112200000043012..353211223111002222..0122211101110221122003311112311112200213011111100....22221210333233324444554424222222122200004..00.00';
const FOLLOW_SECOND =
    '00033........3530000002000001100000000001000020.002.0020................................1111303120001133100.12100000000.111.2...222111210...........0000200.....0...............................4.......0000000.';
const SECOND = 0xfd;
/* the only order whose length its own bits say */
const LONG_ORDER = 0x89;
const LONG_BITS = 0x60;
const LONG_IS = 0x20;
/* an order below 0x30 is for somebody: a script of his own, or one order from this byte on */
const OWN_SCRIPT_AFTER = 0xf0;
const FIRST_FOR_SOMEBODY = 0xf2;
const LAST_WITH_WORD = 0xf5;

const GO_TO_WORLD = 0x4b;
const GO_TO_ROOM = 0x68;
const COLOURS = 0x8a;
const ONE_MORE = 0xaa;
/* the scripts' number for the first thing of a room's list */
const FIRST_THING = 20;
/* the game's own count of hidden chests found, of 39: a byte from 0x70a0 on */
const HIDDEN_FOUND = 0x28;
/* 32 bytes of marks to each: goes on elsewhere where one is set, and sets one */
const IF_MARKED: readonly number[] = [0xd8, 0xd9, 0xda];
const SET_MARK: readonly number[] = [0xa0, 0xa1, 0xa2];
const MARKS_A_CODE = 32;
const GIVE = 0x50;
const GIVE_FROG_COINS = 0x53;
/* what flies out of a chest and is used at once, by the number of its flight */
const FLIES_OUT = 0x3f;
const FLIGHTS: ReadonlyMap<number, UsedAtOnce> = new Map([
    [0, 'Flower'],
    [1, 'Recovery Mushroom'],
]);
/* a chest of a room is full from now on, or with no top bit empty */
const SET_CHEST = 0xf3;
const JUMPS: readonly number[] = [0xd0, 0xd2, 0xd3];
const BACK: readonly number[] = [0xfe, 0xff];

/** A mark of the story: a byte of the reader's `story`, and its bit. */
export interface StoryMark {
    readonly index: number;
    readonly mask: number;
}

export interface Order {
    /** its byte, or both of one that has two */
    readonly code: number;
    /** where what belongs to it begins */
    readonly at: number;
}

function addressOf(rom: Cartridge, event: number): { at: number; end: number } {
    let n = event;
    for (const bank of ROM.events) {
        const count = rom.word(bank) / 2;
        if (n < count)
            return {
                at: bank + rom.word(bank + n * 2),
                end: n + 1 < count ? bank + rom.word(bank + n * 2 + 2) : bank + 0x10000,
            };
        n -= count;
    }
    throw new Error(`no event ${event}`);
}

/** One for somebody of the room, by the scripts' number for him: a script of his own, or one order. */
export interface OrderForOne extends Order {
    readonly who: number;
}

/** Every order of an event one after the other, those for somebody of the room too. */
export function* allOrdersOf(rom: Cartridge, event: number): Generator<Order | OrderForOne> {
    const { at: first, end } = addressOf(rom, event);
    let at = first;
    while (at < end) {
        const code = rom.byte(at);
        if (code < FIRST_ORDER) {
            const what = rom.byte(at + 1);
            yield { code: what, at: at + 2, who: code };
            if (what < OWN_SCRIPT_AFTER) at += 2 + (what & 0x7f);
            else if (what < FIRST_FOR_SOMEBODY) at += 3 + (rom.byte(at + 2) & 0x7f);
            else at += what <= LAST_WITH_WORD ? 4 : 2;
            continue;
        }
        const isSecond = code === SECOND;
        const order = isSecond ? rom.byte(at + 1) : code;
        const follow = Number((isSecond ? FOLLOW_SECOND : FOLLOW)[order - FIRST_ORDER]);
        guard(!Number.isNaN(follow), () => `event ${event}: an order the game has not got`);
        at += isSecond ? 2 : 1;
        yield { code: isSecond ? (SECOND << 8) | order : code, at };
        const isLong = code === LONG_ORDER && (rom.byte(at) & LONG_BITS) === LONG_IS;
        at += follow + (isLong ? 1 : 0);
    }
}

/** The orders of an event one after the other, whatever they jump over. */
export function* ordersOf(rom: Cartridge, event: number): Generator<Order> {
    for (const order of allOrdersOf(rom, event)) if (!('who' in order)) yield order;
}

export interface Leads {
    readonly to: { readonly kind: 'room' | 'world'; readonly number: number };
    readonly arrives: Spot | null;
}

/** Everywhere an event may take him: more than one place where the story decides. */
export function leadsOf(rom: Cartridge, event: number): Leads[] {
    const leads: Leads[] = [];
    for (const { code, at } of ordersOf(rom, event)) {
        if (code === GO_TO_WORLD)
            leads.push({ to: { kind: 'world', number: rom.byte(at) }, arrives: null });
        if (code === GO_TO_ROOM)
            leads.push({
                to: { kind: 'room', number: rom.word(at) & 0x1ff },
                arrives: spotAt(rom, at + 2),
            });
    }
    return leads;
}

/** Where he may be set down from the map of the world. */
export const leadsFromWorld = (rom: Cartridge): Leads[] =>
    Array.from({ length: ROM.fromWorld.last - ROM.fromWorld.first + 1 }, (_, i) =>
        leadsOf(rom, ROM.fromWorld.first + i),
    ).flat();

/** Whether a chest's event counts it among the hidden ones, as the game itself does. */
export const isHiddenChest = (rom: Cartridge, event: number): boolean =>
    [...ordersOf(rom, event)].some(
        ({ code, at }) => code === ONE_MORE && rom.byte(at) === HIDDEN_FOUND,
    );

/** The flag an order names: its byte of the story's marks, and its bit. */
const markOf = (rom: Cartridge, first: number, { code, at }: Order): StoryMark => {
    const which = rom.byte(at);
    return { index: (code - first) * MARKS_A_CODE + (which >> 3), mask: 1 << (which & 7) };
};

/** The story's marks an event sets, whichever way it goes. */
export const marksSetBy = (rom: Cartridge, event: number): StoryMark[] =>
    [...ordersOf(rom, event)]
        .filter(({ code }) => SET_MARK.includes(code))
        .map(order => markOf(rom, need(SET_MARK[0], 'an order'), order));

type UsedAtOnce = 'Flower' | 'Recovery Mushroom';

export interface HiddenThing {
    /** its own mark, set as it is found */
    readonly found: StoryMark;
    /** the thing it gives, by number, or what the game keeps none of; null where its event decides more */
    readonly gives: number | 'Frog Coin' | UsedAtOnce | null;
}

/**
 * What is hidden behind somebody or something that is no chest to the game: its event asks for its
 * own mark, sets that and counts one more. null for any other event.
 */
export function hiddenThingOf(rom: Cartridge, event: number): HiddenThing | null {
    if (!isHiddenChest(rom, event)) return null;
    const orders = [...ordersOf(rom, event)];
    const [asks] = orders;
    if (!asks || !IF_MARKED.includes(asks.code)) return null;
    const found = markOf(rom, need(IF_MARKED[0], 'an order'), asks);
    const isSet = marksSetBy(rom, event).some(
        ({ index, mask }) => index === found.index && mask === found.mask,
    );
    guard(isSet, () => `event ${event}: it counts a hidden chest and never marks it`);
    const gives = orders.find(({ code }) => code === GIVE);
    if (gives) return { found, gives: rom.byte(gives.at) };
    if (orders.some(({ code }) => code === GIVE_FROG_COINS)) return { found, gives: 'Frog Coin' };
    const flies = orders.find(({ code }) => code === FLIES_OUT);
    return { found, gives: (flies && FLIGHTS.get(rom.byte(flies.at))) ?? null };
}

/** The chests an event empties, by room and by their place among its things, as often as it says so. */
export const chestsEmptiedBy = (rom: Cartridge, event: number): Array<{ room: number; thing: number }> =>
    [...ordersOf(rom, event)].flatMap(({ code, at }) => {
        const word = rom.word(at);
        const isEmptied = code === SET_CHEST && word < 0x8000;
        return isEmptied ? [{ room: word & 0x1ff, thing: (word >> 9) - FIRST_THING }] : [];
    });

export interface RowsPutOn {
    readonly row: number;
    readonly rows: number;
    readonly from: number;
}

const isJump = (code: number): boolean =>
    JUMPS.includes(code) || BACK.includes(code) || (code >= 0xd8 && code <= 0xef);

/** The rows of colours a room always puts on as it is entered: up to where its event decides. */
export function coloursOnEntry(rom: Cartridge, room: number): RowsPutOn[] {
    const at = (ROM.floors & 0xff0000) + rom.word(ROM.floors + room * 2);
    if (at === (ROM.floors & 0xff0000) + rom.word(ROM.floors + room * 2 + 2)) return [];
    const found: RowsPutOn[] = [];
    for (const { code, at: from } of ordersOf(rom, rom.word(at + 1) & 0xfff)) {
        if (isJump(code)) break;
        if (code === COLOURS)
            found.push({
                row: rom.byte(from) & 15,
                rows: (rom.byte(from) >> 4) + 1,
                from: rom.byte(from + 1),
            });
    }
    /* the rows from 8 on are people's */
    return found.filter(({ row }) => row > 0 && row < 8);
}
