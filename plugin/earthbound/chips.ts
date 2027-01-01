import type { Catalogue, Condition } from '@mabelguide/sdk';
import { CARRIED } from './addresses.js';
import { metFriend } from './cast.js';
import { ALL_HEARD, isHeard, MELODIES } from './melodies.js';
import { MENUS } from './places.js';
import { PRESENT_MARKS, PRESENTS_OPENED } from './presents.js';
import { PEOPLE } from './save.js';
import { carriedCounter, FIGHTING, personCounter } from './source.js';
import { MENDS } from './thing-notes.js';

/* The questions Chat offers, each only while it fits, and none that names whom or what he hasn't met. */

const GAME = 'In EarthBound';
const LOW_HP = 30;
const LITTLE_MONEY = 30;
const MUCH_MONEY = 300;
/* who mends things as they all sleep */
const TINKERER = 3;

const IN_PLAY: Condition = { not: { at: MENUS } };
const WALKING: Condition = { all: [IN_PLAY, { not: { flag: FIGHTING } }] };
const walking = (...more: Condition[]): Condition => ({ all: [WALKING, ...more] });
/* of whoever is with him: nobody else has a number */
const ofAnybody = (ask: (who: number) => Condition): Condition => ({ any: PEOPLE.map((_, i) => ask(i + 1)) });

export const CHIPS: Catalogue['chips'] = [
    {
        id: 'fight',
        label: 'How do I win this fight?',
        prompt: `${GAME} I am in a fight. What does each of those before me do, what works on them, and what do I do first? Go by who is with me, what we carry and the PP we have left.`,
        when: { all: [IN_PLAY, { flag: FIGHTING }] },
    },
    {
        id: 'heal',
        label: 'Where can I rest near here?',
        prompt: `${GAME} I am in {location} and low on HP. Is there a bed, a healer or food near me, or do we carry something that helps?`,
        when: walking(ofAnybody(who => ({ counter: personCounter(who, 'hp'), lte: LOW_HP }))),
    },
    {
        id: 'bag-full',
        label: 'What can I let go of?',
        prompt: `${GAME} a bag is full. Which of the things we carry will I not need again, and which should I give to Escargo Express rather than sell?`,
        when: walking(ofAnybody(who => ({ counter: carriedCounter(who), gte: CARRIED }))),
    },
    {
        id: 'mend',
        label: 'What can we mend?',
        prompt: `${GAME} we carry something broken. What does each broken thing we have become once it is mended, and what does that take?`,
        when: walking({ any: [...MENDS.keys()].map(thing => ({ has: `thing_${thing}` })) }),
        ...revealed(metFriend(TINKERER)),
    },
    {
        id: 'presents',
        label: 'Which presents near me are still shut?',
        prompt: `${GAME} I am in {location}. Which presents here haven’t I opened, and how do I get to each from where I stand?`,
        when: walking({ counter: PRESENTS_OPENED, lte: PRESENT_MARKS.length - 1 }),
    },
    {
        id: 'better-gear',
        label: 'What is worth buying?',
        prompt: `${GAME} I have {counter:money} dollars on me. What that is sold near {location} is better than what each of us wears now?`,
        when: walking({ counter: 'money', gte: MUCH_MONEY }),
    },
    {
        id: 'cash',
        label: 'Where is a cash machine?',
        prompt: `${GAME} I am in {location} with {counter:money} dollars on me, and have {counter:bank} in the bank. Where is the nearest cash machine?`,
        when: walking({ counter: 'money', lte: LITTLE_MONEY }, { counter: 'bank', gte: LITTLE_MONEY }),
    },
    {
        id: 'melodies',
        label: 'Which melody can I get next?',
        prompt: `${GAME} which of the eight melodies have I heard, and which of the others can I get to now?`,
        when: walking({ not: ALL_HEARD }),
        revealWhen: { any: MELODIES.map((_, i) => isHeard(i)) },
    },
];

function revealed(revealWhen: Condition | null): { revealWhen?: Condition } {
    return revealWhen ? { revealWhen } : {};
}
