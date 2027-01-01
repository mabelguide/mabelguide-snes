/*
 * Where the cartridge and the running game keep what is read: facts from public sources, named in
 * README.md with what was checked of each against this very cartridge. No code or data of the game
 * is here.
 */

export const ROM = {
    /** 33 bytes for each map: its name, what it is drawn from, and its size */
    maps: 0xed8f00,
    /** 128 colours for each */
    palettes: 0xedc480,
    tileKinds: { pointers: 0xd9cd10, base: 0xd9a800, pointerBytes: 2 },
    /** a layer's tiles, a byte each */
    layers: { pointers: 0xd9cd90, base: 0xd9d1b0, pointerBytes: 3 },
    /** the four small tiles that make each of a layer's 256 */
    tileSets: { pointers: 0xdfba00, base: 0xde0000, pointerBytes: 3 },
    graphics: { pointers: 0xdfda00, base: 0xdfdb00, pointerBytes: 3 },
    /** the third layer's small tiles, with their colours before them */
    thirdGraphics: { pointers: 0xe6cd60, base: 0xe68780, pointerBytes: 3 },
    /** tiles that move: for each set, 10 bytes a tile, its speed and then its four pictures */
    movingTiles: { pointers: 0xc091d5, base: 0xc091ff, pointerBytes: 2 },
    movingGraphics: 0xe60000,
    thirdMoving: { pointers: 0xc0979f, base: 0xc097ad, pointerBytes: 2 },
    thirdMovingGraphics: { pointers: 0xe6cda0, base: 0xe6cdc0, pointerBytes: 3 },
    /** how the layers are laid on each other: three bytes for each way */
    blending: 0xc0fe00,
    /** how far the second and third layers go when the first goes a tile: eight bytes for each way */
    scrolling: 0xc0fe40,
    /** the names of places, in the game's own letters */
    placeNames: { pointers: 0xe68400, base: 0xcef100, pointerBytes: 2 },
    chests: { pointers: 0xed82f4, base: 0xed8634, pointerBytes: 2 },
    people: { pointers: 0xc41a10, base: 0xc41a10, pointerBytes: 2 },
    doors: { pointers: 0xdfbb00, base: 0xdfbb00, pointerBytes: 2 },
    /** places on the ground that start something: five bytes each */
    triggers: { pointers: 0xc40000, base: 0xc40000, pointerBytes: 2 },
    /** what a trigger or a person starts is counted from here */
    scripts: 0xca0000,
    shops: 0xc47ac0,
    itemNames: 0xd2b300,
    longDoors: { pointers: 0xedf480, base: 0xedf480, pointerBytes: 2 },
    /** 32 bytes for each of 384 enemies; what can be stolen from it and what it leaves, 4 bytes; its
     * name, 10 letters */
    foes: 0xcf0000,
    foeItems: 0xcf3000,
    foeNames: 0xcfc050,
    /** who is met together: 15 bytes for each of 576, and 4 more of how it is fought */
    battles: 0xcf6200,
    battleRules: 0xcf5900,
    /** what each enemy does in its turns, and when it is hit */
    foeOrders: { pointers: 0xcf8400, base: 0xcf8700, pointerBytes: 2 },
    /** 4 bytes for each thing bet: whom it is fought against, and what it wins */
    bets: 0xdfb600,
    /** by chance: four battles to a group, and each map's group */
    chanceGroups: 0xcf4800,
    /** a group for each kind of ground in each of a world's 64 parts, one world after the other */
    worldGroups: 0xcf5400,
    mapGroups: 0xcf5600,
    /** 5 bytes for each enemy, then for each esper: where its picture is, its colours, its shape */
    pictures: 0xd27000,
    pictureColours: 0xd27820,
    /** where the shapes of 8 by 8 tiles start, then where those of 16 by 16 do */
    shapes: 0xd2a820,
    /** the drawings of enemies, and the espers' after them */
    foePictures: 0xe97000,
    /** 25 tiles of a face for each person, and its 16 colours */
    faces: 0xed1d00,
    faceColours: 0xed5860,
    /** 11 bytes for each esper: five times how fast and which spell */
    esperSpells: 0xd86e00,
    /** 30 bytes for each thing, and 14 for each spell */
    things: 0xd85000,
    spells: 0xc46ac0,
    /** what the game's own pages say of a thing, a spell, and what an esper gives at a level */
    thingWords: { pointers: 0xed7aa0, base: 0xed6400, pointerBytes: 2 },
    spellWords: { pointers: 0xd8cf80, base: 0xd8c9a0, pointerBytes: 2 },
    bonusWords: { pointers: 0xedffd0, base: 0xedfe00, pointerBytes: 2 },
    /** the letters of the menus, with the little picture before each thing's name among them */
    letters: 0xc47fc0,
    /** the tiles of a window's ground and frame, 32 bytes each, and their 16 colours */
    windows: 0xed0000,
    windowColours: 0xed1c00,
    /** six letters for each person */
    peopleNames: 0xc478c0,
} as const;

