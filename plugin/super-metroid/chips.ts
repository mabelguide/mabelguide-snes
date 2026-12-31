import type { Catalogue, Condition, ReferenceEntry } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { MOVES } from './controls.js';
import { isIn, itemTaken } from './flags.js';
import { BOSSES, metBoss } from './foes.js';
import { POWER_BOMBS_AT } from './kinds.js';
import { MENUS } from './places.js';
import { ESCAPING, ZEBES_AWAKE } from './story.js';

/*
 * The questions Chat offers, each only while it fits. What goes with a question is what it names:
 * an entry of Ref by its title, the pins near her, the step that is next. So each prompt names what
 * the answer stands in, in Ref's own words.
 */

type Chip = Catalogue['chips'][number];

const [CERES, LOW_ENERGY] = ['ceres', 30];
const pageOf = (entries: readonly ReferenceEntry[], id: string): ReferenceEntry =>
    need(
        entries.find(e => e.id === id),
        `Ref has no ${id}`,
    );
const OFF_THE_WALL = pageOf(MOVES.entries, 'wall-jump').title;
const STRAIGHT_UP = pageOf(MOVES.entries, 'shinespark');

const ON_THE_PLANET: Condition = {
    all: [{ not: { at: MENUS } }, { not: { at: CERES } }, { not: ESCAPING }],
};
const onThePlanet = (...more: Condition[]): Condition => ({ all: [ON_THE_PLANET, ...more] });

/* how each is beaten goes with every question asked in its room (pack.ts) */
const BOSS_CHIPS: readonly Chip[] = BOSSES.map(boss => ({
    id: `beat-${boss.id}`,
    label: `How do I beat ${boss.name}?`,
    prompt: `In Super Metroid I am in the room of ${boss.name}. What hurts it, when, and how do I stay out of its way? Go by what I carry now.`,
    when: { all: [isIn(boss.room.id), { not: boss.beaten }] },
    /* no sooner than its page says the name */
    revealWhen: metBoss(boss),
}));

export const CHIPS: Chip[] = [
    ...BOSS_CHIPS,
    {
        id: 'way-out',
        label: 'Which way do I run?',
        prompt: 'In Super Metroid everything is about to blow up and I am in {location}. Which way is out from here?',
        when: { all: [ESCAPING, { not: { at: MENUS } }] },
    },
    {
        id: 'fill-up',
        label: 'Where can I fill up?',
        prompt: 'In Super Metroid my Energy is down to {counter:energy}, in {location}. Is there an Energy refill near me, or what else gives me some?',
        when: onThePlanet({ counter: 'energy', gte: 1 }, { counter: 'energy', lte: LOW_ENERGY }),
    },
    {
        id: 'doors',
        label: 'What opens each door?',
        prompt: 'In Super Metroid, what opens a Blue, a Red, a Green, a Yellow and a Grey door, and which of them can I open with what I carry now?',
        /* with power bombs she can open them all */
        when: onThePlanet({ not: { any: POWER_BOMBS_AT.map(itemTaken) } }),
    },
    {
        id: 'left-here',
        label: 'What is left to pick up here?',
        prompt: 'In Super Metroid I am in {location}. Which things near me haven’t I picked up yet, and can I get to them with what I carry now?',
        when: onThePlanet(ZEBES_AWAKE),
    },
    {
        id: 'fly-up',
        label: 'How do I fly straight up?',
        prompt: `In Super Metroid, how do I do the move “${STRAIGHT_UP.title}”, button by button, and what does it cost me?`,
        when: onThePlanet({ has: 'speed_booster' }),
        revealWhen: STRAIGHT_UP.revealWhen,
    },
    {
        id: 'wall-jump',
        label: 'How do I jump off a wall?',
        prompt: `In Super Metroid, how do I do the move “${OFF_THE_WALL}”, button by button?`,
        /* later there are easier ways up */
        when: onThePlanet({ not: { has: 'speed_booster' } }, { not: { has: 'space_jump' } }),
    },
];
