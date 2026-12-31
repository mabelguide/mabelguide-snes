import {
    createEvaluationContext,
    evaluate,
    resolveNamedConditions,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { ROM } from './addresses.js';
import { GAZETTEER } from './gazetteer.js';
import type { Maps } from './maps.js';
import { MARKS } from './marks.js';
import { pack } from './pack.js';
import { stateWith } from './story.fixtures.js';
import { thingPins } from './thing-pins.js';
import { listOf } from './ways.js';

/*
 * What in the cartridge ticks a thing: goes through the orders of every event a map can set off, from
 * each value the mark may have, and tells which of them moves it to where the thing counts as done.
 * What an event asks of another mark, or of the player, is taken to go either way.
 */

const EVENTS_A_BANK = 0x400;
const EVENT = 0x7ff;
const VALUES = 16;
const MOST = VALUES - 1;
const ALL = Array.from({ length: VALUES }, (_, i) => i);
/* its list runs on to the end of the table, and no field of its floor sets anything off */
const ENDLESS = 298;
/* the list of what stands on this one belongs to no map */
const NO_LIST = 243;
const END = 0x00;
const BACK = 0x02;
const UP = 0x29;
const DOWN = 0x2a;
const LONG_ONE = 0x2d;
const SET = 0x30;
const IF = 0x42;
const ASK = 0x5b;
/* whether the next order is done hangs on these too: what one holds, has given, or answers */
const MAYBE = new Set([0x38, 0x3b, 0x3c, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e, ASK]);
/* as many orders as a question has answers may go either way */
const MOST_ANSWERS = 4;
const LENGTHS = new Map([
    ...[0x30, 0x31, 0x32, 0x33, 0x34, 0x36, 0x37, 0x42, 0x43, ASK].map(o => [o, 3] as const),
    ...[0x38, 0x3b, 0x3c, 0x54, 0x55, 0x56, 0x57, 0x59, 0x5a, 0x5c].map(o => [o, 2] as const),
    ...[0x39, 0x3a, 0x48, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e].map(o => [o, 4] as const),
    ...[0x40, 0x41].map(o => [o, 5] as const),
]);

/** How an event is set off: by coming to a map, by a spot walked on, or by who or what stands there. */
type How = 'arrival' | 'floor' | 'thing';
/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const PARTS = GAZETTEER.flatMap(p => p.parts).filter(({ map }) => map !== NO_LIST);

/** Everything a page or the Map ticks by itself, and when. */
export function allThatTick(maps: Maps): Map<string, Condition> {
    const { walkthrough, missions } = catalogue;
    const listed = [
        ...(walkthrough?.chapters ?? []).flatMap(c => c.steps),
        ...missions,
        ...missions.flatMap(m => m.steps ?? []),
    ].map(({ id, done }) => [id, done] as const);
    const pins = PARTS.flatMap(part => thingPins(maps, part)).map(
        ({ id, collectedBy }) => [id, collectedBy] as const,
    );
    return new Map(
        [...listed, ...pins].flatMap(([id, done]) => (done ? [[id, done] as const] : [])),
    );
}

/* a mark that ticks a thing alone, and the values at which it does */
interface Tick {
    readonly mark: number;
    readonly done: ReadonlySet<number>;
}

/* each mark at each value, the others untouched */
const MOMENTS = Array.from({ length: MARKS * VALUES }, (_, i) => {
    const state = stateWith(new Map([[Math.floor(i / VALUES), i % VALUES]]));
    return { state, context: createEvaluationContext(catalogue, state) };
});

/** Read off the condition as a page asks it, by trying every mark at every value. */
function ticksOf(condition: Condition): Tick[] {
    const isMet = (mark: number, value: number): boolean => {
        const { state, context } = need(MOMENTS[mark * VALUES + value], 'no such moment');
        return evaluate(condition, state, context) === 'met';
    };
    return Array.from({ length: MARKS }, (_, mark) => ({
        mark,
        done: new Set(ALL.filter(value => isMet(mark, value))),
    })).filter(({ done }) => done.size > 0);
}

interface At {
    readonly event: number;
    readonly at: number;
    readonly value: number;
    /** how many orders from here may be passed over */
    readonly maybe: number;
    readonly back: readonly { event: number; at: number }[];
}

export class Events {
    private readonly known = new Map<string, number[]>();
    constructor(private readonly maps: Maps) {}

    private startOf(event: number): number {
        const table = ROM.eventStarts[event < EVENTS_A_BANK ? 0 : 1];
        return (table & 0xff0000) | this.maps.rom.word(table + (event % EVENTS_A_BANK) * 2);
    }

    private lengthAt(at: number): number {
        const order = this.maps.rom.byte(at);
        const next = this.maps.rom.byte(at + 1);
        if (order === LONG_ONE && (next === 5 || next === 6 || (next >= 0x80 && next < 0x90)))
            return 4;
        if (order < 0x10) return 1;
        return LENGTHS.get(order) ?? (order < SET ? 2 : 1);
    }

    /** The events whose orders take the mark to where it is done, once `event` is set off. */
    private movedBy(event: number, { mark, done }: Tick, from: number): number[] {
        const key = [event, mark, from, ...done].join();
        const known = this.known.get(key);
        if (known) return known;
        const found = new Set<number>();
        const seen = new Set<string>();
        const begin = (number: number) => ({ event: number, at: this.startOf(number) });
        const left: At[] = [{ ...begin(event), value: from, maybe: 0, back: [] }];
        for (let now = left.pop(); now; now = left.pop()) {
            const place = [now.at, now.value, now.maybe, ...now.back.map(b => b.at)].join();
            if (seen.has(place)) continue;
            seen.add(place);
            const { rom } = this.maps;
            const [order, one, two] = [
                rom.byte(now.at),
                rom.byte(now.at + 1),
                rom.byte(now.at + 2),
            ];
            const next: At = {
                ...now,
                at: now.at + this.lengthAt(now.at),
                maybe: Math.max(0, now.maybe - 1),
            };
            if (now.maybe > 0) left.push(next);
            const goesBack = (): void => {
                const [last] = now.back.slice(-1);
                if (last) left.push({ ...next, ...last, maybe: 0, back: now.back.slice(0, -1) });
            };
            const toward = begin(((order & 7) << 8) | one);
            if (order === END || order === BACK) goesBack();
            else if ((order & 0xf8) === 0x10) left.push({ ...next, ...toward, maybe: 0 });
            else if ((order & 0xf8) === 0x20) {
                const isRound = now.back.some(b => b.event === toward.event);
                if (isRound || now.back.length > 8) left.push(next);
                else
                    left.push({
                        ...next,
                        ...toward,
                        maybe: 0,
                        back: [...now.back, { event: now.event, at: next.at }],
                    });
            } else if (order === IF) {
                const holds = now.value >= two >> 4 && now.value <= (two & 15);
                const after = { ...next, at: next.at + this.lengthAt(next.at) };
                if (one !== mark || holds) left.push(next);
                if (one !== mark || !holds) left.push(after);
            } else if (one === mark && (order === UP || order === DOWN || order === SET)) {
                const value =
                    order === SET
                        ? two & 15
                        : Math.min(MOST, Math.max(0, now.value + (order === UP ? 1 : -1)));
                if (!done.has(now.value) && done.has(value)) found.add(now.event);
                else left.push({ ...next, value });
            } else if (MAYBE.has(order))
                left.push({ ...next, maybe: order === ASK ? MOST_ANSWERS : 1 });
            else left.push(next);
        }
        const events = [...found].sort((a, b) => a - b);
        this.known.set(key, events);
        return events;
    }

    /** What a map sets off, and from which values of a mark it can. */
    private setOffBy(map: number, mark: number): { how: How; event: number; from: number[] }[] {
        const { hasArrivalEvent } = this.maps.header(map);
        const list = map === ENDLESS ? [] : listOf(this.maps, map);
        return [
            ...list.map((event, i) => ({
                how: hasArrivalEvent && i === 0 ? ('arrival' as const) : ('floor' as const),
                event,
                from: ALL,
            })),
            ...this.maps.things(map).map(thing => ({
                how: 'thing' as const,
                event: thing.event & EVENT,
                from:
                    thing.flag === mark
                        ? ALL.filter(value => value >= thing.least && value <= thing.most)
                        : ALL,
            })),
            /* from here on a number is a door or a flight, not an event */
        ].filter(({ event }) => event > 0 && event < EVENT);
    }

    /** Every event that can tick it: by number, and with how where a map sets it off by itself. */
    thatTick(condition: Condition): string[] {
        const found = new Set<string>();
        for (const tick of ticksOf(condition))
            for (const { map } of PARTS)
                for (const { how, event, from } of this.setOffBy(map, tick.mark))
                    for (const value of from.filter(v => !tick.done.has(v)))
                        for (const by of this.movedBy(event, tick, value))
                            found.add(`${by.toString(16)}${how === 'thing' ? '' : ` ${how}`}`);
        return [...found].sort();
    }
}
