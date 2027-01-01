import type { ReferenceSection } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { isPast, isReached } from './guide.js';
import type { Step } from './steps.js';
import { THING_NAMES } from './things.js';

/*
 * What stands in the way, and what gets him past it: told once the story has come to the first of its kind.
 * doors.test.ts asks the cartridge who wants what of him, and on-the-map.test.ts what each thing is used on.
 */

const thing = (name: string): string =>
    `thing_${need(THING_NAMES.indexOf(name) || undefined, `no ${name}`)}`;

interface Kind {
    readonly id: string;
    readonly title: string;
    /** the first step it bars, and the last */
    readonly first: Step['id'];
    readonly last?: Step['id'];
    readonly things?: readonly string[];
    readonly says: string;
}
/** What he uses on what stands in the way is among `things`. */
export const IN_THE_WAY: readonly Kind[] = [
    {
        id: 'shack',
        title: 'The locked shack in the north of the first town',
        first: 'step-shack',
        things: ['Key to the shack'],
        says: 'The mayor gives you its key.',
    },
    {
        id: 'pencils',
        title: 'Iron statues of pencils',
        first: 'step-cabin',
        last: 'step-monkeys',
        things: ['Pencil eraser'],
        says: 'Use the Pencil eraser before one, and it is gone for good.',
    },
    {
        id: 'lake',
        title: 'The lake in the snow',
        first: 'step-lake',
        things: ['Pak of bubble gum'],
        says: 'Sleep in the watchers’ tent. When the wind drops the monkey goes up with its gum, and calls what carries you over.',
    },
    {
        id: 'cell',
        title: 'The lock in the cabin',
        first: 'step-free',
        things: ['Key to the cabin'],
        says: 'Whoever leads the village in blue has the key.',
    },
    {
        id: 'graves',
        title: 'The two before the graveyard in Threed',
        first: 'step-tent',
        last: 'step-paper',
        says: 'Lay the Zombie paper in the big tent, then sleep a night at the hotel.',
    },
    {
        id: 'tickets',
        title: 'The door of a show in Fourside',
        first: 'step-theater',
        things: ['Show ticket'],
        says: 'They let you in for a Show ticket. It is sold in the same building.',
    },
    {
        id: 'ghosts',
        title: 'The ghosts in the tunnel',
        first: 'step-bus',
        says: 'On foot they always throw you out. Ride with the band.',
    },
    {
        id: 'locks',
        title: 'Locked doors without a key',
        first: 'step-locker',
        last: 'step-machine',
        things: ['Bad key machine'],
        says: 'A friend you make in the snow can use the machine that opens them.',
    },
    {
        id: 'monkeys',
        title: 'Monkeys before a door',
        first: 'step-monkeys',
        says: 'Each lets you by for the one thing it asks for. The door’s mark on the Map says which.',
    },
    {
        id: 'unseen',
        title: 'The man in the way in Moonside',
        first: 'step-moon',
        says: 'He lets you by with somebody who can’t be seen. One who greets you in the south-west of the city sends you to a small room: touch the empty corner in its south-east.',
    },
    {
        id: 'maid',
        title: 'The shut door on the 47th floor',
        first: 'step-maid',
        things: ['Yogurt dispenser'],
        says: 'The maid out in the city wants the Yogurt dispenser. Give it to her, and the way up opens.',
    },
    {
        id: 'museum',
        title: 'Whoever guards a room in a museum',
        first: 'step-ruby',
        last: 'step-autograph',
        things: ['Tiny ruby', 'Signed banana'],
        says: 'In Summers it takes a Tiny ruby, in Fourside what the singer at the theater signs for you.',
    },
    {
        id: 'rabbits',
        title: 'Figures of stone on a path',
        first: 'step-rabbits',
        things: ['Carrot key'],
        says: 'The Carrot key moves them. It lies beyond the melody under the city.',
    },
    {
        id: 'tower',
        title: 'The door of the tower that is a man',
        first: 'step-tower',
        things: ['Key to the tower'],
        says: 'Somebody south of the pyramid gives you its key.',
    },
    {
        id: 'dark',
        title: 'The dark of the swamp',
        first: 'step-light',
        things: ['Hawk eye'],
        says: 'The Hawk eye lights it up, once and for all.',
    },
    {
        id: 'eraser',
        title: 'The iron statue of an eraser',
        first: 'step-stones',
        things: ['Eraser eraser'],
        says: 'Use the Eraser eraser before it. The mouse in the laboratory in the snow has it.',
    },
    {
        id: 'stone',
        title: 'The big stone in the village of the shy',
        first: 'step-read',
        last: 'step-book',
        says: 'Nobody there dares to speak to you. They need a book for that; then one of them lifts it.',
    },
];

export const OBSTACLES: ReferenceSection = {
    id: 'in-the-way',
    title: 'In the way',
    defaultOpen: false,
    entries: IN_THE_WAY.map(({ id, title, first, last = first, things, says }) => ({
        id: `way-${id}`,
        title,
        needsText: says,
        /* with the one thing in hand it is open too: two kinds of it each want their own */
        done:
            things?.length === 1
                ? { any: [isPast(last), ...things.map(name => ({ has: thing(name) }))] }
                : isPast(last),
        revealWhen: isReached(first),
    })),
};
