import type { ReferenceSection } from '@mabelguide/sdk';
import { MEMBERS, withHim } from './members.js';

/*
 * The special moves and how to press for each, in our own words. What one costs and what the game
 * says of it is built from the player's cartridge (lists.ts). A member's are there once he joins.
 */

export interface Move {
    /** the game's own number */
    readonly number: number;
    readonly name: string;
    /** none for one he knows from the start */
    readonly level?: number;
    readonly press: string;
}

const ONCE_HEALS = 'Press as the healing ends';

/** By member, as the game numbers them. */
export const MOVES_OF: ReadonlyArray<readonly Move[]> = [
    [
        { number: 0, name: 'Jump', press: 'Press just before he lands' },
        { number: 1, name: 'Fire Orb', level: 3, press: 'Press again and again, fast' },
        {
            number: 2,
            name: 'Super Jump',
            level: 6,
            press: 'Press just before each landing: he jumps until you miss',
        },
        { number: 3, name: 'Super Flame', level: 10, press: 'Press again and again, fast' },
        {
            number: 4,
            name: 'Ultra Jump',
            level: 14,
            press: 'Press just before each landing. It goes from enemy to enemy',
        },
        { number: 5, name: 'Ultra Flame', level: 18, press: 'Press again and again, fast' },
    ],
    [
        { number: 6, name: 'Therapy', press: ONCE_HEALS },
        { number: 7, name: 'Group Hug', press: ONCE_HEALS },
        {
            number: 8,
            name: 'Sleepy Time',
            level: 11,
            press: 'Turn the control pad round and round, and it reaches them all',
        },
        {
            number: 9,
            name: 'Come Back',
            level: 13,
            press: 'Press as the star lands: whoever fell gets up with all HP, not half',
        },
        {
            number: 10,
            name: 'Mute',
            level: 15,
            press: 'Turn the control pad round and round, and it reaches them all',
        },
        { number: 11, name: 'Psych Bomb', level: 18, press: 'Press again and again, fast' },
    ],
    [
        { number: 12, name: 'Terrorize', press: 'Turn the control pad round and round' },
        {
            number: 13,
            name: 'Poison Gas',
            level: 12,
            press: 'Turn the control pad round and round',
        },
        { number: 14, name: 'Crusher', level: 15, press: 'Press just before the rock comes up' },
        { number: 15, name: 'Bowser Crush', level: 18, press: 'Press again and again, fast' },
    ],
    [
        {
            number: 16,
            name: 'Geno Beam',
            press: 'Hold Y, and let go when the stars are full. Too long and all of it is lost',
        },
        {
            number: 17,
            name: 'Geno Boost',
            level: 8,
            press: 'Press as the arrows end, and it raises defence too',
        },
        {
            number: 18,
            name: 'Geno Whirl',
            level: 11,
            press: 'Press as the disc reaches the enemy: 9,999, but for the strongest bosses',
        },
        { number: 19, name: 'Geno Blast', level: 14, press: 'Hold Y and let go, as for the beam' },
        { number: 20, name: 'Geno Flash', level: 17, press: 'Hold Y and let go, as for the beam' },
    ],
    [
        { number: 21, name: 'Thunderbolt', press: 'Press as the bolt ends' },
        { number: 22, name: 'HP Rain', level: 3, press: 'Press as the rain ends' },
        {
            number: 23,
            name: 'Psychopath',
            level: 6,
            press: 'Press as it opens: it shows HP, and then a thought too',
        },
        { number: 24, name: 'Shocker', level: 10, press: 'Press as the bolt ends' },
        { number: 25, name: 'Snowy', level: 14, press: 'Turn the control pad round and round' },
        {
            number: 26,
            name: 'Star Rain',
            level: 18,
            press: 'Press at each landing: the star comes down until you miss',
        },
    ],
];

export const MOVES: ReferenceSection = {
    id: 'special-moves',
    title: 'Special Moves',
    intro: 'What to press for each, and the level it is learned at. Whoever joins later is here from then on.',
    defaultOpen: false,
    entries: MEMBERS.flatMap((name, who) => {
        const moves = MOVES_OF[who] ?? [];
        return [
            {
                id: `moves-${who}`,
                title: `What ${name} Can Do`,
                revealWhen: { counter: withHim(who), gte: 1 },
                rows: moves.map(({ name: move, level, press }) => ({
                    label: level === undefined ? move : `${move} (level ${level})`,
                    detail: press,
                })),
            },
        ];
    }),
};
