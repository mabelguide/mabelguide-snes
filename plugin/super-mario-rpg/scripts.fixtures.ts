import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { floorsOf, thingsOf } from './rooms.js';
import { allOrdersOf, marksSetBy, ordersOf, type StoryMark } from './scripts.js';

/* What the cartridge's own events do, as far as the tests hold the pack's marks against it. */

const GO_ON_WITH = 0xd0;
const CALL = 0xd1;
const GO_ON_AT = 0xd2;
const BACK: readonly number[] = [0xfe, 0xff];
const FIGHT: readonly number[] = [0x48, 0x49, 0x4a];
const GIVE = 0x50;
const PUT_ON = 0x54;
const GIVE_FROG_COINS = 0x53;
const GIVE_FROG_COINS_COUNTED = 0xfd54;
/* a byte the scripts keep the thing in, for the two events that hand it over */
const KEEP_BYTE = 0xa8;
const THING_KEPT = 0x07;
const HAND_OVER: readonly number[] = [3828, 3829];
const SET_MARK = 0xa0;
const MARK_BANKS = 3;

type Order = ReturnType<typeof ordersOf> extends Generator<infer One> ? One : never;

/** The event a room starts as he comes in. */
export function eventOnEntry(rom: Cartridge, room: number): number | undefined {
    const bank = ROM.floors & 0xff0000;
    const [at, end] = [room, room + 1].map(n => bank + rom.word(ROM.floors + n * 2));
    return at === undefined || at === end ? undefined : rom.word(at + 1) & 0xfff;
}

/** An event and all those it calls or goes on with. */
export function eventsFrom(rom: Cartridge, event: number, seen = new Set<number>()): number[] {
    if (seen.has(event)) return [];
    seen.add(event);
    for (const { code, at } of ordersOf(rom, event))
        if (code === GO_ON_WITH || code === CALL) eventsFrom(rom, rom.word(at) & 0xfff, seen);
    return [...seen];
}

export const settersOf = (rom: Cartridge, events: readonly number[], mark: StoryMark): number[] =>
    events.filter(event =>
        marksSetBy(rom, event).some(m => m.index === mark.index && m.mask === mark.mask),
    );

export const fights = (rom: Cartridge, event: number): boolean =>
    eventsFrom(rom, event).some(e => [...ordersOf(rom, e)].some(({ code }) => FIGHT.includes(code)));

/** The runs of orders of an event that are always done together. */
function runsOf(rom: Cartridge, event: number): Order[][] {
    const runs: Order[][] = [[]];
    for (const order of ordersOf(rom, event)) {
        runs.at(-1)?.push(order);
        if ([GO_ON_WITH, GO_ON_AT, ...BACK].includes(order.code)) runs.push([]);
    }
    return runs;
}

/** What an event hands over in the same run of orders that sets a mark. */
export function givenWith(rom: Cartridge, event: number, mark: StoryMark): Array<number | 'frog coins'> {
    const isMark = ({ code, at }: Order): boolean =>
        code >= SET_MARK &&
        code < SET_MARK + MARK_BANKS &&
        (code - SET_MARK) * 32 + (rom.byte(at) >> 3) === mark.index &&
        1 << (rom.byte(at) & 7) === mark.mask;
    return runsOf(rom, event)
        .filter(run => run.some(isMark))
        .flatMap(run => {
            const isHandedOver = run.some(
                ({ code, at }) => code === CALL && HAND_OVER.includes(rom.word(at) & 0xfff),
            );
            return run.flatMap(({ code, at }): Array<number | 'frog coins'> => {
                if (code === GIVE) return [rom.byte(at)];
                if (code === PUT_ON) return [rom.byte(at + 1)];
                if (code === GIVE_FROG_COINS || code === GIVE_FROG_COINS_COUNTED) return ['frog coins'];
                return isHandedOver && code === KEEP_BYTE && rom.byte(at) === THING_KEPT
                    ? [rom.byte(at + 1)]
                    : [];
            });
        });
}

const FIGHT_PACK = 0x4a;
/* keeps a number where the fight that comes of it looks for its pack */
const KEEP_WORD = 0xb0;
const PACK_KEPT = 0x07;

/** The packs of enemies an event sends at him, itself: in the order that starts a fight, or kept for one. */
export const packsSentBy = (rom: Cartridge, event: number): number[] =>
    [...ordersOf(rom, event)].flatMap(({ code, at }) => {
        if (code === FIGHT_PACK) return [rom.word(at)];
        return code === KEEP_WORD && rom.byte(at) === PACK_KEPT ? [rom.word(at + 1)] : [];
    });

const IF_SET = 0xd8;
const IF_NOT_SET = 0xdc;
const GO_TO_ROOM = 0x68;
const HIDE = 0xf9;
const THERE_OR_NOT = 0xf2;
const ROOM_BITS = 0x1ff;

