import type { Condition } from '@mabelguide/sdk';
import { AREAS, EXPLORED_BYTES, exploredBit } from './addresses.js';

/* What a state says in bytes of the save, and the conditions that read them. */

/** the screens she has been on: 256 bytes for each area */
export const EXPLORED_SET = 'explored';
/** the number of the room she is in, low byte first */
export const HERE_SET = 'here';
export const ITEMS_SET = 'itemsTaken';
export const DOORS_SET = 'doorsOpened';
/** a byte for each area */
export const BOSSES_SET = 'bosses';
export const MAPS_SET = 'mapStations';
export const EVENTS_SET = 'events';

export const FLAG_SETS = [
    EXPLORED_SET,
    HERE_SET,
    ITEMS_SET,
    DOORS_SET,
    BOSSES_SET,
    MAPS_SET,
    EVENTS_SET,
];

/** She has been somewhere in the area. */
export const beenIn = (area: number): string => `been-in-${area}`;
export const BEEN_IN: readonly string[] = Array.from({ length: AREAS }, (_, area) => beenIn(area));

const inBits = (set: string, bit: number): Condition => ({
    bit: { set, index: bit >> 3, mask: 1 << (bit & 7) },
});
export const itemTaken = (bit: number): Condition => inBits(ITEMS_SET, bit);
export const doorOpened = (bit: number): Condition => inBits(DOORS_SET, bit);
export const bossBeaten = (area: number, mask: number): Condition => ({
    bit: { set: BOSSES_SET, index: area, mask },
});
export const mapGiven = (area: number): Condition => ({
    bit: { set: MAPS_SET, index: area, mask: 0xff },
});

/** One of the game's own marks of what has happened. */
export const happened = (event: number): Condition => inBits(EVENTS_SET, event);

export const isIn = (room: number): Condition => ({
    all: [
        { byte: { set: HERE_SET, index: 0, eq: room & 0xff } },
        { byte: { set: HERE_SET, index: 1, eq: room >> 8 } },
    ],
});

/** She has been on one of these screens of an area's map, or is in the room now. */
export function roomSeen(
    room: { readonly id: number; readonly area: number },
    screens: ReadonlyArray<{ readonly column: number; readonly row: number }>,
): Condition {
    const masks = new Map<number, number>();
    for (const { column, row } of screens) {
        const { index, mask } = exploredBit(column, row);
        const at = room.area * EXPLORED_BYTES + index;
        masks.set(at, (masks.get(at) ?? 0) | mask);
    }
    return {
        any: [
            isIn(room.id),
            ...[...masks].map(([index, mask]) => ({ bit: { set: EXPLORED_SET, index, mask } })),
        ],
    };
}
