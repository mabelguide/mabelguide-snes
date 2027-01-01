import type { Condition, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { happened } from './marks.js';
import { PSI_ENTRIES } from './psi.js';
import { personCounter } from './source.js';

/* What each of them can do, with the buttons for it, told once somebody with him can. */

interface Move {
    readonly id: string;
    readonly title: string;
    readonly who?: string;
    readonly text: string;
    /** what to press, as it is drawn above the text */
    readonly sequence: readonly string[];
    readonly when?: Condition;
}

const withHim = (who: number): Condition => ({ counter: personCounter(who, 'level'), gte: 1 });

const MOVES_KNOWN: readonly Move[] = [
    {
        id: 'look',
        title: 'Talk or look, in one press',
        text: 'Talks to whoever is before you, opens a present and reads a sign, with no menu between.',
        sequence: ['L'],
    },
    {
        id: 'behind',
        title: 'Walk into its back',
        text: 'An enemy touched from behind loses its first turn. Wait for it to turn round, or let it run past.',
        sequence: ['D-pad'],
    },
    {
        id: 'auto',
        title: 'Auto Fight',
        text: 'Everybody chooses by themselves, and heals with PSI when somebody is low. For fights you can’t lose.',
        sequence: ['In a fight:', 'A on Auto Fight,', 'B to stop it'],
    },
    {
        id: 'defend',
        title: 'Defend',
        text: 'Halves what hits you until your next turn. The thing to choose while somebody else heals.',
        sequence: ['In a fight:', 'A on Defend'],
    },
    {
        id: 'run',
        title: 'Run Away',
        text: 'Takes a turn and may fail. It goes best when you are quicker than they are, and never in a fight of the story’s.',
        sequence: ['In a fight:', 'A on Run Away'],
    },
    {
        id: 'bicycle',
        title: 'The Bicycle',
        text: 'Twice as quick, as long as you are alone. R rings, A or L gets you off, and you must be off to speak to anybody.',
        sequence: ['A, Goods, the Bicycle, Use'],
        when: happened(81),
    },
    {
        id: 'pray',
        title: 'Pray',
        who: 'Paula',
        text: 'Costs nothing and nobody knows what comes of it: mostly something good for all of you, now and then something bad.',
        sequence: ['In a fight:', 'A on Pray'],
        when: withHim(2),
    },
    {
        id: 'spy',
        title: 'Spy',
        who: 'Jeff',
        text: 'Says how strong an enemy is and what it is weak to, and takes the present it carries while there is room in a bag.',
        sequence: ['In a fight:', 'A on Spy'],
        when: withHim(3),
    },
    {
        id: 'mend',
        title: 'Mend broken things',
        who: 'Jeff',
        text: 'Carry something broken among his things and sleep at a hotel: once he is clever enough, he has mended it by morning.',
        sequence: ['Sleep at a hotel'],
        when: withHim(3),
    },
    {
        id: 'mirror',
        title: 'Mirror',
        who: 'Poo',
        text: 'Takes the shape of an enemy, with all it can do, for a while.',
        sequence: ['In a fight:', 'A on Mirror'],
        when: withHim(4),
    },
    {
        id: 'teleport',
        title: 'Teleport',
        who: 'Ness',
        text: 'Back to any town you have been to. Steer with the D-pad. You need a clear run: bump into something and you are all black with soot.',
        sequence: ['A, PSI, Teleport, then a town'],
        when: happened(275),
    },
    {
        id: 'starstorm',
        title: 'PSI Starstorm',
        who: 'Poo',
        text: 'Stars on every enemy at once. His teacher gives it, no level does.',
        sequence: ['In a fight:', 'A on PSI,', 'then Offense'],
        when: happened(276),
    },
];

export const MOVES: ReferenceSection = {
    id: 'moves',
    title: 'Moves',
    entries: [
        ...MOVES_KNOWN.map(({ id, title, who, text, sequence, when }): ReferenceEntry => ({
            id: `move-${id}`,
            title,
            ...(who ? { badge: who } : {}),
            summary: text,
            sequence: [...sequence],
            ...(when ? { revealWhen: when } : {}),
        })),
        ...PSI_ENTRIES,
    ],
};
