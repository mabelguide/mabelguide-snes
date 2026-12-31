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
    /** 15 letters for each thing one can carry */
    thingNames: 0xfa46ef,
    /** what a cell of the ground can be: two lists of 1,024, six bytes each */
    grounds: [0xfdc000, 0xfdd800],
} as const;

export const ROOMS = 512;