export const MAPS = 415;
export const MAP_BYTES = 33;

/** The two worlds and the current between them are the first maps, and are drawn another way. */
export const FIRST_FIELD = 3;

/** What is packed of each world: its 256 by 256 tiles, and what they are drawn from. */
export const WORLDS = [
    { tiles: 0xeed434, graphics: 0xef114f, palette: 0xd2ec00, kinds: 0xee9b14 },
    { tiles: 0xef6a56, graphics: 0xef4a46, palette: 0xd2ed00, kinds: 0xee9d14 },
] as const;

/** The running game's work RAM, from 7E0000. */
export const RAM = {
    /** in a field: which map, its low byte first, and whether another is being loaded */
    map: 0x82,
    loading: 0x84,
    /**
     * Out in a world: how he goes (1 the airship, 2 a chocobo, 3 on foot), and where, in 16ths of a
     * tile, however he goes. The game has his tile apart too, but it stands still while he rides.
     */
    travel: 0x20,
    worldX: 0x34,
    worldY: 0x38,
    /** which way a vehicle has turned: degrees to the left from north */
    turned: 0x73,
    /** which way he faces on foot */
    worldFacing: 0xf6,
    /** the time played: hours, minutes, seconds and frames, counted by every part of the game */
    time: 0x21b,
    /** the record of the map one is in, as the cartridge has it */
    mapRecord: 0x520,
    /** where in the list of people the one the player leads is, and that one's own place and facing */
    leader: 0x803,
    personX: 0x86a,
    personY: 0x86d,
    personFacing: 0x87f,
    /**
     * In a fight, two bytes for each of four places: who stands there (their number, then the place
     * of their record in the save), and what they have now. The save has it only once it is over.
     */
    fighters: 0x3ed8,
    fightHp: 0x3bf4,
    fightMp: 0x3c08,
    fightMaxHp: 0x3c1c,
    fightMaxMp: 0x3c30,
    /**
     * Whom they fight, in six places more of the same lists: their numbers in the cartridge, a word
     * each, written only as a fight is set up and when its script changes all six at once (C2/2C34,
     * from C2/24A1 and C2/50A4); and a bit for each that is there and alive.
     */
    foes: 0x2001,
    foesThere: 0x3a75,
    foeHp: 0x3bfc,
    foeMaxHp: 0x3c24,
    /** the jump the console takes at each frame: its bank is the part of the game that runs */
    partRunning: 0x1503,
    /** the save as it is in play, laid out as in the cartridge's own memory */
    save: 0x1600,
    /** the first layer's tiles, 256 to a row, and the two lists of how tiles behave */
    layer: 0x10000,
    tileKinds: 0x7600,
} as const;

/** Offsets into the save. */
export const SAVE = {
    people: 0x000,
    party: 0x250,
    gil: 0x260,
    steps: 0x266,
    items: 0x269,
    amounts: 0x369,
    espers: 0x469,
    /** how much of each of 54 spells each of 12 people has learned */
    spells: 0x46e,
    /** which of 512 battles were fought that can come again on the Veldt */
    met: 0x7dd,
    partyNow: 0x46d,
    chests: 0x840,
    events: 0x880,
    world: 0x960,
    mapNow: 0x964,
    checksum: 0x9fe,
} as const;
export const SAVE_BYTES = 0xa00;
export const CHEST_BYTES = 0x40;
export const MET_BYTES = 0x40;
export const EVENT_BYTES = 0xe0;
