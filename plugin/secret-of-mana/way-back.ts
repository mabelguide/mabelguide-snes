import { doorAt, doorsBy, doorsOf } from './events.js';
import { GAZETTEER } from './gazetteer.js';
import type { Field } from './ground.js';
import type { Maps } from './maps.js';
import type { FlagOf } from './pieces.js';
import { listOf, MOVES_WAYS, spotsOf, stretchesOf, type Way } from './ways.js';

/*
 * Some ways out only lead back to where one came in from. Where every way into the room comes from
 * one map, that is a name.
 */

const EVENT = 0x7ff;

/** A way into a map: the field one comes out on, and the map one was on. */
export interface Entry {
    readonly from: number;
    readonly map: number;
    readonly x: number;
    readonly y: number;
}

/** Every way from a map one walks about in to another, by its fields, its people and itself. */
export function entriesOf(maps: Maps, walked: ReadonlyMap<number, 0 | 1>): Entry[] {
    const entries: Entry[] = [];
    for (const { map: from } of GAZETTEER.flatMap(({ parts }) => parts)) {
        if (!maps.has(from)) continue;
        const which = walked.get(from) ?? 0;
        const states: FlagOf[] = [
            () => 0,
            ...(MOVES_WAYS.get(from) ?? [])
                .flatMap(mark => stretchesOf(maps, from, mark))
                .map(
                    ({ mark, least }): FlagOf =>
                        flag =>
                            flag === mark ? least : 0,
                ),
        ];
        const doors = new Set(maps.things(from).flatMap(t => doorsOf(maps.rom, t.event & EVENT)));
        const [arrival] = maps.header(from).hasArrivalEvent ? listOf(maps, from) : [];
        if (arrival !== undefined) for (const door of doorsBy(maps.rom, arrival)) doors.add(door);
        for (const state of states) {
            const layer = maps.layers(from, state)[which];
            for (const { what } of layer ? spotsOf(maps, from, which, layer) : [])
                if (what !== null) for (const door of doorsBy(maps.rom, what)) doors.add(door);
        }
        for (const door of doors) {
            const { map, x, y } = doorAt(maps.rom, door);
            entries.push({ from, map, x, y });
        }
    }
    return entries;
}

interface Room {
    readonly way: Way;
    readonly fields: readonly Field[];
    readonly across: number;
}

/** The corners of the room a way is in: all one can walk to from it without another way. */
function roomOf({ way, fields, across }: Room) {
    const seen = new Set(way.fields);
    const [first = 0] = way.fields;
    const room = { left: first % across, right: first % across, top: Infinity, bottom: 0 };
    for (const field of seen) {
        const [x, y] = [field % across, Math.floor(field / across)];
        room.left = Math.min(room.left, x);
        room.right = Math.max(room.right, x);
        room.top = Math.min(room.top, y);
        room.bottom = Math.max(room.bottom, y);
        const beside = [
            ...(x > 0 ? [field - 1] : []),
            ...(x < across - 1 ? [field + 1] : []),
            ...[field - across, field + across],
        ];
        for (const next of beside) {
            const { kind } = fields[next] ?? { kind: 'wall' };
            if (kind !== 'wall') seen.add(next);
        }
    }
    return room;
}

/**
 * The one map every way into a room comes from, or none where there are several. A room no way was
 * found into is asked for by its map: what leads into that from any other.
 */
export function cameFrom(entries: readonly Entry[], map: number, room: Room): number[] {
    const { left, right, top, bottom } = roomOf(room);
    const into = entries.filter(entry => entry.map === map);
    const here = into.filter(({ x, y }) => x >= left && x <= right && y >= top && y <= bottom);
    const others = into.filter(entry => entry.from !== map);
    const from = new Set((here.length > 0 ? here : others).map(entry => entry.from));
    return from.size === 1 ? [...from] : [];
}
