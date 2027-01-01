import type { Condition } from '@mabelguide/sdk';
import { happened } from './marks.js';

/*
 * Who or what gives all of them their HP and PP back for nothing, each time he asks, by the game's own numbers, and when it
 * does. Numbers only: the cartridge test holds each to its script, at every point of the story, and that nobody is left out.
 */

const made = (...marks: readonly number[]): Condition[] => marks.map(happened);
const notMade = (...marks: readonly number[]): Condition[] =>
    marks.map(mark => ({ not: happened(mark) }));

/* for as long as they are there at all */
const ALWAYS = [
    612, 622, 625, 631, 710, 712, 752, 1092, 1200, 1204, 1207, 1209, 1210, 1228, 1251, 1274, 1310,
    1318, 1342,
];

/* the girl is home again, and it isn't all over yet */
const PARENTS: Condition = { all: [...made(85), ...notMade(73)] };

const AT_TIMES: ReadonlyArray<readonly [number, Condition]> = [
    /* his mother: once he has set out, but not while the telephone rings, nor on the day she sends him off */
    [14, { all: [...made(94), ...notMade(95, 73), { any: [...notMade(514), ...made(632)] }] }],
    [146, happened(64)],
    [213, { all: [...made(84, 85), ...notMade(73, 776)] }],
    [217, PARENTS],
    [321, PARENTS],
    [1089, { all: [...made(16), ...notMade(73)] }],
    /* the top of the tower: not while the tower walks with him */
    [1196, { any: [...made(218), ...notMade(151)] }],
];

/** By somebody's number: when they do; null for always. */
export const RESTS: ReadonlyMap<number, Condition | null> = new Map([
    ...ALWAYS.map(id => [id, null] as const),
    ...AT_TIMES,
]);

export const REST_LABEL = 'A place to rest';
export const REST_WORDS = 'All of you get your HP and PP back here, for nothing.';
