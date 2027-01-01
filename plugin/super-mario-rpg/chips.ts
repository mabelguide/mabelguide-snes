import type { Catalogue, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { onStep, placeOfStep } from './guide.js';
import { happened } from './marks.js';
import { floorWith, MENUS } from './places.js';
import { STANDS } from './shops.js';
import { overStep, SIDES } from './side-quests.js';
import { AGAINST, FIGHTING } from './source.js';
import { stepWith, type Step } from './steps.js';

/* The questions Chat offers, each only while it fits. None names what he hasn't met: a name comes from what Chat is told. */

type Chip = Catalogue['chips'][number];

const GAME = 'In Super Mario RPG (the Super Nintendo game)';
const LITTLE_FP = 4;
const FROG_COINS = 5;
const COINS = 20;

const IN_PLAY: Condition = { not: { at: MENUS } };
const IN_FIGHT: Condition = { all: [IN_PLAY, { flag: FIGHTING }] };
const walking = (...more: readonly Condition[]): Condition => ({
    all: [IN_PLAY, { not: { flag: FIGHTING } }, ...more],
});
const IN_BIG_FIGHT: Condition = { counter: AGAINST, gte: 1 };

/* where somebody sells, while they do */
const WHERE_SOLD: Condition = {
    any: STANDS.filter(({ isInn }) => !isInn).map(({ id, room, isOpen }) => {
        const at: Condition = { at: need(floorWith(room), id).place.id };
        return isOpen ? { all: [at, isOpen] } : at;
    }),
};
/* where a side quest is that the next part of the story closes */
const CAN_BE_MISSED: Condition = {
    any: SIDES.flatMap(({ id, room, from, done, lostWith }): Condition[] => {
        if (!lostWith) return [];
        const at = { at: need(floorWith(room), id).place.id };
        return [{ all: [at, overStep(from), { not: happened(done) }, { not: overStep(lostWith) }] }];
    }),
};

/* where players get stuck: asked on that step alone, and in its place */
const STUCK: ReadonlyArray<readonly [step: Step['id'], label: string, asks: string]> = [
    [
        'step-maze',
        'Which way do I turn in the forest?',
        'I am in the forest where the ways part and look alike. How do I know which way to take, and what is worth a detour?',
    ],
    [
        'step-tower',
        'How do I hide behind the curtains?',
        'I am on my way up the tower. How do I get through the game with the curtains, and what happens if I am found?',
    ],
    [
        'step-chapel',
        'What do I do in the chapel?',
        'I am at the chapel. Where are the things that were lost there, and why does it matter to be quick?',
    ],
    [
        'step-password',
        'Help me with the six letters',
        'I need the word of six letters in the ship. Give me one more hint about it first, and the word only if I ask again.',
    ],
    [
        'step-doors',
        'Which of the six doors should I take?',
        'I have to get through four of six doors: two are fights, two are jumps and two are riddles. Which suit whom I have with me, and what is the prize of each?',
    ],
];

export const CHIPS: readonly Chip[] = [
    {
        id: 'boss',
        label: 'How do I win this fight?',
        prompt: `${GAME} I am in one of the big fights. What hurts the one before me, what does it do that I must be ready for, and what do I do first? Go by who is with me, what we carry and the FP we have left.`,
        when: { all: [IN_FIGHT, IN_BIG_FIGHT] },
    },
    {
        id: 'fight',
        label: 'What works on these?',
        prompt: `${GAME} I am in a fight. What is each of those before me weak to, and which of them should go first?`,
        when: { all: [IN_FIGHT, { not: IN_BIG_FIGHT }] },
    },
    {
        id: 'presses',
        label: 'When do I press again?',
        prompt: `${GAME} I keep missing the timed presses. When do I press for the weapon each of us has on, and for our special moves?`,
        when: IN_FIGHT,
    },
    ...STUCK.map(
        ([step, label, asks]): Chip => ({
            id: `at-${step.slice('step-'.length)}`,
            label,
            prompt: `${GAME} ${asks}`,
            when: walking(onStep(step), { at: placeOfStep(stepWith(step)) }),
        }),
    ),
    {
        id: 'missed',
        label: 'What should I do before I go on?',
        prompt: `${GAME} I am in {location}. Which things near here are lost for good once the story goes on, and which of them have I not done yet?`,
        when: walking(CAN_BE_MISSED),
    },
    {
        id: 'fp',
        label: 'How do I get FP back?',
        prompt: `${GAME} I have {counter:fp} of {counter:maxFp} FP. Do we carry something that helps, and where near {location} can we sleep or buy it?`,
        when: walking({ counter: 'fp', lte: LITTLE_FP }, { counter: 'maxFp', gte: LITTLE_FP * 2 }),
    },
    {
        id: 'buy',
        label: 'What is worth buying here?',
        prompt: `${GAME} I have {counter:coins} coins. What that is sold in {location} is better than what each of us wears now?`,
        when: walking(WHERE_SOLD, { counter: 'coins', gte: COINS }),
    },
    {
        id: 'frog-coins',
        label: 'What should I spend Frog Coins on?',
        prompt: `${GAME} I have {counter:frogCoins} Frog Coins. What is most worth them, by where I am in the story?`,
        when: walking(overStep('step-sage'), { counter: 'frogCoins', gte: FROG_COINS }),
    },
    {
        id: 'bonus',
        label: 'Which bonus do I take at the next level?',
        prompt: `${GAME} which of the three bonuses should each of us take at our next level, and why?`,
        when: walking({ counter: 'levelStep', gte: 1 }),
    },
];
