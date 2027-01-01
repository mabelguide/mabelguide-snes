import type { Manual, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { CAST } from './cast.js';
import { CONTROLS } from './controls.js';
import { FOES_REFERENCE } from './foes.js';
import { overStep } from './guide.js';
import { HOW_TO_PLAY } from './how-to.js';
import { BLOWS, MAGIC } from './moves.js';
import { OBSTACLES } from './obstacles.js';
import { ON_SCREEN } from './on-screen.js';
import type { Step } from './steps.js';

/*
 * A short manual in our own words: how things stood, the story as far as they are, who is who, the buttons, the
 * screen and the rules. Whatever tells of the story waits until the save is past it.
 */

const entry = (id: string, title: string, summary: string, past?: Step['id']): ReferenceEntry => ({
    id,
    title,
    summary,
    ...(past ? { revealWhen: overStep(past) } : {}),
});

const BACKSTORY: ReferenceSection = {
    id: 'backstory',
    title: 'Before This',
    defaultOpen: false,
    entries: [
        entry(
            'before-mana',
            'Mana',
            'The strength that everything in the world lives by. People learnt to use it, and grew mighty.',
        ),
        entry(
            'before-fortress',
            'A weapon too great',
            'In the end they built a flying fortress with it. The gods sent beasts against them, the war wrecked the world, and Mana was all but gone.',
        ),
        entry(
            'before-sword',
            'One sword',
            'Somebody with a sword of Mana broke the fortress, and there was peace. That is so long ago that it is told as a fairy tale.',
        ),
        entry(
            'before-log',
            'Today',
            'Three boys have slipped out to look for treasure by a waterfall, where nobody is allowed to go. You are the one who falls in.',
        ),
    ],
};

type Told = readonly [past: Step['id'], title: string, text: string];
/** In the order it happens: an entry is told once its step is over. */
const TOLD: readonly Told[] = [
    [
        'step-sword',
        'A sword in the stream',
        'You pulled an old sword out of the water to cut your way home. Since then there are monsters about.',
    ],
    [
        'step-pit',
        'Not any sword',
        'It was the sword of Mana, which had kept your village safe. Its strength is nearly gone, and only the one who pulled it out can bring it back.',
    ],
    [
        'step-elder',
        'Sent away',
        'The people of the village were afraid of what the sword draws to it. The elder had to let you go.',
    ],
    [
        'step-palace',
        'Eight seeds',
        'Luka told you what to do: hold the sword up to each of the eight seeds of Mana. The Empire is after them too, for they keep the old fortress asleep.',
    ],
    [
        'step-castle',
        'Empty faces',
        'Half a town walks about as if asleep. A soldier called Dyluck was sent out against a witch, and a girl who loves him has gone after him.',
    ],
    [
        'step-show',
        'Poor little Sprite',
        'The sad story at the show was made up to earn money. But the Sprite is real, was washed down here by a flood and wants to go home.',
    ],
    [
        'step-axe',
        'A way below',
        'What shook the ground had broken out of a buried palace. Watts has made you an axe. The way down lies behind lava, and the witch put it there.',
    ],
    [
        'step-witch',
        'The witch gives up',
        'Elinee had been giving people away for herbs, to somebody who wants the kingdom. Dyluck was one of them. She is done with that.',
    ],
    [
        'step-falls',
        'The first spirit',
        'Undine is free, and two of you can use magic now. But while she was held, somebody broke into the Water Palace.',
    ],
    [
        'step-earth',
        'The second seal',
        'You sealed the second seed, and Gnome lends you his strength.',
    ],
    [
        'step-ruins',
        'Strength drawn out',
        'Thanatos had drawn the strength out of half a town. The people are themselves again, but he got away with Dyluck and with Phanna, the Girl’s best friend.',
    ],
    [
        'step-thieves',
        'The smallest army',
        'The Scorpion Army had taken the water seed to drive a robot. It did the robot no good.',
    ],
    [
        'step-return',
        'Sealed twice',
        'An officer of the Empire forced his way to the seed and left a monster behind. You beat it and sealed the seed once more.',
    ],
    [
        'step-moogles',
        'A village for the moogles',
        'The moogles have their home back, and one of them remembered how the wood is entered.',
    ],
    [
        'step-wind',
        'Nobody at home',
        'The Sprite’s village lies in ruins, and only Grandpa was there to be found. The Empire had been there. The wind’s seed is sealed.',
    ],
    [
        'step-cave',
        'A small white dragon',
        'You saved a young dragon from a great snake. King Truffle looks after it.',
    ],
    [
        'step-ship',
        'Picked up in the sand',
        'The Sandship took you aboard as spies and put you to work. Geshtar came for you there, and the ship is no more what it was.',
    ],
    [
        'step-stove',
        'Inside the stove',
        'Somebody had been heating a whole town with Salamando. Now he is with you.',
    ],
    [
        'step-ice',
        'A present too big',
        'Santa had picked up the fire’s seed to grow the greatest tree of all, and it turned him into a monster. He is himself again.',
    ],
    ['step-fire', 'Back in the heat', 'It is back in its palace, and sealed.'],
    [
        'step-southtown',
        'In the enemy’s town',
        'Under the Empire’s nose some people stand up against it. Krissie leads them, and she has bad news of Dyluck.',
    ],
    [
        'step-halls',
        'Not himself',
        'Thanatos has Dyluck in his power. For a moment Dyluck fought it, and that saved you all. Phanna is with a doctor.',
    ],
    [
        'step-invited',
        'No peace',
        'The Emperor had asked you all to come and talk of peace. It was a trap.',
    ],
    [
        'step-throne',
        'Out through the roof',
        'The way out was shut, and then King Truffle came down from the sky on the white dragon. Flammie has grown.',
    ],
    ['step-dark', 'High in the mountains', 'Shade is with you, and the seed is sealed.'],
    [
        'step-light',
        'What the gold was made of',
        'The king of Gold City had shut up Lumina to make him gold. The seed there is sealed.',
    ],
    [
        'step-moon',
        'Beyond the stars',
        'Luna had waited for you in a palace that hardly anything is left of. The seed is sealed.',
    ],
    [
        'step-tasnica',
        'A king who wasn’t',
        'Somebody of the Empire had taken the place of the king of Tasnica. Jema’s king is safe.',
    ],
    [
        'step-sage',
        'The test',
        'In the sage’s cave you fought yourselves, and won. What is missing isn’t courage.',
    ],
    [
        'step-tree',
        'The sunken land rises',
        'The Empire broke every seal, and an old land came up out of the sea. Dryad left the palace with you.',
    ],
    [
        'step-city',
        'Through the old streets',
        'You found the way through the old city to the palace that stands over it.',
    ],
    [
        'step-round',
        'The fortress wakes',
        'The Emperor is gone, and those he trusted did it. Thanatos has the fortress, and it flies.',
    ],
    [
        'step-clouds',
        'The last hope',
        'The clouds round the Pure Land have parted. The great tree stands there, and may know what to do.',
    ],
    [
        'step-gates',
        'Before your eyes',
        'The fortress struck the tree before your eyes. What is left to do, only you can.',
    ],
];
const SO_FAR: ReferenceSection = {
    id: 'so-far',
    title: 'The Story So Far',
    defaultOpen: false,
    entries: TOLD.map(([past, title, text]) =>
        entry(past.replace('step-', 'far-'), title, text, past),
    ),
};

export const MANUAL_PAGES: readonly ReferenceSection[] = [
    BACKSTORY,
    SO_FAR,
    CAST,
    CONTROLS,
    HOW_TO_PLAY,
    OBSTACLES,
    MAGIC,
    BLOWS,
];

export const MANUAL: Manual = {
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: BACKSTORY.id, soFar: SO_FAR.id },
        { id: 'who', title: 'Who is who', kind: 'people', ref: CAST.id },
        { id: 'buttons', title: 'Controls', kind: 'controls', ref: CONTROLS.id },
        ON_SCREEN,
        { id: 'play', title: 'How to play', kind: 'people', ref: HOW_TO_PLAY.id },
        { id: 'ways', title: 'In the way', kind: 'obstacles', ref: OBSTACLES.id },
        { id: 'magic', title: 'Magic', kind: 'moves', ref: MAGIC.id },
        { id: 'blows', title: 'Charged blows', kind: 'moves', ref: BLOWS.id },
        { id: 'foes', title: 'Enemies', kind: 'bestiary', ref: FOES_REFERENCE.id },
    ],
};
