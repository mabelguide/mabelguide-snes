import type { Condition } from '@mabelguide/sdk';
import { ROM } from './addresses.js';
import { doorAt, DOORS, leadsTo } from './events.js';
import type { Maps } from './maps.js';
import { within, type Stretch } from './marks.js';
import { SHEET, type FlagOf, type Layer } from './pieces.js';

/* The ways out of a map: the fields that set something off, and where that takes one. */

const GROUND_BYTES = 4;
const OWN_FIELD = 0x80;
const WAY_BACK = 0x10;
const BLOCKS = 0xc0;
/* the highest a mark counts */
const LAST = 15;

/** The maps whose ways out the story moves, and the marks that do it (held by cartridge.test.ts). */
export const MOVES_WAYS: ReadonlyMap<number, readonly number[]> = new Map<
    number,
    readonly number[]
>([
    ...[60].map(map => [map, [0x21]] as const),
    ...[73, 284].map(map => [map, [0x14]] as const),
    ...[111, 119].map(map => [map, [0x37]] as const),
    ...[164, 167].map(map => [map, [0x1a]] as const),
    ...[418, 431].map(map => [map, [0x44]] as const),
    ...[357, 360].map(map => [map, [0x56]] as const),
    [198, [0x46]],
    [240, [0x2b]],
    [277, [0xa9]],
    [287, [0x14, 0x1b]],
    [312, [0x1c]],
    [370, [0x38]],
    [377, [0x34]],
    [386, [0x35]],
    [403, [0x2d]],
]);

export interface Way {
    /** the middle of its fields, in fields */
    readonly x: number;
    readonly y: number;
    /** the maps it may lead to; none for the way back to where one came in from */
    readonly to: readonly number[];
    /** the fields themselves, counted row by row over the map */
    readonly fields: readonly number[];
}

export interface Spot {
    readonly x: number;
    readonly y: number;
    /** what it sets off, or none for the way back */
    readonly what: number | null;
    readonly to: readonly number[];
}

/** The layer one walks on, by the doors that lead to a map: every map has just one. */
export function walkedLayers(maps: Maps): ReadonlyMap<number, 0 | 1> {
    const walked = new Map<number, 0 | 1>();
    for (let i = 1; i < DOORS; i++) {
        const { map, layer } = doorAt(maps.rom, i);
        walked.set(map, layer);
    }
    return walked;
}

/** What the fields of a map set off, in the game's order. */
export function listOf({ rom }: Maps, map: number): number[] {
    const at = (i: number): number => rom.word(ROM.events + i * 2);
    const bank = ROM.events & 0xff0000;
    const count = Math.max(0, at(map + 1) - at(map)) >> 1;
    return Array.from({ length: count }, (_, i) => rom.word(bank | (at(map) + i * 2)) & 0xfff);
}

/** Walked over at one moment of the story, these show a scene and bring the heroes back: no way out. By event. */
export const SCENES: ReadonlyMap<number, string> = new Map([
    [0x11f, 'Potos Field: the fright on the road, and out of it again'],
    [
        0x6e9,
        'the seed’s chamber of the Water Palace: it counts who walks to and fro there, and ends in the chamber itself',
    ],
    [0x6ea, 'the same, on its other spot'],
]);

export function spotsOf(maps: Maps, map: number, which: 0 | 1, layer: Layer): Spot[] {
    const { eventBlocks, hasArrivalEvent } = maps.header(map);
    const list = listOf(maps, map).slice(hasArrivalEvent ? 1 : 0);
    const grounds = maps.grounds(map, which);
    const spots: Spot[] = [];
    let own = 0;
    for (let y = 0; y < layer.down; y++)
        for (let x = 0; x < layer.across; x++) {
            const block = layer.fields[y * SHEET + x] ?? 0;
            const marks = grounds[block * GROUND_BYTES + 1] ?? 0;
            /* the last blocks set things off wherever they lie; a field of its own does so alone */
            const first = BLOCKS - eventBlocks;
            let entry = block >= first ? block - first : -1;
            if ((marks & OWN_FIELD) !== 0) entry = eventBlocks + own++;
            const what = list[entry];
            const to = what === undefined || SCENES.has(what) ? [] : leadsTo(maps.rom, what);
            if (what !== undefined && to.length > 0) spots.push({ x, y, what, to });
            else if ((marks & WAY_BACK) !== 0) spots.push({ x, y, what: null, to: [] });
        }
    return spots;
}

