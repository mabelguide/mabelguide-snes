import { ROM } from './addresses.js';
import { doorAt, DOORS, leadsTo } from './events.js';
import type { Maps } from './maps.js';
import { SHEET, type FlagOf, type Layer } from './pieces.js';

/* The ways out of a map: the fields that set something off, and where that takes one. */

const GROUND_BYTES = 4;
const OWN_FIELD = 0x80;
const WAY_BACK = 0x10;
const BLOCKS = 0xc0;

export interface Way {
    /** the middle of its fields, in fields */
    readonly x: number;
    readonly y: number;
    /** the maps it may lead to; none for the way back to where one came in from */
    readonly to: readonly number[];
    /** the fields themselves, counted row by row over the map */
    readonly fields: readonly number[];
}

interface Spot {
    readonly x: number;
    readonly y: number;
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
function listOf({ rom }: Maps, map: number): number[] {
    const at = (i: number): number => rom.word(ROM.events + i * 2);
    const bank = ROM.events & 0xff0000;
    const count = Math.max(0, at(map + 1) - at(map)) >> 1;
    return Array.from({ length: count }, (_, i) => rom.word(bank | (at(map) + i * 2)) & 0xfff);
}

function spotsOf(maps: Maps, map: number, which: 0 | 1, layer: Layer): Spot[] {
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
            const to = what === undefined ? [] : leadsTo(maps.rom, what);
            if (to.length > 0) spots.push({ x, y, to });
            else if ((marks & WAY_BACK) !== 0) spots.push({ x, y, to: [] });
        }
    return spots;
}

const isBeside = (a: Spot, b: Spot): boolean =>
    Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && a.to.join() === b.to.join();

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
