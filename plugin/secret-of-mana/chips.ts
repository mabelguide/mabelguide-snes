import type { Catalogue, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { TOLD_FOES } from './foe-places.js';
import { partOf } from './gazetteer.js';
import { onStep } from './guide.js';
import { STANDS, type StandPin } from './keepers.js';
import { within } from './marks.js';
import { MENUS } from './places.js';
import { heroCounter } from './source.js';
import { GIRL, HEROES, SPELLS, SPRITE } from './names.js';
import { STEPS, type Step } from './steps.js';

/* The questions Chat offers, each only while it fits. None names what they haven't met: a name comes from what Chat is told. */

type Chip = Catalogue['chips'][number];

const GAME = 'In Secret of Mana (the Super Nintendo game)';
const ENOUGH_GP = 100;
const LITTLE_MP = 3;
/* a condition has no halves: this few left, of this many or more */
const LITTLE_HP = [
    [15, 50],
    [30, 100],
    [60, 200],
    [120, 400],
] as const;

const walking = (...more: readonly Condition[]): Condition => ({
    all: [{ not: { at: MENUS } }, ...more],
});
const placeOf = (map: number): string => need(partOf(map), `map ${map} is in no place`).place;
/* they stand where one of these is, while it is open */
function where(what: StandPin['what']): Condition {
    const isThere = new Map<string, Condition>();
    for (const { map, isOpen } of STANDS.filter(stand => stand.what === what)) {
        const at: Condition = { at: placeOf(map) };
        const now: Condition = isOpen ? { all: [at, isOpen] } : at;
        isThere.set(JSON.stringify(now), now);
    }
    return { any: [...isThere.values()] };
}

/* where players get stuck: asked on that step alone, and in its place */
const STUCK: ReadonlyArray<
    readonly [step: Step['id'], label: string, asks: string, places?: readonly string[]]
> = [
    [
        'step-earth',
        'How do I get over the gaps?',
        'There are gaps I can’t step over in here. What do I need, and where must I stand?',
    ],
    [
        'step-fire',
        'What do I do with the crystal orbs?',
        'Crystal orbs bar the way here. How do I find out which magic each of them wants, and how do I save MP on the way?',
        ['fire-palace'],
    ],
    [
        'step-seasons',
        'Which way through the seasons?',
        'I keep coming back to the same woods here. In which order do I walk through them, and what do I do first?',
    ],
    [
        'step-ship',
        'Where are the other two?',
        'I am alone on this ship. Who helps me past the guards, and where do I look for my friends?',
    ],
    [
        'step-ice',
        'How do I get ready for the castle?',
        'I am on my way to the castle of ice. What is weak to what in there, and when can I save for the last time?',
        ['frosty-forest', 'ice-castle'],
    ],
    [
        'step-number',
        'What is the number?',
        'Somebody here won’t let me by without a number. Give me a hint about who knows it, and the number only if I ask again.',
    ],
    [
        'step-moon',
        'How do I find my way in the dark?',
        'I can’t see where I am going in here. What lights the way, and where do I use it?',
    ],
    [
        'step-gates',
        'How do I get through this land?',
        'Guardians shut one part of the way after the other here. What are they weak to, and how do I make my MP last?',
    ],
];

/* chests and shops a step shuts, asked for where they are while they can still be had */
const SHUT_SOON: Condition = {
    any: [
        { all: [{ at: 'pandora-castle' }, onStep('step-rope')] },
        {
            all: [
                { at: 'moogle-village' },
                { any: [onStep('step-moogles'), onStep('step-seasons')] },
            ],
        },
        { all: [{ at: 'matango' }, onStep('step-matango')] },
        {
            all: [
                { at: 'empire-castle' },
                { any: [onStep('step-invited'), onStep('step-throne')] },
            ],
        },
    ],
};
const BADLY_HURT: Condition = {
    any: HEROES.flatMap((_, i) =>
        LITTLE_HP.map(([few, many]) => ({
            all: [
                { counter: heroCounter(i + 1, 'hp'), lte: few },
                { counter: heroCounter(i + 1, 'maxHp'), gte: many },
            ],
        })),
    ),
};
const WITH_ENEMIES: Condition = {
    any: [...new Set([...TOLD_FOES.values()].flat())].map(place => ({ at: place })),
};
const HAS_MAGIC: Condition = { any: SPELLS.map(({ id }) => ({ has: id })) };
/* what the wings open is done in any order */
const IS_FREE: Condition = {
    any: STEPS.filter(({ isFree }) => isFree).map(({ id }) => onStep(id)),
};
const CAN_FLY: Condition = within({ mark: 0x24, least: 10, most: 10 });

export const CHIPS: readonly Chip[] = [
    {
        id: 'hurt',
        label: 'How do I get HP back?',
        prompt: `${GAME} we are badly hurt in {location}. Which of the things we carry and the spells we know heals best now, and is there an inn near here?`,
        when: walking(BADLY_HURT),
    },
    ...STUCK.map(([step, label, asks, places]): Chip => ({
        id: `at-${step.slice('step-'.length)}`,
        label,
        prompt: `${GAME} ${asks}`,
        when: walking(onStep(step), {
            any: (
                places ?? [
                    need(
                        STEPS.find(({ id }) => id === step),
                        step,
                    ).place,
                ]
            ).map(at => ({ at })),
        }),
    })),
    {
        id: 'missed',
        label: 'What should I open before I go on?',
        prompt: `${GAME} I am in {location}. Which chests here can be lost for good as the story goes on, and which of them should I open now?`,
        when: walking(SHUT_SOON),
    },
    {
        id: 'forge',
        label: 'Which weapon should I have forged first?',
        prompt: `${GAME} there is a smith in {location} and we have {counter:money} GP. Which of our weapons should be forged next, by who uses what?`,
        when: walking(where('smith')),
    },
    {
        id: 'buy',
        label: 'What is worth buying here?',
        prompt: `${GAME} we have {counter:money} GP. What that is sold in {location} is better than what each of us wears now, and what should we carry?`,
        when: walking(where('shop'), { counter: 'money', gte: ENOUGH_GP }),
    },
    {
        id: 'mp',
        label: 'How do I get MP back?',
        prompt: `${GAME} we are nearly out of MP in {location}. Do we carry something that helps, and where can we sleep?`,
        when: walking(HAS_MAGIC, {
            any: [GIRL, SPRITE].map(who => ({
                all: [
                    { counter: heroCounter(who, 'maxMp'), gte: LITTLE_MP * 2 },
                    { counter: heroCounter(who, 'mp'), lte: LITTLE_MP },
                ],
            })),
        }),
    },
    {
        id: 'enemies',
        label: 'What works on the enemies here?',
        prompt: `${GAME} I am in {location}. What are the enemies here weak to, and which of our weapons and spells should we use?`,
        when: walking(WITH_ENEMIES),
    },
    {
        id: 'magic',
        label: 'Which magic should I practise?',
        prompt: `${GAME} magic grows each time it is cast. Of the spirits we have, whose should we practise first for what comes next, and how do we do it quickly?`,
        when: walking(HAS_MAGIC),
    },
    {
        id: 'fly',
        label: 'Where should I fly next?',
        prompt: `${GAME} we can fly, and several palaces are left. Which one suits us best now, by our levels and our magic?`,
        when: walking(CAN_FLY, IS_FREE),
    },
];
