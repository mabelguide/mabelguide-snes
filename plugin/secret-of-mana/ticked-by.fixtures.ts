import {
    createEvaluationContext,
    evaluate,
    resolveNamedConditions,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { MAPS, ROM } from './addresses.js';
import { lengthAt } from './events.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import type { Maps } from './maps.js';
import { MARKS, type Stretch } from './marks.js';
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
/* no door leads to the last one, and its list runs on into whatever is behind the table */
const NO_MAP = 511;
/**
 * Maps that can tick something, and why that says nothing of where they have been. Any other such map in no place of
 * ours fails the tests.
 */
export const PASSED_BY: ReadonlyMap<number, string> = new Map([
    [8, 'the opening before the first map: nobody walks on it, and it goes on below the falls'],
    [15, 'no way, door or event leads to it'],
    [253, 'the last fight: its end shows old scenes again, and the game saves nothing of it'],
]);
/** Every other map the cartridge has a list for, in a place of ours or in none. */
export const WALKED: readonly number[] = Array.from({ length: MAPS }, (_, map) => map).filter(
    map => map !== NO_LIST && map !== NO_MAP && !PASSED_BY.has(map),
);
/* asked of no mark in particular: then each goes either way */
const NO_MARK = -1;
const END = 0x00;
const BACK = 0x02;
const UP = 0x29;
const DOWN = 0x2a;
const SET = 0x30;
const IF = 0x42;
/* a question: behind it an event for no answer, which moves nothing, one for each answer, and the end */
const ASK = 0x5b;
const MOST_ANSWERS = 4;
const GO_ON = 0x10;
/* whether the next order is done hangs on these too: what one holds or has given */
const MAYBE = new Set([0x38, 0x3b, 0x3c, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e]);

/* the game's own letters: a nought, and " GP" */
const DIGIT_0 = 0xb5;
const GP = [0x80, 0xa1, 0xaa];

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

interface Order {
    readonly event: number;
    readonly order: number;
    readonly one: number;
    /** where the order is on the cartridge */
    readonly at: number;
    /** the mark before it and after */
    readonly before: number;
    readonly value: number;
}

export class Events {
    private readonly known = new Map<string, number[]>();
    constructor(private readonly maps: Maps) {}

    startOf(event: number): number {
        const table = ROM.eventStarts[event < EVENTS_A_BANK ? 0 : 1];
        return (table & 0xff0000) | this.maps.rom.word(table + (event % EVENTS_A_BANK) * 2);
    }

    private lengthAt(at: number): number {
        return lengthAt(this.maps.rom, at);
    }

    /**
     * Goes every way an event can go with the mark at a value, and shows each order to `see`, with what it
     * makes of the mark if it changes it. The way ends where `see` says so.
     */
    private follow(
        event: number,
        { mark, from }: { mark: number; from: number },
        see: (order: Order) => boolean,
    ): void {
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
            const moves = one === mark && (order === UP || order === DOWN || order === SET);
            const value = !moves
                ? now.value
                : order === SET
                  ? two & 15
                  : Math.min(MOST, Math.max(0, now.value + (order === UP ? 1 : -1)));
            if (see({ event: now.event, order, one, at: now.at, before: now.value, value }))
                continue;
            const goesBack = (): void => {
                const [last] = now.back.slice(-1);
                if (last) left.push({ ...next, ...last, maybe: 0, back: now.back.slice(0, -1) });
            };
            const toward = begin(((order & 7) << 8) | one);
            if (order === END || order === BACK) goesBack();
            else if ((order & 0xf8) === GO_ON) left.push({ ...next, ...toward, maybe: 0 });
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
            } else if (order === ASK) {
                let answer = next.at;
                for (let i = 0; i < MOST_ANSWERS && (rom.byte(answer) & 0xf8) === GO_ON; i++) {
                    left.push({ ...next, at: answer, maybe: 0 });
                    answer += this.lengthAt(answer);
                }
                left.push({ ...next, at: answer });
            } else if (MAYBE.has(order)) left.push({ ...next, maybe: 1 });
            else left.push({ ...next, value });
        }
    }

    /** The events whose orders take the mark to where it is done, once `event` is set off. */
    private movedBy(event: number, { mark, done }: Tick, from: number): number[] {
        const key = [event, mark, from, ...done].join();
        const known = this.known.get(key);
        if (known) return known;
        const found = new Set<number>();
        this.follow(event, { mark, from }, ({ event: by, before, value }) => {
            if (done.has(before) || !done.has(value)) return false;
            found.add(by);
            return true;
        });
        const events = [...found].sort((a, b) => a - b);
        this.known.set(key, events);
        return events;
    }

    /** What comes with the first of this order on each way the event can go: none if it never comes. */
    firstOf(wanted: number, event: number, mark: number, from: number): number[] {
        const found = new Set<number>();
        this.follow(event, { mark, from }, ({ order, one }) => {
            if (order !== wanted) return false;
            found.add(one);
            return true;
        });
        return [...found].sort((a, b) => a - b);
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

    /** The marks that a step on the floor of a map moves, by hand as it were: no scene, no chest and nobody. */
    movedByFloor(map: number): Set<number> {
        const MOVES = new Set([UP, DOWN, SET]);
        const floor = this.setOffBy(map, NO_MARK).filter(({ how }) => how === 'floor');
        return new Set(
            floor.flatMap(({ event }) => this.ordersOf(event, MOVES).map(([, mark = 0]) => mark)),
        );
    }

    /** Every event that can tick it: by number, and with how where a map sets it off by itself. */
    thatTick(condition: Condition, on: Iterable<number> = WALKED): string[] {
        const found = new Set<string>();
        for (const tick of ticksOf(condition))
            for (const map of on)
                for (const { how, event, from } of this.setOffBy(map, tick.mark))
                    for (const value of from.filter(v => !tick.done.has(v)))
                        for (const by of this.movedBy(event, tick, value))
                            found.add(`${by.toString(16)}${how === 'thing' ? '' : ` ${how}`}`);
        return [...found].sort();
    }

    /** Whether what this event sets off can tick it, from any value of the mark. */
    canTick(event: number, condition: Condition): boolean {
        return ticksOf(condition).some(tick =>
            ALL.some(v => !tick.done.has(v) && this.movedBy(event, tick, v).length > 0),
        );
    }

    /** Whether anything on these maps can bring a mark into a stretch of its values. */
    canBring(on: readonly number[], { mark, least, most }: Stretch): boolean {
        const tick = { mark, done: new Set(ALL.filter(v => v >= least && v <= most)) };
        return on.some(map =>
            this.setOffBy(map, mark).some(({ event, from }) =>
                from.some(v => !tick.done.has(v) && this.movedBy(event, tick, v).length > 0),
            ),
        );
    }

    /** What a map sets off that can go on to this event, the marks being as they may. */
    comesTo(map: number, wanted: number): number[] {
        const isLed = (event: number): boolean => {
            let found = false;
            this.follow(event, { mark: NO_MARK, from: 0 }, ({ event: by }) => {
                found ||= by === wanted;
                return found;
            });
            return found;
        };
        return [...new Set(this.setOffBy(map, NO_MARK).map(({ event }) => event))].filter(isLed);
    }

    /** Every order of these kinds that a map can set off, as its bytes, by what sets it off. */
    ordersOn(map: number, wanted: ReadonlySet<number>): { by: number; bytes: number[] }[] {
        const begins = [...new Set(this.setOffBy(map, NO_MARK).map(({ event }) => event))];
        return begins.flatMap(by => this.ordersOf(by, wanted).map(bytes => ({ by, bytes })));
    }

    /** Every order of these kinds in an event and whatever it leads to, as its bytes. */
    ordersOf(event: number, wanted: ReadonlySet<number>): number[][] {
        const found = new Map<number, number[]>();
        this.follow(event, { mark: NO_MARK, from: 0 }, ({ order, at }) => {
            if (wanted.has(order))
                found.set(
                    at,
                    Array.from({ length: this.lengthAt(at) }, (_, i) => this.maps.rom.byte(at + i)),
                );
            return false;
        });
        return [...found.values()];
    }

    /** What an event asks in GP, by its own words, and whatever it leads to: "50 GP" is 50. */
    pricesOf(event: number): number[] {
        const { rom } = this.maps;
        const digitAt = (at: number): number | undefined => {
            const digit = rom.byte(at) - DIGIT_0;
            return digit >= 0 && digit < 10 ? digit : undefined;
        };
        const found = new Set<number>();
        this.follow(event, { mark: NO_MARK, from: 0 }, ({ at }) => {
            if (digitAt(at) === undefined || digitAt(at - 1) !== undefined) return false;
            let price = 0;
            let end = at;
            for (let d = digitAt(end); d !== undefined; d = digitAt(++end)) price = price * 10 + d;
            if (GP.every((letter, i) => rom.byte(end + i) === letter)) found.add(price);
            return false;
        });
        return [...found].sort((a, b) => a - b);
    }

    /** The places on whose maps something can tick it, and by number each map in no place where something can. */
    placesThatTick(condition: Condition): string[] {
        const ticks = ticksOf(condition);
        const isTicked = (map: number): boolean =>
            ticks.some(tick =>
                this.setOffBy(map, tick.mark).some(({ event, from }) =>
                    from.some(v => !tick.done.has(v) && this.movedBy(event, tick, v).length > 0),
                ),
            );
        const found = WALKED.filter(isTicked).map(map => partOf(map)?.place ?? `map ${map}`);
        return [...new Set(found)].sort();
    }
}
