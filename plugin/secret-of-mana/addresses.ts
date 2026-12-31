/*
 * Where the game keeps things (README.md names where each was read), held against the cartridge by
 * cartridge.test.ts.
 */

/** In the cartridge, by the console's own addresses. */
export const ROM = {
    /** four bytes: how a map's two layers move */
    movements: 0xc80000,
    /** nine bytes: which layers a map shows, which are mixed, and the colour behind them */
    screens: 0xc80100,
    /** for each set of tiles, which row of the list after it names its eight moving pieces */
    movingSets: 0xc80400,
    movingPieces: 0xc80441,
    movingPictures: 0xdc8000,
    /** four bytes: a map, where one comes out on it and how */
    doors: 0xc83000,
    /** a word for each map, then the lists in the same bank */
    events: 0xc84000,
    pieces: 0xc85000,
    headers: 0xc87000,
    /** where each event's orders begin: the first half in this bank, the rest in the next */
    eventStarts: [0xc90000, 0xca0000],
    placeNames: 0xca0b82,
    /** four bytes for each way ground can be, and which of them each block of a set is */
    grounds: 0xcb0000,
    blockGrounds: 0xcb0400,
    blocks: 0xcb4000,
    colours: 0xcc8000,
    tileStarts: 0xcce270,
    tileSets: 0xcce27e,
    /** three words: from which piece on the next bank is used. The third is also piece 0's place */
    pieceBanks: 0xcd0000,
    piecePlaces: 0xcd0004,
    /** the world as it is seen in flight. For each sixteenth of it, a bit for each tile: set where
     * one can't land */
    noLanding: 0xc67600,
    worldTiles: 0xc60000,
    worldMaps: 0xc67780,
    worldTileRows: 0xc67d80,
    worldColours: 0xc67e00,
    worldBanks: 0xc67fc0,
    worldRows: 0xc68000,
} as const;

export const MAPS = 512;

/** In the console's work RAM, from its start. */
export const RAM = {
    /** the screen's mode: 0 in flight, not 0 on a map. Before a game is begun it is what the console
     * was filled with */
    screen: 0x0029,
    /** from here to `leaving` it is read in one go */
    moment: 0x00d4,
    /** a word: the led hero's record, from the first one's */
    leader: 0x00d4,
    map: 0x00dc,
    /** four low bits: which of the flights that go by themselves it is, 0 for the player's own */
    flight: 0x00e3,
    /** 1 to 15 while anything is seen, and more than that while it is off */
    brightness: 0x00e6,
    frames: 0x00f4,
    heading: 0x00f6,
    worldX: 0x00fa,
    worldY: 0x00fc,
    /** two top bits: the flight or the next map is about to begin, and `map` is already the next one */
    leaving: 0x00ff,
    /** what each of the eight kinds of weapon is: how often it was forged, and who has it in hand */
    weapons: 0xcc54,
    money: 0xcc6a,
    /** how many orbs may be had for each kind by now: none before the first of the kind is found */
    orbs: 0xcfc0,
    /** three records, one behind the other */
    heroes: 0xe000,
} as const;
export const MOMENT_BYTES = RAM.leaving + 1 - RAM.moment;

/** In a hero's record, from its start. */
export const HERO = {
    bytes: 0x200,
    /** 0 while somebody isn't there */
    state: 0x00,
    x: 0x02,
    y: 0x04,
    facing: 0x10,
    /** who it is: 0x80, 0x81, 0x82 */
    kind: 0x180,
    level: 0x181,
    hp: 0x182,
    maxHp: 0x184,
    mp: 0x186,
    maxMp: 0x187,
    /** a byte for each of the eight spirits */
    spells: 0x1c8,
    weaponKind: 0x1e4,
} as const;