/** What an event does while these marks are set, in order: of anything else it asks, it goes on with the next order. */
export interface Run {
    /** the rooms it takes him to */
    readonly rooms: readonly number[];
    /** whom of the room it hides, by the scripts' number */
    readonly hides: readonly number[];
    /** the things it gives, or keeps for the event that hands them over */
    readonly gives: readonly number[];
}
export function runOf(rom: Cartridge, event: number, isSet: (mark: StoryMark) => boolean): Run {
    const run: Record<keyof Run, number[]> = { rooms: [], hides: [], gives: [] };
    const done = new Set<string>();
    const go = (e: number): void => {
        const orders = [...allOrdersOf(rom, e)];
        const startOf = (order: (typeof orders)[number]): number =>
            order.at - ('who' in order || order.code > 0xff ? 2 : 1);
        const indexAt = (word: number): number => orders.findIndex(o => (startOf(o) & 0xffff) === word);
        for (let i = 0; i >= 0 && i < orders.length; ) {
            const order = orders[i];
            if (!order || done.has(`${e}:${i}`)) return;
            done.add(`${e}:${i}`);
            i += 1;
            const { code, at } = order;
            if ('who' in order) {
                if (code === HIDE) run.hides.push(order.who);
                continue;
            }
            if (BACK.includes(code)) return;
            if (code === GO_TO_ROOM) run.rooms.push(rom.word(at) & ROOM_BITS);
            if (code === GIVE) run.gives.push(rom.byte(at));
            if (code === KEEP_BYTE && rom.byte(at) === THING_KEPT) run.gives.push(rom.byte(at + 1));
            if (code === CALL) go(rom.word(at) & 0xfff);
            if (code === GO_ON_WITH) return go(rom.word(at) & 0xfff);
            if (code === GO_ON_AT) i = indexAt(rom.word(at));
            const asks = [IF_SET, IF_NOT_SET].find(first => code >= first && code < first + MARK_BANKS);
            if (asks === undefined) continue;
            const which = rom.byte(at);
            const mark = { index: (code - asks) * 32 + (which >> 3), mask: 1 << (which & 7) };
            if (isSet(mark) === (asks === IF_SET)) i = indexAt(rom.word(at + 1));
        }
    };
    go(event);
    return run;
}

/** Whom an event puts in a room, or takes out of it, from then on. */
export const puttings = (
    rom: Cartridge,
    event: number,
): Array<{ readonly room: number; readonly who: number; readonly isThere: boolean }> =>
    [...ordersOf(rom, event)].flatMap(({ code, at }) => {
        if (code !== THERE_OR_NOT) return [];
        const word = rom.word(at);
        return [{ room: word & ROOM_BITS, who: (word >> 9) & 0x3f, isThere: (word & 0x8000) !== 0 }];
    });

/* the points of the map of the world, 16 bytes each: the event that sets him down, and from byte 8 on a path to
 * each side, with the mark that opens it and the point it leads to */
const WORLD_POINTS = { at: 0xfef830, count: 54, bytes: 16, event: 4, paths: 8 } as const;
const GOES_ON = 0x40;
const NO_PATH = 0xffff;
const FIRST_WORLD_MARK = 5;

export interface WorldPath {
    readonly from: number;
    readonly to: number;
    readonly opens: StoryMark;
}
export function worldPaths(rom: Cartridge): WorldPath[] {
    const { at, count, bytes, paths } = WORLD_POINTS;
    return Array.from({ length: count * 4 }, (_, i) => ({ from: i >> 2, word: rom.word(at + (i >> 2) * bytes + paths + (i & 3) * 2) }))
        .filter(({ word }) => word !== NO_PATH)
        .map(({ from, word }) => ({
            from,
            to: word >> 9,
            opens: { index: FIRST_WORLD_MARK + ((word & 0x1ff) >> 3), mask: 1 << (word & 7) },
        }));
}
/** The event a point of that map sets him down by; none for one that leads on to another part of the map. */
export function eventOfPoint(rom: Cartridge, point: number): number | undefined {
    const at = WORLD_POINTS.at + point * WORLD_POINTS.bytes;
    return (rom.byte(at + 3) & GOES_ON) === 0 ? rom.word(at + WORLD_POINTS.event) & 0xfff : undefined;
}

const START_BESIDE: readonly number[] = [0x40, 0xfd46];
const EVENTS = 4095;
const startsOf = (rom: Cartridge): ReadonlyArray<readonly [start: number, event: number]> =>
        Array.from({ length: EVENTS }, (_, event) => event).flatMap(event => {
            const [first] = allOrdersOf(rom, event);
            return first ? [[first.at - ('who' in first || first.code > 0xff ? 2 : 1), event] as const] : [];
        });

/** Every event that may run because he is in one of these rooms: those it starts beside itself, and those it jumps to, too. */
export function eventsIn(rom: Cartridge, rooms: readonly number[], starts = startsOf(rom)): Set<number> {
    const seen = new Set<number>();
    const todo = rooms.flatMap(room => {
        const entry = eventOnEntry(rom, room);
        /* what a monster of the room has in its place is no event */
        const met = [...thingsOf(rom, room).filter(({ kind }) => kind !== 'monster'), ...floorsOf(rom, room)];
        return [...(entry === undefined ? [] : [entry]), ...met.map(({ event }) => event)];
    });
    for (let event = todo.pop(); event !== undefined; event = todo.pop()) {
        if (seen.has(event) || event >= EVENTS) continue;
        seen.add(event);
        for (const { code, at } of ordersOf(rom, event)) {
            if (code === GO_ON_WITH || code === CALL || START_BESIDE.includes(code)) todo.push(rom.word(at) & 0xfff);
            const asks = (code >= IF_SET && code < IF_SET + MARK_BANKS) || (code >= IF_NOT_SET && code < IF_NOT_SET + MARK_BANKS);
            if (code !== GO_ON_AT && !asks) continue;
            /* a jump may end in the midst of another event */
            const to = (at & 0xff0000) | rom.word(at + (asks ? 1 : 0));
            const other = starts.filter(([start]) => start <= to).at(-1);
            if (other) todo.push(other[1]);
        }
    }
    return seen;
}