const isBeside = (a: Spot, b: Spot): boolean =>
    Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && a.to.join() === b.to.join();

/** A way out, and when it is there: null is always. */
export interface TimedWay extends Way {
    readonly when: Condition | null;
}

const keyOf = ({ x, y, to }: Way): string => `${to.join()} ${x} ${y}`;

/** What a mark may be without the map changing under it, first to last. */
export function stretchesOf(maps: Maps, map: number, mark: number): Stretch[] {
    const starts = new Set([0]);
    for (const { flag, least, most } of maps.list(map))
        if (flag === mark) {
            starts.add(least);
            starts.add(most + 1);
        }
    const sorted = [...starts].filter(value => value <= LAST).sort((a, b) => a - b);
    return sorted.map((least, i) => ({ mark, least, most: (sorted[i + 1] ?? LAST + 1) - 1 }));
}

/**
 * The ways out of a map over the whole story: as it is at first, and with each mark that moves a way
 * at each of its values, the others untouched.
 */
export function waysOverTime(
    maps: Maps,
    map: number,
    which: 0 | 1,
    marks = MOVES_WAYS.get(map) ?? [],
): TimedWay[] {
    const atFirst = new Set<string>();
    const ways = new Map<string, { way: Way; there: Stretch[]; gone: Stretch[] }>();
    const states = marks.flatMap(mark => stretchesOf(maps, map, mark));
    const perState = states.map(state => ({
        state,
        now: waysOf(maps, map, which, flag => (flag === state.mark ? state.least : 0)),
    }));
    const first = waysOf(maps, map, which, () => 0);
    for (const way of first) atFirst.add(keyOf(way));
    for (const way of [...first, ...perState.flatMap(({ now }) => now)])
        ways.set(keyOf(way), { way, there: [], gone: [] });
    for (const { state, now } of perState) {
        const keys = new Set(now.map(keyOf));
        for (const [key, { there, gone }] of ways) (keys.has(key) ? there : gone).push(state);
    }
    return [...ways].map(([key, { way, there, gone }]) => {
        if (gone.length === 0) return { ...way, when: null };
        /* one there from the start goes with any mark that takes it; another comes with any that brings it */
        const when: Condition = atFirst.has(key)
            ? { not: { any: gone.map(within) } }
            : { any: there.map(within) };
        return { ...way, when };
    });
}

/** The fields side by side that lead to one place are one way out. */
export function waysOf(maps: Maps, map: number, which: 0 | 1, flagOf: FlagOf): Way[] {
    const layer = maps.layers(map, flagOf)[which];
    if (!layer) return [];
    const groups: Spot[][] = [];
    for (const spot of spotsOf(maps, map, which, layer)) {
        const [first, ...others] = groups.filter(group => group.some(s => isBeside(s, spot)));
        if (!first) {
            groups.push([spot]);
            continue;
        }
        /* spread-ok: fields beside one field, at most a map's edge of them */
        first.push(spot, ...others.flat());
        for (const other of others) groups.splice(groups.indexOf(other), 1);
    }
    return groups.map(spots => {
        const middle = (axis: 'x' | 'y'): number =>
            spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length + 0.5;
        return {
            x: middle('x'),
            y: middle('y'),
            to: spots[0]?.to ?? [],
            fields: spots.map(s => s.y * layer.across + s.x),
        };
    });
}
