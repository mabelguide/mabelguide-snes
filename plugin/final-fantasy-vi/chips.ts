import type { Catalogue, Condition } from '@mabelguide/sdk';
import { FIRST_ESPERS, happened, isFought } from './flags.js';
import { onStep } from './guide.js';
import { BETS_OPEN } from './item-guide.js';
import { MENUS } from './places.js';
import { LEVEL_COUNTERS } from './source.js';
import { CHAPTERS } from './steps.js';
import { STOCKS } from './thing-numbers.js';

/* The questions Chat offers, each only while it is one to ask: whom he fights, a spot where players get stuck,
 * the shop he stands in. None names what he hasn't met. */

type Chip = Catalogue['chips'][number];

const GAME = 'In Final Fantasy VI';
const IN_PLAY: Condition = { not: { at: MENUS } };
const SHOPS = [...new Set(STOCKS.map(([, place]) => place))];
/* the Colosseum's hall, where bets are made */
const ARENA = 'map-413-16-0';
const POOR = 1000;

/* while it stands there: a name he can read on the game's own screen */
const FIGHT_CHIPS: readonly Chip[] = CHAPTERS.flatMap(({ steps }) =>
    steps.flatMap(({ id, fights = [] }) =>
        fights.flatMap(({ name, foes = [] }, i): Chip[] =>
            foes.length === 0
                ? []
                : [
                      {
                          id: `beat-${id.slice('step-'.length)}-${i + 1}`,
                          label: `How do I beat ${name}?`,
                          prompt: `${GAME} I am fighting ${name}. What hurts it, and what must I not do? Go by who is with me and what we carry.`,
                          when: { all: [{ ref: onStep(id) }, { any: foes.map(isFought) }] },
                      },
                  ],
        ),
    ),
);

/* where players get stuck, or can't come back: asked only on that very step */
const STEP_CHIPS: ReadonlyArray<readonly [step: string, label: string, asks: string]> = [
    [
        'step-stand',
        'How do I split my three parties?',
        'I have to hold the cave with three parties. Who should go with whom, and where should each of them stand?',
    ],
    [
        'step-town-clothes',
        'How do I get past the people in here?',
        'I am in the occupied harbour town and somebody always stands in my way. What do I need to get past them, and where do I get it?',
    ],
    [
        'step-aria',
        'Which lines do I sing?',
        'I am about to go on stage in the opera house. Which line do I choose each time?',
    ],
    [
        'step-dinner',
        'What should I say at dinner?',
        'I am at dinner with the Emperor. Which answers please him most, and what do I get for it at the end?',
    ],
    [
        'step-fly-up',
        'What will I miss if I fly up now?',
        'I am about to fly up. Which things and places are lost for good once I have gone, and which of them have I not done yet?',
    ],
    [
        'step-edge',
        'Do I jump, or wait?',
        'The clock runs and I have to get back to the ship. Should I jump as soon as I am at the edge?',
    ],
    [
        'step-others',
        'Whom should I look for first?',
        'I can fly wherever I like. Which of my friends should I look for first, by where I am and how strong we are, and what makes each easy or hard to get back?',
    ],
    [
        'step-three-ways',
        'How do I share people among three parties?',
        'Three parties go into the tower together. Who should go with whom, and what should each party wear and know?',
    ],
];

export const CHIPS: Chip[] = [
    ...FIGHT_CHIPS,
    ...STEP_CHIPS.map(([step, label, asks]): Chip => ({
        id: `at-${step.slice('step-'.length)}`,
        label,
        prompt: `${GAME} ${asks}`,
        when: { ref: onStep(step) },
    })),
    {
        id: 'shop',
        label: 'Is anything in here better than what we wear?',
        prompt: `${GAME} I am in a shop in {location} with {counter:gil} GP. Which of the things it sells are better than what my party wears now, and which one should I buy first?`,
        when: { all: [{ any: SHOPS.map(at => ({ at })) }, { counter: 'gil', gte: 1 }] },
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
