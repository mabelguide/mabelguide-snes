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
    /** somebody's or something's looks: 16 bytes for each kind, and its fifteen colours */
    kinds: 0xd00000,
    kindColours: 0xc81000,
    /** the tiles begin in this bank, and the formations of enemies and of people in these */
    kindTiles: 0xd50000,
    foeFormations: 0xd30000,
    peopleFormations: 0xd20000,
    movementsOf: 0xd10000,
    /** a word: the one list of frames all people share */
    peopleFrames: 0xd0fff0,
    /** 12 bytes for each weapon, the enemies' own behind the heroes' */
    foeWeapons: 0xd01000,
    /** 29 bytes for each kind of enemy, and five of what it leaves */
    foes: 0xd01c00,
    foeDrops: 0xd03a50,
    /** ten bytes for each piece one can wear */
    armor: 0xd03ed0,
    /** a word each: what the things cost, and what each row of pieces does, a piece that is none first */
    goodPrices: 0xd8fb9c,
    armorPrices: [0xd8fbb4, 0xd8fbde, 0xd8fc08],
    /** a word for each keeper's list, into the same bank */
    stocks: 0xd8fc32,
    /** two bytes for each picture of a ring: which one, and its colours */
    ringPictures: 0xd8fd7e,
    ringTiles: 0xd28400,
    ringColours: 0xd2c900,
    /** words into their bank: the names of the things, and of the enemies */
    thingNames: 0xca0864,
    foeNames: 0xca099e,
    /** the bosses. A word for each kind: what is unpacked for one, and its colours. Both lists are in this bank */
    bossOrders: 0xc200ee,
    bossDyes: 0xcabe00,
    bossLists: 0xc10000,
    /** a word each, into this bank: sixteen colours, and how one looks and moves */
    bossColours: 0xd0bb24,
    bossLooks: 0xd0bc34,
    bossTables: 0xc20000,
    /** eight bytes for each packed picture, and a word for each movement, into the lists' bank */
    bossTiles: 0xd0bc52,
    bossMovements: 0xdbf9a8,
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
    /** top bit: the map has room for three others only, and something else lies behind them */
    fewOthers: 0x00ed,
    frames: 0x00f4,
    heading: 0x00f6,
    worldX: 0x00fa,
    worldY: 0x00fc,
    /** two top bits: the flight or the next map is about to begin, and `map` is already the next one */
    leaving: 0x00ff,
    /** what they wear and carry (carried.ts) */
    bags: 0xcc24,
    /** what each of the eight kinds of weapon is: how often it was forged, and who has it in hand */
    weapons: 0xcc54,
    /** what the player calls the three, 12 letters each */
    names: 0xcc00,
    money: 0xcc6a,
    /** 256 numbers in the low halves of as many bytes: what the save remembers of the story */
    marks: 0xcf00,
    /** what stands on the map, by the game's list of it: 48 entries */
    placed: 0xc800,
    /** three heroes' records, and nine behind them for whoever else is near */
    heroes: 0xe000,
} as const;
export const MOMENT_BYTES = RAM.leaving + 1 - RAM.moment;

/** In a hero's record, from its start. */
export const HERO = {
    bytes: 0x200,
    /** 0 while somebody isn't there yet, and this bit once the story has them leave */
    state: 0x00,
    gone: 0x80,
    x: 0x02,
    y: 0x04,
    facing: 0x10,
    /** who it is: 0x80, 0x81, 0x82 */
    kind: 0x180,
    level: 0x181,
    /** three bytes each: the experience the next level begins at, and how much there is */
    nextLevel: 0x17d,
    experience: 0x18d,
    hp: 0x182,
    maxHp: 0x184,
    mp: 0x186,
    maxMp: 0x187,
    /** how good they are with each kind of weapon, then with each spirit's magic: four bits each, the first in the
     * high half (C0:4422, D0:4E29) */
    skill: 0x1c0,
    magic: 0x1c4,
    /** the points toward the next level of each, a byte for each kind of weapon and each spirit (C0:43F7, D0:4E01): the spirits' are read by nobody yet */
    skillPoints: 0x1d0,
    magicPoints: 0x1d8,
    /** a byte for each of the eight spirits */
    spells: 0x1c8,
    /** the numbers of the pieces worn, three in a row: 0 for none */
    worn: 0x1e0,
    weapon: 0x1e3,
    weaponKind: 0x1e4,
} as const;

/** In anybody's record, from its start: a hero's is one of them. */
export const OTHER = {
    /** drawn or not, in the top bit */
    look: 0x0e,
    /** which entry of `RAM.placed` it came from, in bytes */
    placed: 0x34,
} as const;
export const RECORDS = { heroes: 3, others: 9, few: 3 } as const;

/** In an entry of what stands on the map. */
export const PLACED = {
    entries: 48,
    bytes: 16,
    /** top bit: it is in play, in the record the word behind says */
    state: 0x00,
    record: 0x02,
    event: 0x0e,
} as const;
