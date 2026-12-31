import type { Catalogue, Manual, ReferenceEntry } from '@mabelguide/sdk';
import { beenIn } from './flags.js';
import { BOSS_ENTRIES, FOE_ENTRIES } from './foes.js';
import { BEAM_ENTRIES, WORN_ENTRIES } from './item-notes.js';
import { PEOPLE_ENTRIES } from './people.js';
import {
    ESCAPING,
    THE_FOUR,
    TUBE_BROKEN,
    WAY_DOWN_OPEN,
    ZEBES_AWAKE,
} from './story.js';

/*
 * A short manual in our own words: the story as far as she is, how to play, what she holds and whom
 * she has met. Each part waits for the save to say she has got there.
 */

type Section = Catalogue['reference'][number];
type When = ReferenceEntry['revealWhen'];

const entry = (id: string, title: string, summary: string, revealWhen?: When): ReferenceEntry => ({
    id,
    title,
    summary,
    ...(revealWhen ? { revealWhen } : {}),
});

const BACKSTORY: Section = {
    id: 'backstory',
    title: 'Before this',
    entries: [
        entry(
            'metroids',
            'Things that feed on life',
            'Metroids float, take hold, and drain whatever they hold. Pirates stole some and bred them as weapons, on a planet called Zebes. Samus Aran was hired to end that, and did.',
        ),
        entry(
            'hatchling',
            'The last one',
            'She was sent after the rest, on their own world. The last hatched in front of her and took her for its mother. She couldn’t shoot it, so she gave it to scientists on a space station.',
        ),
        entry(
            'call',
            'A call from the station',
            'She had hardly left when the station called for help. That is where you start.',
        ),
    ],
};

const SO_FAR: Section = {
    id: 'so-far',
    title: 'The story so far',
    entries: [
        entry(
            'taken',
            'Stolen again',
            'The winged one who leads the pirates took the hatchling and flew to Zebes. You landed in the rain. Their old base is empty.',
            { any: [0, 1, 2, 3, 4, 5].map(area => ({ flag: beenIn(area) })) },
        ),
        entry(
            'awake',
            'Someone noticed',
            'Since you picked up the ball and your first missiles, the pirates know you are here.',
            ZEBES_AWAKE,
        ),
        entry(
            'tube',
            'The way into the sea',
            'The glass tunnel is broken, and the flooded side of the planet lies open.',
            TUBE_BROKEN,
        ),
        entry(
            'four',
            'Four statues, no colour',
            'The four who held Zebes for the pirates are dead. Their statues barred the way to the new base.',
            { any: [{ all: [...THE_FOUR] }, WAY_DOWN_OPEN] },
        ),
        entry(
            'grown',
            'It remembered',
            'The hatchling had grown huge. It knew you, and gave its life to give you back yours. Now the planet is about to go.',
            ESCAPING,
        ),
    ],
};

const HOW_TO_PLAY: Section = {
    id: 'how-to-play',
    title: 'How to play',
    entries: [
        {
            id: 'buttons',
            title: 'The buttons',
            summary: 'As the game sets them on the console’s own pad. Its option screen can change them.',
            rows: [
                { label: 'A', detail: 'Jump. While running or moving: a spinning jump' },
                { label: 'X', detail: 'Fire. As a ball: a bomb' },
                { label: 'B', detail: 'Hold to run' },
                { label: 'Y', detail: 'Back to the beam from missiles or anything else' },
                { label: 'Select', detail: 'Missiles, super missiles, power bombs and the rest, in turn' },
                { label: 'L', detail: 'Aim down at a slant' },
                { label: 'R', detail: 'Aim up at a slant' },
                { label: 'Down', detail: 'Crouch; again, roll up. In the air: aim straight down' },
                { label: 'Start', detail: 'The game’s map, and what you wear' },
            ],
        },
        entry(
            'energy',
            'Energy',
            'Each tank holds 99 more. A reserve tank fills you up once you run out, if it is set to; it is empty when you find it. Enemies leave energy behind.',
        ),
        entry(
            'saving',
            'Saving',
            'Stand on the plate in a save station. Your ship saves too, and fills up everything.',
        ),
        entry(
            'hidden',
            'Hidden ways',
            'Shoot and bomb what looks like a dead end, floors and ceilings too. A block that needs something special shows its sign once you hit it.',
        ),
        entry(
            'wearing',
            'Wearing less',
            'On the second page of the start menu each thing you have found can be switched off and on.',
        ),
    ],
};

const DOORS: Section = {
    id: 'doors',
    title: 'Doors',
    entries: [
        ['blue', 'Blue', 'Any shot, or a bomb.'],
        ['red', 'Red', 'A super missile, or missiles: it takes five. After that it is blue for good.'],
        ['green', 'Green', 'One super missile.'],
        ['yellow', 'Yellow', 'A power bomb.'],
        ['grey', 'Grey', 'Nothing you shoot. It blinks and opens once the room is done with: mostly, when nothing in it is alive.'],
        ['eye', 'One with an eye', 'Three missiles, or a super missile, while the eye is open. Someone big is behind it.'],
    ].map(([id = '', title = '', needsText = '']) => ({ id: `door-${id}`, title, needsText })),
};

const MOVES: Section = {
    id: 'tricks',
    title: 'Moves nobody tells you',
    entries: [
        entry(
            'wall-jump',
            'Off the wall',
            'Spin into a wall, press away from it, and the moment she turns press jump. No item needed. Three small green creatures in Brinstar show how.',
        ),
        entry(
            'bomb-jump',
            'Higher as a ball',
            'A bomb throws you up a little. Lay the next one just before you come down on it and you keep rising.',
            { has: 'bombs' },
        ),
        entry(
            'shinespark',
            'Straight up',
            'Run until you flash, press down, and you glow for a moment. Jump then and you fly until you hit something. It costs energy. A big bird in Brinstar shows how.',
            { has: 'speed_booster' },
        ),
        entry(
            'crystal-flash',
            'All your energy back',
            'With 50 energy or less, nothing in reserve, and ten each of missiles, super missiles and power bombs left after it: lay a power bomb as a ball, then hold L, R, down and fire, without moving, until it has gone off.',
            { counter: 'powerBombsMax', gte: 10 },
        ),
    ],
};

export const REFERENCE: Section[] = [
    BACKSTORY,
    SO_FAR,
    { id: 'who', title: 'Who is who', entries: PEOPLE_ENTRIES },
    HOW_TO_PLAY,
    DOORS,
    MOVES,
    { id: 'worn', title: 'Suits and abilities', entries: WORN_ENTRIES },
    { id: 'beams', title: 'Beams', entries: BEAM_ENTRIES },
    { id: 'bosses', title: 'Bosses', entries: BOSS_ENTRIES },
    { id: 'enemies', title: 'Enemies', entries: FOE_ENTRIES },
];

export const MANUAL: Manual = {
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: 'backstory', soFar: 'so-far' },
        { id: 'who', title: 'Who is who', kind: 'people', ref: 'who' },
        { id: 'play', title: 'How to play', kind: 'people', ref: 'how-to-play' },
        { id: 'ways', title: 'Doors', kind: 'obstacles', ref: 'doors' },
        { id: 'moves', title: 'Moves', kind: 'people', ref: 'tricks' },
        { id: 'wear', title: 'Items', kind: 'items', ref: 'worn' },
        { id: 'shoot', title: 'Beams', kind: 'items', ref: 'beams' },
        { id: 'big', title: 'Bosses', kind: 'people', ref: 'bosses' },
        { id: 'small', title: 'Enemies', kind: 'people', ref: 'enemies' },
    ],
};
