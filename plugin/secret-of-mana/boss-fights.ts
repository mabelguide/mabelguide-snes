import type { Condition } from '@mabelguide/sdk';
import { from, within, type Stretch } from './marks.js';

/*
 * Where each boss waits, and the mark of the save that says the fight is behind them. Read off the lists of who stands
 * on a map and the event each sets off at his end; `boss-fights.test.ts` goes from here to them and back.
 */

export interface Fight {
    readonly kind: number;
    readonly place: string;
    readonly map: number;
    /** once he is beaten, and never before */
    readonly past: Stretch;
    /** a second place, later in the story */
    readonly again?: string;
    /** He stands on no map: this one turns into him. */
    readonly isFrom?: number;
}

const fight = (
    kind: number,
    [place, map]: readonly [place: string, map: number],
    [mark, least]: readonly [mark: number, least: number],
): Fight => ({ kind, place, map, past: from(mark, least) });

/** In the order of the story. */
export const FIGHTS: readonly Fight[] = [
    fight(87, ['potos', 260], [0x10, 7]),
    fight(89, ['dwarf-village', 290], [0x14, 4]),
    fight(91, ['witchs-castle', 310], [0x17, 6]),
    { ...fight(113, ['underground-cave', 277], [0xa9, 1]), again: 'ice-castle' },
    { ...fight(122, ['underground-cave', 277], [0xa9, 1]), again: 'ice-castle', isFrom: 113 },
    fight(116, ['underground-palace', 495], [0x18, 6]),
    fight(88, ['pandora-ruins', 166], [0x1a, 7]),
    fight(101, ['iron-ship', 317], [0x1b, 4]),
    fight(92, ['water-palace', 143], [0x1e, 5]),
    fight(93, ['sprite-village', 60], [0x21, 3]),
    fight(105, ['matango-cave', 325], [0x24, 5]),
    fight(96, ['desert', 340], [0x28, 12]),
    fight(104, ['frosty-forest', 79], [0x26, 2]),
    fight(94, ['ice-castle', 364], [0x26, 4]),
    fight(90, ['fire-palace', 347], [0x2c, 3]),
    fight(97, ['northtown-ruins', 407], [0x2d, 4]),
    fight(98, ['northtown-ruins', 408], [0x2d, 8]),
    /* the mark stands at 14 from the first look at Northtown until they are asked to the castle */
    { ...fight(99, ['empire-castle', 377], [0x34, 4]), past: { mark: 0x34, least: 4, most: 13 } },
    fight(100, ['empire-castle', 100], [0x35, 6]),
    fight(106, ['dark-palace', 489], [0xad, 1]),
    fight(107, ['gold-tower', 111], [0x37, 2]),
    fight(102, ['gold-tower', 119], [0x37, 5]),
    fight(95, ['tree-palace', 430], [0x44, 2]),
    fight(109, ['lost-continent', 434], [0x40, 3]),
    fight(112, ['lost-continent', 46], [0x47, 3]),
    fight(111, ['tree-palace', 418], [0x44, 6]),
    fight(114, ['tree-palace', 237], [0x44, 10]),
    fight(110, ['tree-palace', 238], [0x45, 2]),
    fight(123, ['pure-land', 204], [0x46, 1]),
    fight(115, ['pure-land', 230], [0x46, 2]),
    fight(118, ['pure-land', 213], [0x46, 3]),
    fight(117, ['pure-land', 231], [0x46, 4]),
    fight(125, ['pure-land', 226], [0x46, 5]),
    fight(119, ['pure-land', 232], [0x46, 6]),
    fight(120, ['mana-fortress', 244], [0x4e, 2]),
    fight(124, ['mana-fortress', 488], [0x4e, 4]),
    fight(121, ['mana-fortress', 245], [0x4e, 7]),
    fight(127, ['mana-fortress', 253], [0x4e, 9]),
];

/** Whoever comes into a boss's fight and is none: the two that grow out of the ground have the same arms. */
export const COMES_WITH: readonly {
    readonly helper: number;
    readonly bosses: readonly number[];
}[] = [
    { helper: 103, bosses: [89, 104] },
    { helper: 108, bosses: [88] },
    { helper: 126, bosses: [97] },
];

/** A row of bits in the state: which bosses they are fighting now, by kind from the first. */
export const FIGHT_SET = 'fight';
const FIRST = 87;
const LAST = 127;
const FIGHT_BYTES = Math.ceil((LAST - FIRST + 1) / 8);

/** Every byte is always there: a set left out would read as not known. */
export const fightBytes = (kinds: readonly number[]): number[] =>
    Array.from({ length: FIGHT_BYTES }, (_, index) =>
        kinds
            .map(kind => kind - FIRST)
            .filter(bit => bit >> 3 === index)
            .reduce((row, bit) => row | (1 << (bit & 7)), 0),
    );
const isFought = (kind: number): Condition => {
    const bit = kind - FIRST;
    return { bit: { set: FIGHT_SET, index: bit >> 3, mask: 1 << (bit & 7) } };
};

/**
 * Nobody is told of before the fight is on, not even in his room: from the first blow that lands, and ever after.
 */
export function metWhen(kind: number): Condition {
    const bosses = COMES_WITH.find(({ helper }) => helper === kind)?.bosses ?? [kind];
    return {
        any: [
            isFought(kind),
            ...FIGHTS.filter(one => bosses.includes(one.kind)).map(({ past }) => within(past)),
        ],
    };
}

const placesOf = ({ place, again }: Fight): string[] =>
    again === undefined ? [place] : [place, again];

/** Every boss, each followed by whoever first comes with them: where they are met. */
export const FOUGHT: ReadonlyMap<number, readonly string[]> = new Map(
    FIGHTS.flatMap((one): (readonly [number, readonly string[]])[] => [
        [one.kind, placesOf(one)],
        ...COMES_WITH.filter(({ bosses }) => bosses[0] === one.kind).map(
            ({ helper, bosses }) =>
                [
                    helper,
                    FIGHTS.filter(({ kind }) => bosses.includes(kind)).flatMap(placesOf),
                ] as const,
        ),
    ]),
);

/** What no number of his tells, from how the game moves each, in our words. */
export const TRICKS: ReadonlyMap<number, string> = new Map([
    [
        88,
        'Once both its eyes are beaten the wall moves down on you, and it crushes all three when it arrives. It can bring an eye back.',
    ],
    [97, 'Once both its eyes are beaten it attacks by itself. It can bring an eye back.'],
    [
        106,
        'It changes its element as you fight, and its color with it: magic that did much a moment ago may do little. It shrinks as it loses HP.',
    ],
    [
        113,
        'Badly hurt, it turns into something larger with all its HP back, so don’t spend everything on it.',
    ],
    [124, 'It grows as it loses HP, so keep your distance near the end.'],
    [
        127,
        'Nobody has a higher defense. Have the girl and the sprite cast Mana Magic on the sword in the Hero’s hand, and strike when it comes down in front of you.',
    ],
]);
/** Met before the spirit whose magic would hurt them twice as much, in our order of the story. */
export const BEFORE_THE_SPIRIT: readonly number[] = [87, 91, 113, 122, 92, 97, 126, 98];
/** One whose element isn't what his record says for long. */
export const CHANGES_ELEMENT = 106;
