import type { Condition } from '@mabelguide/sdk';
import { DUNGEON_ITEMS_SET, HERE_SET, ROOMS_SET } from './flags.js';

/*
 * What the save says of a room, as conditions: a word for each room, low byte first. Four bits are
 * the quarters he has been in, six its chests (the last two shared with other things it may have
 * instead), one its boss, four its first four doors.
 */

const inWord = (room: number, bit: number): Condition =>
    bit < 0x100
        ? { bit: { set: ROOMS_SET, index: room * 2, mask: bit } }
        : { bit: { set: ROOMS_SET, index: room * 2 + 1, mask: bit >> 8 } };

const EVERY_QUARTER = 0x0f;
const FIRST_CHEST = 0x10;
const FIRST_THING = 0x400;
const BOSS = 0x800;
const FIRST_DOOR = 0x8000;

export const roomSeen = (room: number): Condition => inWord(room, EVERY_QUARTER);
/** top left, top right, bottom left, bottom right */
export const quarterSeen = (room: number, quarter: number): Condition =>
    inWord(room, 0x08 >> quarter);
export const chestOpened = (room: number, chest: number): Condition =>
    inWord(room, FIRST_CHEST << chest);
/** a key that isn't in a chest: the first of a room's, or its second */
export const keyTaken = (room: number, key: number): Condition => inWord(room, FIRST_THING >> key);
/** a heart piece: the save tells the left half of a room from the right */
export const heartTaken = (room: number, isRightHalf: boolean): Condition =>
    inWord(room, FIRST_THING >> (isRightHalf ? 1 : 0));
export const bossBeaten = (room: number): Condition => inWord(room, BOSS);
export const doorOpened = (room: number, door: number): Condition =>
    inWord(room, FIRST_DOOR >> door);

/** He is in one of these rooms now. */
export const isIn = (rooms: readonly number[]): Condition => ({
    any: rooms.map(room => ({
        all: [
            { byte: { set: HERE_SET, index: 0, eq: room & 0xff } },
            { byte: { set: HERE_SET, index: 1, eq: room >> 8 } },
        ],
    })),
});

/* where each thing's word is in the set: each has a bit for each dungeon, from the top one down */
const DUNGEON_ITEMS = { compass: 0, bigKey: 2, map: 4 } as const;
export function holdsInDungeon(item: keyof typeof DUNGEON_ITEMS, palace: number): Condition {
    const bit = 0x8000 >> (palace / 2);
    const index = DUNGEON_ITEMS[item];
    return bit < 0x100
        ? { bit: { set: DUNGEON_ITEMS_SET, index, mask: bit } }
        : { bit: { set: DUNGEON_ITEMS_SET, index: index + 1, mask: bit >> 8 } };
}
