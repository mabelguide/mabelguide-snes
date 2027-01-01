import { LOGO } from './title.js';
import type { Condition, Manual, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { WHO_IS_WHO } from './cast.js';
import { FOES_REFERENCE } from './foe-reference.js';
import { isPast } from './guide.js';
import { CONTROLS } from './controls.js';
import { HOW_TO_PLAY } from './how-to.js';
import { ALL_HEARD } from './melodies.js';
import { MOVES } from './moves.js';
import { OBSTACLES } from './obstacles.js';
import { ON_SCREEN } from './on-screen.js';
import { THINGS } from './thing-reference.js';

/*
 * A short manual in our own words: how things stood, the story as far as he is, how to play, and
 * who is who. Each part of the story waits until the save is past it.
 */

const BACKSTORY: ReferenceSection = {
    id: 'backstory',
    title: 'Before you woke',
    entries: [
        {
            id: 'town',
            title: 'A quiet town',
            summary:
                'Onett is a small town in a country called Eagleland, and you live on the hill above it with your mother, your sister and the dog.',
        },
        {
            id: 'odd',
            title: 'Something isn’t right',
            summary:
                'For a while now dogs have been biting, crows stealing and ordinary people turning nasty. A gang has the run of the arcade.',
        },
        {
            id: 'night',
            title: 'Tonight',
            summary: 'Something came down on the hilltop, loud enough to wake you.',
        },
    ],
};

const told = (id: string, title: string, summary: string, when: Condition): ReferenceEntry => ({
    id: `far-${id}`,
    title,
    summary,
    revealWhen: when,
});

const SO_FAR: ReferenceSection = {
    id: 'so-far',
    title: 'The story so far',
    entries: [
        told(
            'voice',
            'A voice from ten years ahead',
            'What you found on the hill was small as a bee, and had come back in time for you. In ten years all is dark, it said, and three boys and a girl can stop it. Eight places belong to you: hear the melody of each, and the Sound Stone keeps it.',
            isPast('step-neighbours'),
        ),
        told(
            'first',
            'The first of eight',
            'Behind the shack a great footprint waited, and something had got there before you. It fell, and you heard the first melody.',
            isPast('step-giant'),
        ),
        told(
            'paula',
            'The girl in the cabin',
            'A whole village had been made to paint itself blue, and meant to give Paula away to what it worshipped. You broke the spell on its leader, and she came with you.',
            isPast('step-free'),
        ),
        told(
            'tunnel',
            'Out of Twoson',
            'You bought the band out of their contract. Their bus went through the tunnel, and the ghosts let it by.',
            isPast('step-bus'),
        ),
        told(
            'jeff',
            'Jeff, from the sky',
            'In Threed the two of you were led into a trap and locked up below the graves. Paula called out, and far in the north Jeff woke up. He crossed the snow, found his father, and came down through the roof.',
            isPast('step-machine'),
        ),
        told(
            'belch',
            'Who was behind the ghosts',
            'The undead of Threed took their orders from a base behind a waterfall. Its master is beaten, the small people he made work there are free, and the sun shines on Threed.',
            isPast('step-belch'),
        ),
        told(
            'statue',
            'What whispered',
            'In Fourside somebody took Paula in a dark store. In a city of lights that isn’t there you broke the golden statue that had been whispering to all of them, and woke up in a back room.',
            isPast('step-moon'),
        ),
        told(
            'tower',
            'Paula, safe',
            'Without his statue the man at the top had no power left, and Paula was safe with him. Pokey had been whispering in his ear, and got away in the helicopter.',
            isPast('step-top'),
        ),
        told(
            'poo',
            'The fourth',
            'In Dalaam a prince let everything be taken from him and passed his test. Poo came to you by himself, and the four are together.',
            isPast('step-trial'),
        ),
        told(
            'eye',
            'A present from the pyramid',
            'The pyramid gave you the Hawk eye, which sees in the dark. Poo went off for a while to learn something from his teacher.',
            isPast('step-pyramid'),
        ),
        told(
            'stones',
            'Under the stones',
            'Soldiers from the stars kept people there, among them Jeff’s father and his best friend. The one who led them has fallen, and everybody went home.',
            isPast('step-stones'),
        ),
        told(
            'eight',
            'All eight',
            'You have heard every melody, and they sound as one.',
            ALL_HEARD,
        ),
        told(
            'mind',
            'The country in your head',
            'You walked through your own memories, and beat what was worst in them. What the eight places had to give is yours.',
            isPast('step-mind'),
        ),
        told(
            'machine',
            'A way to where he is',
            'The machine in Saturn Valley goes through more than space. A piece of what fell on the hill was the part it lacked.',
            isPast('step-bring'),
        ),
        told(
            'past',
            'Back to the beginning',
            'He strikes from long ago, where nothing alive can go. So the four of you went without your bodies.',
            isPast('step-distorter'),
        ),
        told(
            'over',
            'It is quiet',
            'He is gone, and you are all home in one piece.',
            isPast('step-past'),
        ),
    ],
};

export const REFERENCE: ReferenceSection[] = [
    BACKSTORY,
    SO_FAR,
    CONTROLS,
    HOW_TO_PLAY,
    MOVES,
    THINGS,
    OBSTACLES,
    WHO_IS_WHO,
];

export const MANUAL: Manual = {
    logo: LOGO,
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: BACKSTORY.id, soFar: SO_FAR.id },
        { id: 'buttons', title: 'Controls', kind: 'controls', ref: CONTROLS.id },
        { id: 'play', title: 'How to play', kind: 'people', ref: HOW_TO_PLAY.id },
        { id: 'can', title: 'Moves', kind: 'moves', ref: MOVES.id },
        { id: 'things', title: 'Things', kind: 'items', ref: THINGS.id },
        { id: 'ways', title: 'In the way', kind: 'obstacles', ref: OBSTACLES.id },
        ON_SCREEN,
        { id: 'who', title: 'People', kind: 'people', ref: WHO_IS_WHO.id },
        { id: 'foes', title: 'Enemies', kind: 'bestiary', ref: FOES_REFERENCE.id },
    ],
};
