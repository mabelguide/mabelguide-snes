/*
 * Where the game keeps things in the cartridge, by the console's own addresses. README.md names
 * the source of each and what on the cartridge bears it out.
 */

export const ROM = {
    /** lists of packed blocks, a bank each: a word for each block, the first right behind them */
    tiles: { first: 0xca0000, banks: 11 },
    tilemaps: { first: 0xd60000, banks: 5 },
    ground: { first: 0xdb0000, banks: 2 },
    metatiles: { first: 0xfb0000, banks: 3 },
    /** three bytes: which layers are shown, which are mixed in, and how */
    screens: 0xdd0000,
    /** 18 bytes for each room */
    rooms: 0xdd0040,
    /** 15 bytes for each set of graphics */
    graphics: 0xdd2440,
    /** where the list of ways out begins, in its own bank: a word for each room */
    ways: 0xdd0034,
    /** the same for the floors that start something */
    floors: 0xe0e000,
    /** and for the people and things */
    things: 0xd48000,
    /** the colour behind it all, then seven rows of fifteen */
    colours: 0xe4a000,
    /** the row that every room has */
    ownColours: 0xfdff02,
    /** rows of colours that a script puts in the place of a room's own */
    colourRows: 0xf7a000,
    /** the events' three banks: a word for each at the start of its bank, numbered through */
    events: [0xde0000, 0xdf0000, 0xe00000],
    /** the first and the last event that sets him down in a place chosen on the map of the world */
    fromWorld: { first: 3841, last: 3870 },
    /** 15 letters for each thing one can carry */
    thingNames: 0xfa46ef,
    /** 18 bytes for each: what it does, who can wear it, what it adds */
    thingFacts: 0xfa014d,
    /** the game's own line for each thing: a word for each */
    thingLines: 0xfa2f20,
    /** the special moves: 12 bytes for each, and a line for each of the first 27 */
    spells: 0xfa20f1,
    spellLines: 0xfa2b80,
    /** the enemies, and what each leaves: a word for each to its record; and 13 letters for each */
    foes: 0xf90026,
    foeRewards: 0xf9142a,
    foeNames: 0xf992d1,
    /** how people, things and enemies look: seven bytes for each look a room names, its sprite first;
     *  each sprite; the pictures and colours, and the poses, that a sprite names */
    looks: 0xddb800,
    sprites: { records: 0xe50000, pictures: 0xe51800, poses: 0xe52000 },
    /** which enemies a fight may bring: four bytes for each pack, and 26 for each line-up */
    packs: 0xf9222a,
    lineUps: 0xf9c000,
    /** what a cell of the ground can be: two lists of 1,024, six bytes each */
    grounds: [0xfdc000, 0xfdd800],
} as const;

export const ROOMS = 512;

/*
 * Where the running game keeps things, by the console's own addresses. While a fight runs its
 * figures lie where the field's were, and the field's wait in `fight.kept` (README.md).
 */
export const RUNNING = {
    /** where the interrupt goes, three bytes: each part of the game has its own */
    part: 0x7e0009,
    /** not 0: the scenes before the title, which play real rooms by themselves */
    isDemo: 0x7e0042,
    /** which of the pages runs, while the part is the pages' */
    page: 0x7e0058,
    /** the room, then how many walk with him, then who */
    room: 0x003030,
    /** the picture: 0 is dark */
    light: 0x003180,
    field: { hero: 0x402000, story: 0x403040, chests: 0x403d80 },
    /** who and what the room has beside him, 96 bytes each: how many, and for each of the pictures
     *  they use 12 bytes, its sprite first */
    things: { count: 0x003100, first: 0x4022a0, sprites: 0x003490 },
    fight: {
        /** the second byte's top bit: the fighters are up */
        state: 0x7e0700,
        points: 0x7efa0c,
        /** three of them, 128 bytes each */
        members: 0x7efa80,
        /** eight, laid out as the members are */
        foes: 0x7efc00,
        kept: { hero: 0x7f6000, story: 0x7f7040, chests: 0x7f76b0 },
    },
    /** what a saved game holds first: the five, then the bag, then the coins */
    save: 0x7ff800,
} as const;
