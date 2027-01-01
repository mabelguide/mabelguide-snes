import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { marksSetBy, ordersOf, type StoryMark } from './scripts.js';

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

const LINE_UPS = 3;
const LINE_UP_BYTES = 26;
const IN_LINE_UP = 8;

/** Everybody a pack may bring, those who wait hidden for their turn with them. */
export function foesOfPack(rom: Cartridge, pack: number): number[] {
    const record = ROM.packs + pack * 4;
    const foes = Array.from({ length: LINE_UPS }, (_, i) => {
        const ninth = (rom.byte(record + 3) >> i) & 1;
        const at = ROM.lineUps + (rom.byte(record + i) | (ninth << 8)) * LINE_UP_BYTES;
        return Array.from({ length: IN_LINE_UP }, (__, place) => place)
            .filter(place => (rom.byte(at) >> (7 - place)) & 1)
            .map(place => rom.byte(at + 2 + place * 3));
    }).flat();
    return [...new Set(foes)];
}
