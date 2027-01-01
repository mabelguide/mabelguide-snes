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
    /** 62 bytes for each of the 32 photographs: the mark of the save it makes, then where, across and down in tiles */
    photographs: 0xe12f8a,
    /** seven things for each shop */
    shops: 0xd576b2,
    /** 94 bytes for each enemy (FOE) */
    foes: 0xd59589,
    /** eight bytes for each fight: a pointer to who is in it, then when they run from him */
    fights: 0xd0c60d,
    /** for each square of 64 by 64: which of the lists of fights may begin there, 0 for none */
    wild: 0xd01880,
    wildLists: 0xd0b880,
    /** five bytes for each of the drawings of a fight: a pointer, a byte of no use, and its shape */
    foePictures: 0xce62ee,
    foeColours: 0xce6514,
    /** a pointer for each of the figures people walk about as: 16 drawings each, its shape before them */
    figures: 0xef133f,
    figureColours: 0xc30000,
    /** the windows' tiles, and the first of their five sets of colours */
    windowTiles: 0xe00000,
    windowColours: 0xe01fc8,
    /** two pointers for the letters a window is written in: how wide each is, and their shapes */
    letters: 0xc3f054,
    /** the title's picture, packed: its tiles, which goes where, its colours, and the sets its glow and its letters go through */
    title: {
        tiles: 0xe1b211,
        screen: 0xe1af7d,
        colours: 0xe1cde1,
        glow: 0xe1aefd,
        letters: 0xe1ae83,
    },
    /** 15 bytes for each strength of each PSI */
    psi: 0xd58a50,
} as const;

/** In an enemy's record, from its start. */
export const FOE = {
    bytes: 0x5e,
    name: 1,
    /** 1 an insect, 2 of metal: what the sprays and the powder hurt */
    type: 27,
    picture: 28,
    hp: 33,
    experience: 37,
    money: 41,
    /** how it walks about, by the number of the script */
    walks: 43,
    colours: 53,
    level: 54,
    offense: 56,
    defense: 58,
    /** a byte each: PSI Fire, PSI Freeze, flashes, paralysis, hypnosis. 0 is all of it, 3 next to none */
    resists: 63,
    /** what it does, by the number of the action: four it chooses from, and one as it falls */
    does: 70,
    dropRate: 87,
    drop: 88,
    /** what it starts a fight with: a shield of one of four kinds, asleep, and so on */
    startsWith: 89,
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
    /** how many enemies are in the fight, and a record for each fighter, his side first (FIGHTER) */
    foesInFight: 0x9f8a,
    fighters: 0x9fac,
    /** everybody who is drawn about him: a list of words for each thing that is known of them */
    figures: {
        /** what it is doing, 0xffff for nobody */
        doing: 0x0a62,
        x: 0x0b8e,
        y: 0x0bca,
        /** the person's own number; with its top bit, the fight a wild enemy brings */
        person: 0x2c9a,
        /** the enemy's own number, 0xffff for anybody else */
        foe: 0x2d12,
    },
    /** the save as it is in play, to the end of the story's marks */
    save: 0x97f5,
} as const;

/** the rest of the game's 30 are his own side */
export const FIGURES = 23;
/** In a fighter's record, from its start. */
export const FIGHTER = {
    bytes: 78,
    count: 32,
    /** the game's own number for the enemy, a word */
    id: 0,
    /** whether it is still in the fight */
    isIn: 12,
    /** 1 for an enemy */
    side: 14,
    hp: 17,
    maxHp: 21,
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
    /** four bytes: all the experience there is */
    experience: 0x06,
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
