import type { ReferenceEntry } from '@mabelguide/sdk';
import { personCounter } from './source.js';

/*
 * The PSI each of them learns: what it does, in our own words, and from which level on. The levels
 * are the cartridge's (cartridge.test.ts); what a story scene teaches has none.
 */

export const STRENGTHS = ['α', 'β', 'γ', 'Σ', 'Ω'] as const;
export type Strength = (typeof STRENGTHS)[number];
export type Learns = readonly [strength: Strength, level: number];

interface Psi {
    readonly id: string;
    readonly name: string;
    /** the game's number for its name */
    readonly number: number;
    /** the list it is in */
    readonly list: 'Offense' | 'Recover' | 'Assist';
    readonly text: string;
    /** by the number of who learns it */
    readonly learnt: Readonly<Partial<Record<1 | 2 | 4, readonly Learns[]>>>;
}

export const PSI: readonly Psi[] = [
    {
        id: 'own',
        name: 'The PSI you named',
        number: 1,
        list: 'Offense',
        text: 'Hits every enemy, and nothing shrugs it off for its kind. The one to keep PP for.',
        learnt: {
            1: [
                ['α', 8],
                ['β', 22],
                ['γ', 49],
                ['Ω', 75],
            ],
        },
    },
    {
        id: 'fire',
        name: 'PSI Fire',
        number: 2,
        list: 'Offense',
        text: 'Burns a whole row of enemies at once.',
        learnt: {
            2: [
                ['α', 3],
                ['β', 19],
                ['γ', 37],
                ['Ω', 64],
            ],
        },
    },
    {
        id: 'freeze',
        name: 'PSI Freeze',
        number: 3,
        list: 'Offense',
        text: 'The hardest hit on one enemy, and now and then it can’t move afterwards.',
        learnt: {
            2: [
                ['α', 1],
                ['β', 11],
                ['γ', 31],
                ['Ω', 46],
            ],
            4: [
                ['α', 1],
                ['β', 1],
                ['γ', 33],
            ],
        },
    },
    {
        id: 'thunder',
        name: 'PSI Thunder',
        number: 4,
        list: 'Offense',
        text: 'Strikes at random and can miss, most of all with few enemies left. It breaks a shield against PSI.',
        learnt: {
            2: [
                ['α', 8],
                ['β', 25],
                ['γ', 57],
            ],
            4: [
                ['α', 1],
                ['β', 1],
                ['γ', 41],
                ['Ω', 55],
            ],
        },
    },
    {
        id: 'flash',
        name: 'PSI Flash',
        number: 5,
        list: 'Offense',
        text: 'Does no harm: it sets enemies crying, makes them strange or numb, and the stronger ones can end them outright.',
        learnt: {
            1: [
                ['α', 18],
                ['β', 38],
                ['γ', 61],
                ['Ω', 67],
            ],
        },
    },
    {
        id: 'lifeup',
        name: 'Lifeup',
        number: 7,
        list: 'Recover',
        text: 'Gives one of you HP back; Ω all of you.',
        learnt: {
            1: [
                ['α', 2],
                ['β', 20],
                ['γ', 39],
                ['Ω', 70],
            ],
            4: [
                ['α', 1],
                ['β', 1],
                ['γ', 46],
            ],
        },
    },
    {
        id: 'healing',
        name: 'Healing',
        number: 8,
        list: 'Recover',
        text: 'Takes away what ails one of you. α a cold, sunstroke and sleep; β poison, sickness, crying and strangeness too; γ being numb or diamond, and it may raise who has fallen; Ω always does.',
        learnt: {
            1: [
                ['α', 10],
                ['β', 24],
                ['γ', 53],
            ],
            4: [
                ['α', 1],
                ['β', 1],
                ['γ', 36],
                ['Ω', 52],
            ],
        },
    },
    {
        id: 'shield',
        name: 'Shield',
        number: 9,
        list: 'Assist',
        text: 'Halves blows for a few hits; β also gives half of each back. Σ and Ω do the same for all of you.',
        learnt: {
            1: [
                ['α', 12],
                ['β', 34],
            ],
            4: [
                ['α', 14],
                ['Σ', 15],
                ['β', 16],
                ['Ω', 51],
            ],
        },
    },
    {
        id: 'psi-shield',
        name: 'PSI Shield',
        number: 10,
        list: 'Assist',
        text: 'Stops PSI for a few hits; β throws it back. Σ and Ω do the same for all of you.',
        learnt: {
            2: [
                ['α', 6],
                ['Σ', 27],
                ['β', 51],
                ['Ω', 60],
            ],
        },
    },
    {
        id: 'offense-up',
        name: 'Offense up',
        number: 11,
        list: 'Assist',
        text: 'One of you hits harder; Ω all of you.',
        learnt: {
            2: [
                ['α', 21],
                ['Ω', 40],
            ],
        },
    },
    {
        id: 'defense-down',
        name: 'Defense down',
        number: 12,
        list: 'Assist',
        text: 'Your blows hurt one enemy more; Ω all of them.',
        learnt: {
            2: [
                ['α', 29],
                ['Ω', 54],
            ],
        },
    },
    {
        id: 'hypnosis',
        name: 'Hypnosis',
        number: 13,
        list: 'Assist',
        text: 'Sends one enemy to sleep; Ω all of them.',
        learnt: {
            1: [
                ['α', 4],
                ['Ω', 27],
            ],
        },
    },
    {
        id: 'magnet',
        name: 'PSI Magnet',
        number: 14,
        list: 'Recover',
        text: 'Takes PP from one enemy for yourself, and costs none; Ω from all of them. Use it in easy fights.',
        learnt: {
            2: [
                ['α', 15],
                ['Ω', 24],
            ],
            4: [
                ['α', 21],
                ['Ω', 27],
            ],
        },
    },
    {
        id: 'paralysis',
        name: 'Paralysis',
        number: 15,
        list: 'Assist',
        text: 'Holds one enemy’s body, so it can only use PSI; Ω all of them. Strong on some bosses.',
        learnt: {
            1: [
                ['α', 14],
                ['Ω', 29],
            ],
        },
    },
    {
        id: 'brainshock',
        name: 'Brainshock',
        number: 16,
        list: 'Assist',
        text: 'Makes one enemy strange, so it may hit its own side; Ω all of them.',
        learnt: {
            4: [
                ['α', 24],
                ['Ω', 44],
            ],
        },
    },
];

const LEARNERS = [
    { who: 1, name: 'Ness' },
    { who: 2, name: 'Paula' },
    { who: 4, name: 'Poo' },
] as const;

const levelled = ([strength, level]: Learns): string =>
    level === 1 ? strength : `${strength} at level ${level}`;

/** An entry for each PSI of each of them, told once their level has it. */
export const PSI_ENTRIES: readonly ReferenceEntry[] = LEARNERS.flatMap(({ who, name }) =>
    PSI.flatMap((psi): ReferenceEntry[] => {
        const learnt = psi.learnt[who];
        const [first] = learnt ?? [];
        if (!learnt || !first) return [];
        return [
            {
                id: `psi-${name.toLowerCase()}-${psi.id}`,
                title: `${psi.name} (${name})`,
                summary: psi.text,
                rows: [
                    { label: 'Buttons', detail: `In a fight: A on PSI, then ${psi.list}` },
                    { label: 'Learnt', detail: learnt.map(levelled).join(', ') },
                ],
                revealWhen: { counter: personCounter(who, 'level'), gte: first[1] },
            },
        ];
    }),
);
