/* The game's dungeons, by its own number for each, and what the app calls them. */

export const ROOM_PX = 512;
/** rooms to a row of the game's own numbering */
export const ROOMS_ACROSS = 16;

export interface Palace {
    readonly number: number;
    readonly id: string;
    readonly name: string;
    readonly firstRooms: readonly number[];
}

/** The rooms its ways in lead to, by a dungeon's place in the list: he has been in it once he was in one. */
const FIRST_ROOMS: ReadonlyArray<readonly number[]> = [
    [0x11, 0x12],
    [0x60, 0x61, 0x62],
    [0xc9],
    [0x63, 0x83, 0x84, 0x85],
    [0xe0],
    [0x28],
    [0x4a],
    [0x98],
    [0x56, 0x57, 0x58, 0x59, 0x67, 0x68],
    [0x0e],
    [0x77],
    [0xdb],
    [0x23, 0x24, 0xd5, 0xd6],
    [0x0c],
];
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
    firstRooms: FIRST_ROOMS[i] ?? [],
}));
export const findPalace = (number: number): Palace | undefined =>
    PALACES.find(palace => palace.number === number);
