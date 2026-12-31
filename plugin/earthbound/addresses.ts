/*
 * Where the game keeps things. Each address was read in two places that don't copy each other
 * (README.md names them) and is held against the cartridge by cartridge.test.ts.
 */

/** In the cartridge, by the console's own addresses. */
export const ROM = {
    /** eight pointers of four bytes: a row of the world is in the list of its last three bits */
    rows: 0xc42f64,
    /** two more bits for each block: rows 0 to 3 of eight, and rows 4 to 7 */
    highBits: [0xd75000, 0xd78000],
    /** a byte for each sector: five bits for its tiles, three for its colours */
    sectorTiles: 0xd7a800,
    /** a word for each sector: what kind of place it is, and which town */
    sectorKinds: 0xd7b200,
    /** 32 words: which of the twenty sets of drawings a set of tiles uses */
    drawings: 0xef101b,
    graphics: 0xef105b,
    blocks: 0xef10ab,
    palettes: 0xef10fb,
    behaviours: 0xef117b,
    /** which blocks stand in for which once something has happened: a pointer for each drawing */
    changes: 0xd01598,
    /** for each square of 256 by 256: where its doors are listed */
    doors: 0xd00000,
    /** for each square of 256 by 256: which people and things stand in it, and where */
    placements: 0xcf61e7,
    /** 17 bytes for each of them */
    people: 0xcf8985,
    /** 39 bytes for each thing one can carry */
    things: 0xd55000,
    /** the middles of the eight places where the melody is heard, in tiles: across, then down */
    sanctuaries: 0xc4de78,
    /** seven things for each shop */
    shops: 0xd576b2,
} as const;

/** In the console's work RAM, from its start. */
export const RAM = {
    /** a byte that goes on at every frame */
    frames: 0x0002,
    /** what the figure he leads is doing, a word: 0xffff where nobody is led, as at the title and the list of saves */
    leader: 0x0a92,
    /** two words: the tiles and the colours that are loaded, 0xffff each while they are being loaded anew */
    tiles: 0x436e,
    colours: 0x4370,
    /** not nothing while a fight is on */
    fighting: 0x9643,
    /** the save as it is in play, to the end of the story's marks */
    save: 0x97f5,
} as const;

/** In the save, from its start. */
export const SAVE = {
    money: 0x3c,
    bank: 0x40,
    /** 36 things with Escargo Express */
    stored: 0x56,
    /** six: who walks with him, in order. One to four are the friends, the rest are guests */
    party: 0x7a,
    x: 0x82,
    y: 0x86,
    facing: 0x8a,
    partySize: 0xae,
    /** a record for each of the four */
    people: 0x1d9,
    story: 0x413,
} as const;
export const STORED = 36;
export const STORY_BYTES = 128;
export const SAVE_BYTES = SAVE.story + STORY_BYTES;

/** In a person's record, from its start. */
export const PERSON = {
    bytes: 0x5f,
    level: 0x05,
    maxHp: 0x0a,
    maxPp: 0x0c,
    things: 0x23,
    /** four places: the number of the thing among theirs, from one */
    worn: 0x31,
    /** what the meter shows as it rolls; what it rolls to is a word further on */
    hp: 0x45,
    pp: 0x4b,
} as const;
export const CARRIED = 14;
