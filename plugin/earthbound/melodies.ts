import type { Condition } from '@mabelguide/sdk';
import { happened } from './marks.js';

/* The eight melodies, in the game's own order: where each is heard, and from when it is told of. */

interface Melody {
    readonly title: string;
    readonly place: `place-${number}`;
    /** the mark from which the story has come near it: one the game never clears again */
    readonly from: number;
    readonly where: string;
}

export const MELODIES: readonly Melody[] = [
    {
        title: 'Giant Step',
        place: 'place-8',
        from: 80,
        where: 'Onett: through the shack in the north and up the cave',
    },
    {
        title: 'Lilliput Steps',
        place: 'place-52',
        from: 13,
        where: 'Happy Happy Village: a cave at its edge',
    },
    {
        title: 'Rainy Circle',
        place: 'place-105',
        from: 14,
        where: 'Winters: a cave south of the dungeon somebody is proud of',
    },
    {
        title: 'Milky Well',
        place: 'place-53',
        from: 71,
        where: 'Saturn Valley: the cave beside it',
    },
    {
        title: 'Magnet Hill',
        place: 'place-32',
        /* the writing read: the telephone's own mark goes once it is answered */
        from: 343,
        where: 'Fourside: under the museum and through the sewers',
    },
    {
        title: 'Pink Cloud',
        place: 'place-75',
        from: 186,
        where: 'Dalaam: the cave of the stone rabbits',
    },
    {
        title: 'Lumine Hall',
        place: 'place-210',
        from: 153,
        where: 'Beyond the village of the shy, under the lifted stone',
    },
    {
        title: 'Fire Spring',
        place: 'place-211',
        /* the melody before it, which the way down lies behind */
        from: 188,
        where: 'The Lost Underworld: up the mountain of fire',
    },
];

/* the save's mark for the first, and the others after it in the same order */
const FIRST_HEARD = 182;
export const isHeard = (i: number): Condition => happened(FIRST_HEARD + i);

/* and for what guards each, in the same order */
const FIRST_BEATEN = 190;
/** What guards it is beaten, or it couldn't have been heard. */
export const isUnguarded = (i: number): Condition => ({
    any: [happened(FIRST_BEATEN + i), isHeard(i)],
});

/** Told of once the story has come near it, or once it is heard. */
export const isTold = ({ from }: Melody, i: number): Condition => ({
    any: [happened(from), isHeard(i)],
});

export const ALL_HEARD: Condition = { all: MELODIES.map((_, i) => isHeard(i)) };
