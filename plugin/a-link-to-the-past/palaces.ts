/* The game's dungeons, by its own number for each, and what the app calls them. */

export const ROOM_PX = 512;
/** rooms to a row of the game's own numbering */
export const ROOMS_ACROSS = 16;

export interface Palace {
    readonly number: number;
    readonly id: string;
    readonly name: string;
}

const NAMES: readonly string[] = [
    'Sanctuary and Sewers',
    'Hyrule Castle',
    'Eastern Palace',
    'Desert Palace',
    'Castle Tower',
    'Swamp Palace',
    'Palace of Darkness',
    'Misery Mire',
    'Skull Woods',
    'Ice Palace',
    'Tower of Hera',
    'Thieves’ Town',
    'Turtle Rock',
    'Ganon’s Tower',
];
/* an id reaches the page before its place does, so it says no name */
export const PALACES: readonly Palace[] = NAMES.map((name, i) => ({
    number: i * 2,
    id: `dungeon-${i + 1}`,
    name,
}));
export const findPalace = (number: number): Palace | undefined =>
    PALACES.find(palace => palace.number === number);
