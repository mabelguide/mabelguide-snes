import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { lookId } from './looks.js';
import { atLeast, within } from './marks.js';
import { PEOPLE } from './people.js';

/*
 * Who is who, in our own words. Nobody is there before the story has told their name, by the same mark that lets the
 * Map call them by it (people.ts), and nothing is said of how it goes on with them.
 */

interface Member {
    /** the cartridge's number for how they look */
    readonly kind: number;
    readonly says: string;
}

/* the three go by what they are, for the player names them: met on the road, and at the show */
const GIRL = { kind: 129, since: atLeast(0x13, 2) };
const SPRITE = { kind: 130, since: atLeast(0x15, 5) };

const OTHERS: readonly Member[] = [
    {
        kind: 192,
        says: 'A friend from the village. He laughs at ghost stories, but not at the one about something shiny near the falls.',
    },
    {
        kind: 193,
        says: 'A friend from the village. He does believe in the ghosts, and comes along for the treasure.',
    },
    {
        kind: 161,
        says: 'She has looked after the Water Palace for some 200 years. The water brings her news from everywhere.',
    },
    {
        kind: 160,
        says: 'A knight from a kingdom far away. He learnt about Mana from Luka, and wants to keep it from the Empire.',
    },
    {
        kind: 156,
        says: 'The smith of the dwarves. His hammer took something of the sword’s power, so he can forge your weapons further.',
    },
    { kind: 172, says: 'A soldier of the king’s, and the one the Girl went out to look for.' },
    { kind: 166, says: 'The Girl’s best friend.' },
    {
        kind: 186,
        says: 'The witch of the Haunted Forest. She was good once, and has given up magic for a quiet life.',
    },
    {
        kind: 191,
        says: 'He serves the Empire, and takes the strength out of people. What he wants it for, he keeps to himself.',
    },
    { kind: 145, says: 'The spirit of water. Ice for the Sprite, and the Girl’s healing.' },
    { kind: 144, says: 'The spirit of earth, small and easily offended.' },
    { kind: 147, says: 'The spirit of wind. Gusts and lightning for the Sprite.' },
    { kind: 146, says: 'The spirit of fire, whom somebody had shut into a stove.' },
    { kind: 148, says: 'The spirit of light. It gives its magic to the Girl alone.' },
    { kind: 149, says: 'The spirit of darkness. It gives its magic to the Sprite alone.' },
    { kind: 150, says: 'The spirit of the moon. Its magic is the oddest of all.' },
    {
        kind: 151,
        says: 'The spirit of the trees. What it gives comes last, and is worth the wait.',
    },
    {
        kind: 164,
        says: 'He leads a very small army, and means to rule the world with it. He builds robots.',
    },
    { kind: 165, says: 'He does what his boss says, and is told off all the same.' },
    {
        kind: 158,
        says: 'King of the mushroom people of Matango. He believes in legends, and is right to.',
    },
    { kind: 168, says: 'A pirate who missed his ship so much that he hid on another.' },
    { kind: 184, says: 'He commands the Sandship, when his grandson lets him.' },
    { kind: 185, says: 'Meria’s grandson. He gives the orders on the Sandship, and likes it.' },
    {
        kind: 177,
        says: 'An officer of the Empire, who comes again and again. He is proud of his machines.',
    },
    { kind: 174, says: 'Yes, that one. He wanted children to believe in him again.' },
    { kind: 173, says: 'He pulls the sleigh, and worries about his master.' },
    {
        kind: 167,
        says: 'She leads those in Northtown who stand against the Empire, as her father did. She is 18.',
    },
    {
        kind: 203,
        says: 'She keeps an eye on the Empire for a king far away. Her husband did, until he was caught.',
    },
    { kind: 176, says: 'He speaks of peace, and wants the old fortress for himself.' },
    {
        kind: 162,
        says: 'The sage of the mountains, who knows what courage is. He isn’t always where he seems to be.',
    },
    { kind: 163, says: 'He looks after the old man of the mountains, and is more than he looks.' },
];

const member = ({ kind, says }: Member): ReferenceEntry => {
    const { name, since } = need(
        PEOPLE.find(person => person.kind === kind),
        `nobody looks like ${kind}`,
    );
    return {
        id: `who-${kind}`,
        title: need(name, `${kind} has no name`),
        summary: says,
        icon: lookId(kind),
        ...(since ? { revealWhen: within(since) } : {}),
    };
};

const HERO = 128;
export const CAST: ReferenceSection = {
    id: 'people',
    title: 'Who Is Who',
    defaultOpen: false,
    entries: [
        {
            id: `who-${HERO}`,
            title: 'Hero',
            summary:
                'The boy you begin with. The elder of the village brought him up, and he knows nothing of his parents. He can use no magic.',
            icon: lookId(HERO),
        },
        {
            id: `who-${GIRL.kind}`,
            title: 'Girl',
            summary:
                'A nobleman’s daughter who won’t marry whom her father picks. Her magic heals and protects.',
            icon: lookId(GIRL.kind),
            revealWhen: GIRL.since,
        },
        {
            id: `who-${SPRITE.kind}`,
            title: 'Sprite',
            summary:
                'A child of the forest whom a flood washed down to the dwarves, and who lost every memory on the way. The Sprite’s magic strikes.',
            icon: lookId(SPRITE.kind),
            revealWhen: SPRITE.since,
        },
        ...OTHERS.map(member),
    ],
};
export const CAST_KINDS: readonly number[] = [
    HERO,
    GIRL.kind,
    SPRITE.kind,
    ...OTHERS.map(({ kind }) => kind),
];
