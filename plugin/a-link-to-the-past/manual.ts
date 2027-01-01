import { ENEMIES_REFERENCE } from './enemy-reference.js';
import { MOVES } from './moves.js';
import { ON_SCREEN } from './on-screen.js';
import type { Catalogue, Manual, ReferenceEntry } from '@mabelguide/sdk';
import { DARK_WORLD_SEEN } from './flags.js';
import { BOTTLE_ENTRIES, TOOL_ENTRIES, WORN_ENTRIES } from './item-notes.js';
import { ALL_CRYSTALS, pendant, PRINCESS_SAFE, PYRAMID_OPEN, WIZARD_BEATEN } from './story.js';

/*
 * A short manual in our own words: the story as far as he is, how to play, who he has met, and what
 * he holds. Each part waits for the save to say he has got there.
 */

type Section = Catalogue['reference'][number];

const BACKSTORY: Section = {
    id: 'backstory',
    title: 'Before you woke',
    entries: [
        {
            id: 'wish',
            title: 'The land next door',
            summary:
                'Beside Hyrule lies another land, and in it something that grants a wish. It doesn’t ask what kind of person is wishing.',
        },
        {
            id: 'seal',
            title: 'The way in was shut',
            summary:
                'A thief got there first, long ago. Seven wise people closed the way behind him, and it has held for as long as anyone knows.',
        },
        {
            id: 'adviser',
            title: 'The wizard at court',
            summary:
                'A wizard gives the orders in the castle now, and its guards are under his spell.',
        },
    ],
};

const ALL_PENDANTS = { all: [4, 2, 1].map(pendant) };
const SO_FAR: Section = {
    id: 'so-far',
    title: 'The story so far',
    entries: [
        {
            id: 'voice',
            title: 'A voice in the storm',
            summary:
                'A girl shut up in the castle called you in your sleep. Your uncle took his sword and went, and told you to stay in bed.',
        },
        {
            id: 'after-cell',
            title: 'Out of the cell',
            summary:
                'Zelda is hidden with the priest. The wizard is after seven girls, and she is one of them. One sword can stop his magic, and it wants three pendants.',
            revealWhen: PRINCESS_SAFE,
        },
        {
            id: 'three-pendants',
            title: 'A full set',
            summary: 'You carry all three. The sword in the woods will move for you now.',
            revealWhen: ALL_PENDANTS,
        },
        {
            id: 'other-side',
            title: 'The other side',
            summary:
                'You were too late for Zelda, and the wizard fell. You are in the land next door, bent out of shape by the thief’s wish. The seven girls are held here in crystal, one to a dungeon.',
            revealWhen: WIZARD_BEATEN,
        },
        {
            id: 'seven-free',
            title: 'Seven free',
            summary:
                'Together the seven can break the seal on the tower on Death Mountain. Whoever wished this land into shape sits behind it.',
            revealWhen: ALL_CRYSTALS,
        },
        {
            id: 'under-pyramid',
            title: 'Under the pyramid',
            summary:
                'The wizard was only ever a shape someone wore: Ganon. He has fled into the pyramid and has nowhere left to go.',
            revealWhen: PYRAMID_OPEN,
        },
    ],
};

const HOW_TO_PLAY: Section = {
    id: 'how-to-play',
    title: 'How to play',
    entries: [
        {
            id: 'buttons',
            title: 'The buttons',
            summary: 'As they are on the console’s own pad.',
            rows: [
                { label: 'Direction pad', detail: 'Walk, and swim once you can' },
                { label: 'B', detail: 'Swing the sword. Hold it, then let go: a spin' },
                { label: 'A', detail: 'Lift, throw, open, read, talk. Hold it to pull or push' },
                { label: 'Y', detail: 'Use the thing you picked in the menu' },
                { label: 'X', detail: 'The game’s own map' },
                { label: 'Start', detail: 'The menu: pick what Y does' },
                { label: 'Select', detail: 'Save, and go on or stop' },
                { label: 'L or R', detail: 'On the game’s own map: closer, or all of it' },
            ],
        },
        {
            id: 'hearts',
            title: 'Hearts',
            summary:
                'Four heart pieces make a heart, and each master leaves a whole one. Pots, bushes and enemies give small ones back.',
        },
        {
            id: 'magic',
            title: 'Magic',
            summary:
                'The green bar. Rods, medallions, the lamp and a few more drink from it; jars fill it up.',
        },
        {
            id: 'keys',
            title: 'Keys',
            summary:
                'A small one opens one locked door in its own dungeon, then it is gone. The dungeon’s big one opens the big chest and the big doors, as often as you like.',
        },
        {
            id: 'cracks',
            title: 'Cracks in walls',
            summary:
                'A bomb opens them. Set it down right against the crack, then stand well back.',
        },
        {
            id: 'two-lands',
            title: 'Two worlds, one map',
            summary:
                'Each spot in one has its match in the other. If something is out of reach here, stand on the same spot there and cross over.',
            revealWhen: { flag: DARK_WORLD_SEEN },
        },
    ],
};

const person = (
    id: string,
    title: string,
    summary: string,
    revealWhen?: ReferenceEntry['revealWhen'],
): ReferenceEntry => ({ id, title, summary, ...(revealWhen ? { revealWhen } : {}) });

const PEOPLE: Section = {
    id: 'people',
    title: 'Who is who',
    entries: [
        person('link', 'Link', 'You. You live with your uncle, south of the castle.'),
        person('uncle', 'Your uncle', 'He took his sword and went to the castle ahead of you.'),
        person('zelda', 'Zelda', 'The king’s daughter. She can speak to you without being there.'),
        person(
            'priest',
            'The priest',
            'He keeps the Sanctuary, and hid Zelda there.',
            PRINCESS_SAFE,
        ),
        person(
            'elder',
            'Sahasrahla',
            'An old man who knows the old stories, in hiding near the Eastern Palace. He speaks to you through tiles on dungeon walls.',
            PRINCESS_SAFE,
        ),
        person(
            'wizard',
            'Agahnim',
            'The wizard at court. He is after the seven girls whose families closed the way.',
            PRINCESS_SAFE,
        ),
        person(
            'thief',
            'The thief',
            'Ganon, who wished first. The land he wished over is his, and he wants yours next.',
            WIZARD_BEATEN,
        ),
    ],
};

export const REFERENCE: Section[] = [
    BACKSTORY,
    SO_FAR,
    HOW_TO_PLAY,
    MOVES,
    PEOPLE,
    { id: 'tools', title: 'Things to use', entries: TOOL_ENTRIES },
    { id: 'worn', title: 'Worn and carried', entries: WORN_ENTRIES },
    { id: 'in-bottles', title: 'Bottles', entries: BOTTLE_ENTRIES },
];

export const MANUAL: Manual = {
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: 'backstory', soFar: 'so-far' },
        { id: 'play', title: 'How to play', kind: 'people', ref: 'how-to-play' },
        { id: 'moves', title: 'Moves', kind: 'people', ref: 'moves' },
        ON_SCREEN,
        { id: 'who', title: 'People', kind: 'people', ref: 'people' },
        { id: 'use', title: 'Items', kind: 'items', ref: 'tools' },
        { id: 'wear', title: 'Equipment', kind: 'items', ref: 'worn' },
        { id: 'bottled', title: 'Bottles', kind: 'items', ref: 'in-bottles' },
        { id: 'foes', title: 'Enemies', kind: 'bestiary', ref: ENEMIES_REFERENCE.id },
    ],
};
