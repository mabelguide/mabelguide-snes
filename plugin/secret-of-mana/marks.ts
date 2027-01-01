import { guard, type Condition } from '@mabelguide/sdk';

/*
 * What the save remembers of the story: 256 numbers from 0 to 15, most of which only count up. The
 * ones asked about are sent as a row of bits each: bit n is set once the number is n or more, so a
 * condition can ask for a stretch of them.
 */

export const STORY_SET = 'story';
export const MARKS = 256;
const MOST = 15;
const BYTES_A_MARK = 2;

/** How often an orb was found for each kind of weapon, in the weapons' order. */
export const ORB_MARKS = [0xb8, 0xb9, 0xba, 0xbb, 0xbc, 0xbd, 0xbe, 0xbf] as const;
/** The Mana Seeds: water, earth, wind, fire, light, darkness, moon. */
export const SEED_MARKS = [0x90, 0x91, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97] as const;

/** Every mark a page or a pin asks about. */
const ASKED: readonly number[] = [
    ...[0x02, 0x04, 0x0a, 0x0c],
    ...[0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x1a, 0x1b, 0x1c, 0x1d, 0x1e],
    ...[0x20, 0x21, 0x22, 0x24, 0x26, 0x27, 0x28, 0x29, 0x2b, 0x2c, 0x2d],
    ...[0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x3b, 0x3c, 0x3e, 0x3f],
    ...[0x40, 0x41, 0x44, 0x45, 0x46, 0x47, 0x4e, 0x50, 0x56, 0x59, 0x5c, 0x5f, 0x60],
    ...SEED_MARKS,
    ...[0xa8, 0xa9, 0xaa, 0xab, 0xac, 0xad, 0xae, 0xaf, 0xb1],
    ...ORB_MARKS,
    ...[0xe8, 0xe9, 0xea, 0xeb, 0xec, 0xed, 0xee],
    ...[0xd0, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xdb, 0xdd, 0xde],
];
const PLACE = new Map(ASKED.map((mark, i) => [mark, i]));

const upTo = (value: number): number => (1 << (value + 1)) - 1;

export const storyBytes = (valueOf: (mark: number) => number): number[] =>
    ASKED.flatMap(mark => {
        const row = upTo(valueOf(mark));
        return [row & 0xff, row >> 8];
    });

/** Holds from the moment a mark is this high. */
export function atLeast(mark: number, value: number): Condition {
    const place = PLACE.get(mark);
    guard(place !== undefined, () => `mark ${mark} isn't sent`);
    guard(value >= 1 && value <= MOST, () => `mark ${mark} is never ${value}`);
    const index = (place ?? 0) * BYTES_A_MARK + (value >> 3);
    return { bit: { set: STORY_SET, index, mask: 1 << (value & 7) } };
}

/** A stretch of a mark's values, both ends in it. */
export interface Stretch {
    readonly mark: number;
    readonly least: number;
    readonly most: number;
}

export function within({ mark, least, most }: Stretch): Condition {
    const ends = [
        ...(least > 0 ? [atLeast(mark, least)] : []),
        ...(most < MOST ? [{ not: atLeast(mark, most + 1) }] : []),
    ];
    return ends.length === 1 && ends[0] ? ends[0] : { all: ends };
}

export const from = (mark: number, least: number): Stretch => ({ mark, least, most: MOST });

/** So far into the visit to the castle. Its mark stands at 14 from the first look at Northtown until the invitation
 * sets it back (events 1608 and 1297), and never comes back to 14: a plain `from` would hold too early. */
export const asGuest = (least: number): Stretch => ({ mark: 0x34, least, most: 13 });
