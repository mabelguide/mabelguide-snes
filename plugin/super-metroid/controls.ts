import type { Catalogue, Condition, ReferenceEntry } from '@mabelguide/sdk';

/*
 * The buttons as a new game sets them (the words at 09B2 of work RAM, where its option screen keeps
 * the player's own), and the moves that take more than one. A button is called what is printed on it.
 * Each row names the pad's own buttons, so the page draws them: the page leaves its label out, so the way to press is in
 * `withDirection` or opens the detail.
 */

type Section = Catalogue['reference'][number];
type Row = NonNullable<ReferenceEntry['rows']>[number];

/** How a thing is worked, as a row on its page. */
export const pressed = (buttons: string): { rows: Row[] } => ({
    rows: [{ label: 'Buttons', detail: buttons }],
});

const BUTTONS: ReadonlyArray<readonly [id: string, title: string, rows: readonly Row[]]> = [
    [
        'moving',
        'To move',
        [
            { label: 'Left, Right', buttons: ['dpad'], short: 'Walk, roll', detail: 'Left or right: walk. As a ball: roll' },
            { label: 'B', buttons: ['B'], when: ['held'], short: 'Run', detail: 'Held with left or right: run' },
            { label: 'A', buttons: ['A'], short: 'Jump', detail: 'Jump: the longer you hold it, the higher. On the move: a spinning jump' },
            { label: 'Down', buttons: ['dpad'], withDirection: 'down', short: 'Crouch, roll up', detail: 'Crouch. Again, once you can: roll up. Up is the way back' },
        ],
    ],
    [
        'shooting',
        'To shoot',
        [
            { label: 'X', buttons: ['X'], short: 'Fire, lay a bomb', detail: 'Fire what is picked. As a ball: lay a bomb, once you have them' },
            { label: 'Select', buttons: ['select'], short: 'Next weapon', detail: 'Pick the next thing at the top of the screen, and after the last your beam again' },
            { label: 'Y', buttons: ['Y'], short: 'Back to your beam', detail: 'Back to your beam at once' },
        ],
    ],
    [
        'aiming',
        'To aim',
        [
            { label: 'Up', buttons: ['dpad'], withDirection: 'up', short: 'Aim up', detail: 'Straight up; on the run, up at a slant' },
            { label: 'R', buttons: ['R'], when: ['held'], short: 'Aim up at a slant', detail: 'Up at a slant, standing or running' },
            { label: 'L', buttons: ['L'], when: ['held'], short: 'Aim down at a slant', detail: 'Down at a slant, standing or running' },
            { label: 'Down', buttons: ['dpad'], withDirection: 'down', short: 'Aim down', detail: 'In the air: straight down' },
        ],
    ],
    [
        'stopping',
        'To stop and look',
        [
            {
                label: 'Start',
                buttons: ['start'],
                short: 'Map, and what you wear',
                detail: 'The game’s own map. From there R goes to what you wear, where a thing can be switched off',
            },
        ],
    ],
];

/** said where a page gives buttons and isn't the page of them */
export const NEW_GAME_BUTTONS =
    'The buttons are those a new game sets. The game’s option screen can change them.';

export const CONTROLS: Section = {
    id: 'controls',
    title: 'Controls',
    pad: 'snes',
    intro: 'As a new game sets them. The game’s option screen can change them, and Mabel doesn’t see that.',
    entries: BUTTONS.map(([id, title, rows]) => ({ id, title, rows: [...rows] })),
};

interface Move {
    readonly id: string;
    readonly title: string;
    readonly text: string;
    readonly buttons: string;
    /** told of from here on; without it, from the start */
    readonly when?: Condition;
}

/* any of the four that change a charged shot */
const ANOTHER_BEAM: Condition = {
    any: ['ice_beam', 'wave_beam', 'spazer', 'plasma_beam'].map(id => ({ has: id })),
};

const MOVE_LIST: readonly Move[] = [
    {
        id: 'wall-jump',
        title: 'Off the wall',
        text: 'Spin into a wall, press away from it, and the moment she turns press jump. No item needed. Three small green creatures in Brinstar show how.',
        buttons: 'Away from the wall, then A',
    },
    {
        id: 'bomb-jump',
        title: 'Higher as a ball',
        text: 'A bomb throws you up a little. Lay the next one just before you come down on it and you keep rising.',
        buttons: 'X, again each time before you land on it',
        when: { has: 'bombs' },
    },
    {
        id: 'bomb-spread',
        title: 'Five at once',
        text: 'Hold fire until the shot is full, and roll up without letting go: five bombs fly out around you.',
        buttons: 'X held, then Down twice',
        when: { all: [{ has: 'charge_beam' }, { has: 'bombs' }] },
    },
    {
        id: 'shinespark',
        title: 'Straight up',
        text: 'Run until you flash, press down, and you glow for a moment. Jump then and you fly until you hit something. It costs energy. A big bird in Brinstar shows how.',
        buttons: 'B held and a direction, then Down, then A',
        when: { has: 'speed_booster' },
    },
    {
        id: 'beam-bombs',
        title: 'A shot with a power bomb in it',
        text: 'Leave two beams switched on: the one that charges, and one other. Pick power bombs and hold fire for longer than a full shot takes. It goes off around you by itself, in another way for each beam, and takes one power bomb.',
        buttons: 'Select to power bombs, then X held',
        when: { all: [{ has: 'charge_beam' }, { counter: 'powerBombsMax', gte: 1 }, ANOTHER_BEAM] },
    },
    {
        id: 'crystal-flash',
        title: 'All your energy back',
        text: 'With 50 energy or less, nothing in reserve, and ten each of missiles, super missiles and power bombs left after it: lay a power bomb as a ball, then hold all of these, without moving, until it has gone off.',
        buttons: 'X, then L, R, Down and X held',
        when: { counter: 'powerBombsMax', gte: 10 },
    },
];

export const MOVES: Section = {
    id: 'tricks',
    title: 'Moves nobody tells you',
    intro: NEW_GAME_BUTTONS,
    entries: MOVE_LIST.map(({ id, title, text, buttons, when }) => ({
        id,
        title,
        summary: text,
        ...pressed(buttons),
        ...(when ? { revealWhen: when } : {}),
    })),
};
