import type { Catalogue, Condition } from '@mabelguide/sdk';
import { BOSSES, isBeaten, metBoss } from './bosses.js';
import { DARK_WORLD_SEEN, IN_A_DUNGEON } from './flags.js';
import { FOUND_PIECES, HEART_PIECES } from './heart-pieces.js';
import { IN_DUNGEON } from './items.js';
import { MENUS } from './places.js';
import { isIn } from './room-flags.js';

/* The questions Chat offers, each only while it fits, and none that names what he hasn't met. */

type Chip = Catalogue['chips'][number];

const GAME = 'In A Link to the Past';
const LOW_HEARTS = 2;
const IN_PLAY: Condition = { not: { at: MENUS } };
const IN_DUNGEONS: Condition = { all: [IN_PLAY, { flag: IN_A_DUNGEON }] };
const OUTSIDE: Condition = { all: [IN_PLAY, { not: { flag: IN_A_DUNGEON } }] };
const [BIG_KEY] = IN_DUNGEON.bigKey;
/* the sewers, the castle and its tower */
const WITHOUT_BIG_CHEST = ['dungeon-1', 'dungeon-2', 'dungeon-5'];

/* how each is beaten goes with every question asked in its room (pack.ts) */
const BOSS_CHIPS: readonly Chip[] = BOSSES.map(boss => {
    const beaten = isBeaten(boss);
    return {
        id: `beat-${boss.room}`,
        label: `How do I beat ${boss.name}?`,
        prompt: `${GAME} I am in the room of ${boss.name}. What hurts it, when, and how do I stay out of its way? Go by what I carry now.`,
        when: { all: [IN_PLAY, isIn([boss.room]), ...(beaten ? [{ not: beaten }] : [])] },
        /* no sooner than its card says the name */
        revealWhen: metBoss(boss),
    };
});

export const CHIPS: Chip[] = [
    ...BOSS_CHIPS,
    {
        id: 'hearts',
        label: 'Where can I fill my hearts?',
        prompt: `${GAME} I have {counter:hearts} hearts left, in {location}. Is there a fairy, a shop or anything else near me that fills them, or have I something with me that does?`,
        when: { all: [IN_PLAY, { counter: 'heartsMax', gte: 1 }, { counter: 'hearts', lte: LOW_HEARTS }] },
    },
    {
        id: 'big-key',
        label: 'What opens the big chest in here?',
        prompt: `${GAME} I am in {location} and can’t open its big chest or its big doors. Where is what opens them, and how do I get there from where I am?`,
        when: { all: [IN_DUNGEONS, { not: { has: BIG_KEY } }, ...WITHOUT_BIG_CHEST.map(id => ({ not: { at: id } }))] },
    },
    {
        id: 'dungeon-stuck',
        label: 'Which way on in here?',
        prompt: `${GAME} I am in {location} and don’t see the way on. Which doors, switches or floors near me haven’t I tried?`,
        when: IN_DUNGEONS,
    },
    {
        id: 'heart-pieces',
        label: 'Which heart piece can I get now?',
        prompt: `${GAME} I have found {counter:${FOUND_PIECES}} heart pieces. Which of the others can I get with what I carry now, and which of those is nearest to me?`,
        when: { all: [OUTSIDE, { counter: FOUND_PIECES, lte: HEART_PIECES.length - 1 }] },
    },
    {
        id: 'cross-over',
        label: 'How do I cross to the other world?',
        prompt: `${GAME} I am in {location}. How do I cross to the other world from near here, and back again, with what I carry now?`,
        when: OUTSIDE,
        revealWhen: { flag: DARK_WORLD_SEEN },
    },
    {
        id: 'money',
        label: 'How do I get rupees quickly?',
        prompt: `${GAME} I have {counter:rupees} rupees and want more. Where near me can I get some quickly?`,
        when: { all: [OUTSIDE, { counter: 'rupees', lte: 99 }] },
    },
];
