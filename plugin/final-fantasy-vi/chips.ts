import type { Catalogue, Condition } from '@mabelguide/sdk';
import { FIRST_ESPERS, happened, isFought } from './flags.js';
import { onStep } from './guide.js';
import { BETS_OPEN, IN_A_SHOP } from './item-guide.js';
import { MENUS } from './places.js';
import { LEVEL_COUNTERS } from './source.js';
import { CHAPTERS } from './steps.js';
import { isIn, NOT_FIGHTING } from './stuck.js';

/* The questions Chat offers, each only while it is one to ask: whom he fights, a spot where players get stuck,
 * the shop he stands in. None names what he hasn't met. */

type Chip = Catalogue['chips'][number];

const GAME = 'In Final Fantasy VI';
/* in a fight only the fight is asked about */
const IN_PLAY: Condition = { all: [{ not: { at: MENUS } }, NOT_FIGHTING] };
/* the Colosseum's hall, where bets are made */
const ARENA = 'map-413-16-0';
const POOR = 1000;

/* while it stands there: a name he can read on the game's own screen */
const FIGHT_CHIPS: readonly Chip[] = CHAPTERS.flatMap(({ steps }) =>
    steps.flatMap(({ id, fights = [] }) =>
        fights
            .flatMap(({ name, foes = [], called = [[name, foes]] }) => called)
            .filter(([, foes]) => foes.length > 0)
            .map(
                ([name, foes], i): Chip => ({
                    id: `beat-${id.slice('step-'.length)}-${i + 1}`,
                    label: `How do I beat ${name}?`,
                    prompt: `${GAME} I am fighting ${name}. What hurts it, and what must I not do? Go by who is with me and what we carry.`,
                    when: { all: [{ ref: onStep(id) }, { any: foes.map(isFought) }] },
                }),
            ),
    ),
);

/* where players get stuck, or can't come back: asked only at that very moment */
const STUCK_CHIPS: ReadonlyArray<
    readonly [id: string, moment: string, label: string, asks: string]
> = [
    [
        'stand',
        'stand',
        'How do I split my three parties?',
        'I have to hold the cave with three parties. Who should go with whom, and where should each of them stand?',
    ],
    [
        'town-clothes',
        'town-clothes',
        'How do I get past the people in here?',
        'I am in the occupied harbour town and somebody always stands in my way. What do I need to get past them, and where do I get it?',
    ],
    [
        'aria',
        'aria',
        'Which lines do I sing?',
        'I have to sing on stage in the opera house. Which line do I choose each time, and what do I do after the last one?',
    ],
    [
        'dinner-soldiers',
        'dinner-soldiers',
        'Which soldiers should I speak to?',
        'I have four minutes before dinner to speak to soldiers. Where are they, what does each one count for, and should I fight those who want to?',
    ],
    [
        'dinner',
        'dinner-table',
        'What should I say at dinner?',
        'I am at dinner with the Emperor. Which answers please him most, and what do I get for it at the end?',
    ],
    [
        'fly-up',
        'fly-up',
        'What will I miss if I fly up now?',
        'I am about to fly up. Which things and places are lost for good once I have gone, and which of them have I not done yet?',
    ],
    [
        'edge',
        'edge-clock',
        'Do I jump, or wait?',
        'The clock runs and I have to get back to the ship. Should I jump as soon as I am at the edge?',
    ],
    [
        'others',
        'others',
        'Whom should I look for first?',
        'I can fly wherever I like. Which of my friends should I look for first, by where I am and how strong we are, and what makes each easy or hard to get back?',
    ],
    /* before he goes in: the game asks for the three parties on the way */
    [
        'share',
        'others',
        'How do I share people among three parties?',
        'Three parties have to go into the tower in the middle together. By who is with me, who should go with whom, and what should each party wear and know?',
    ],
    [
        'three-ways',
        'three-ways',
        'One party is stuck. What now?',
        'I lead three parties through the tower, and the one I lead now can’t go on from {location}. Which party has to stand where to open the way?',
    ],
];

export const CHIPS: Chip[] = [
    ...FIGHT_CHIPS,
    ...STUCK_CHIPS.map(
        ([id, moment, label, asks]): Chip => ({
            id: `at-${id}`,
            label,
            prompt: `${GAME} ${asks}`,
            when: { all: [isIn(moment), NOT_FIGHTING] },
        }),
    ),
    {
        id: 'shop',
        label: 'Is anything in here better than what we wear?',
        prompt: `${GAME} I am in a shop in {location} with {counter:gil} GP. Which of the things it sells are better than what my party wears now, and which one should I buy first?`,
        when: { all: [IN_A_SHOP, { counter: 'gil', gte: 1 }] },
    },
    {
        id: 'bets',
        label: 'Which bet is worth making?',
        prompt: `${GAME} I am at the Colosseum. Which of the things I carry would win me something better, and whom should I send in to fight for it?`,
        when: { all: [{ ref: BETS_OPEN }, { at: ARENA }] },
    },
    {
        id: 'strong-enough',
        label: 'Are we strong enough to go on?',
        prompt: `${GAME} whoever leads my party is at level {counter:${LEVEL_COUNTERS.level}}. Is that enough for the next part of the story, and if not, where near {location} do we gain levels quickest?`,
        when: { all: [IN_PLAY, { counter: LEVEL_COUNTERS.level, gte: 1 }] },
    },
    {
        id: 'espers',
        label: 'Who should wear which esper?',
        prompt: `${GAME} I have some espers. Who of my party should wear which one now, by the spells each still lacks and what it adds as they gain a level?`,
        when: { all: [IN_PLAY, happened(FIRST_ESPERS)] },
    },
    {
        id: 'money',
        label: 'How do I get GP quickly?',
        prompt: `${GAME} I have only {counter:gil} GP. Where near {location} can I make some quickly, and what that I carry can I sell without missing it later?`,
        when: { all: [IN_PLAY, { counter: 'gil', lte: POOR }] },
    },
];
