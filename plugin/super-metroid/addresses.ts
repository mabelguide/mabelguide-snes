/*
 * Where the cartridge keeps what is read: facts from two public sources, a disassembly
 * (InsaneFirebat/sm_disassembly) and a port (snesrev/sm), both of this very cartridge by its sha1.
 * Every address below was found in both. No code or data of the game is here.
 *
 * Seen on the screen in the title's ten demos on 2026-12-30 (verify/super-metroid-demos.steps; Snes9x in RetroArch), in
 * 21 pictures, each beside what was read that second: the room, its area and place, the screens she has been on, what
 * the game is doing (the title is 1, a demo 42), items (Varia, Gravity, Grappling Beam, X-Ray Scope), energy, missiles
 * (which went from 5 to 0), super missiles, power bombs, the most of each, the way she faces, x and y.
 * And in saves players shared, the same day (README, "Verification"): energy below its most, the reserve, every beam
 * and worn thing beside the game's own item page, play, the pause screen and a door gone through; a yellow door's bit
 * and an item's bit as she opened the one and took the other; bosses and map stations beside the game's own map.
 * Not seen yet: what has happened (`events`) changing, and a boss's or a map station's mark being made.
 */

/** Offsets into work RAM, whose first byte the console has at 7E:0000. */
export const RAM = {
    /** counts each turn of the game, a word */
    frame: 0x5b6,
    /** the room she is in, by its address in its bank (a word) */
    room: 0x79b,
    area: 0x79f,
    /** the room's place on its area's map, in screens (words) */
    roomX: 0x7a1,
    roomY: 0x7a3,
    /** its size, in screens (words) */
    roomWidth: 0x7a9,
    roomHeight: 0x7ab,
    /** the screens of this area she has been on: a bit each */
    explored: 0x7f7,
    /** what the game is doing: play, a door, the pause screen, the title (a word) */
    gameState: 0x998,
    /** what she has found, worn or not: a bit each (words) */
    items: 0x9a4,
    beams: 0x9a8,
    /** the same bits, for what of it is switched on */
    itemsOn: 0x9a2,
    beamsOn: 0x9a6,
    energy: 0x9c2,
    energyMax: 0x9c4,
    missiles: 0x9c6,
    missilesMax: 0x9c8,
    superMissiles: 0x9ca,
    superMissilesMax: 0x9cc,
    powerBombs: 0x9ce,
    powerBombsMax: 0x9d0,
    reserveMax: 0x9d4,
    reserve: 0x9d6,
    /** which way she faces: 4 is left, 8 is right (a byte) */
    facing: 0xa1e,
    /** not 0 once the last fight gives her its beam: the game then sets `beamsOn` itself, and leaves `beams` (a word) */
    lastBeam: 0xa76,
    /** the middle of her, in the room's pixels (words) */
    x: 0xaf6,
    y: 0xafa,
    /** who is in the room with her: 32 of them, as `ENEMY` has it */
    enemies: 0xf78,
    /** the same screens for every area, 256 bytes each, as they were when she last left it */
    exploredBefore: 0xcd52,
    /** a bit for each thing that has happened */
    events: 0xd820,
    /** a byte for each area */
    bosses: 0xd828,
    /** a bit for each item in the ground, and one for each door that isn't blue */
    itemsTaken: 0xd870,
    doorsOpened: 0xd8b0,
    /** a byte for each area whose map she was given */
    mapStations: 0xd908,
} as const;

/** One of those in the room: words, by offset, and what some of their bits and numbers say. */
export const ENEMY = {
    bytes: 0x40,
    /** which kind it is, by the address of its record in the cartridge; 0 is nobody */
    kind: 0x00,
    /** the middle of it, in the room's pixels */
    x: 0x02,
    y: 0x06,
    is: 0x0e,
    health: 0x14,
    /** counts down while it flashes from a hit */
    flash: 0x24,
    /** which part of a thing of several parts it is, in some kinds */
    part: 0x3e,
    /** bits of `is` */
    unseen: 0x0100,
    gone: 0x0200,
    untouched: 0x0400,
    /** the kind that digs, of seven parts */
    digger: 0xf07f,
    /** the last of all, who stands up again */
    brain: 0xec3f,
} as const;

/**
 * What they throw, and what trails behind one of them: 18 at most, a word for each of these, one
 * after another in work RAM.
 */
export const THROWN = {
    most: 18,
    kind: 0x1997,
    /** its colours and its first tile */
    look: 0x19bb,
    x: 0x1a4b,
    y: 0x1a93,
    drawing: 0x1b6b,
    /** the bank their drawings are in, and the word of one that isn't drawn */
    drawings: 0x8d0000,
    noDrawing: 0x8000,
    botwoonsTail: 0xeba0,
} as const;

export const AREAS = 7;
export const EXPLORED_BYTES = 0x100;
export const TAKEN_BYTES = 0x40;
export const EVENT_BYTES = 3;

/** Which of the two halves of `explored`, which byte and which bit a screen of the map has. */
export function exploredBit(column: number, row: number): { index: number; mask: number } {
    /* the game's own map starts a row above the rooms' own count */
    const index = (column & 0x20) * 4 + (row + 1) * 4 + ((column & 0x1f) >> 3);
    return { index, mask: 0x80 >> (column & 7) };
}

/** What has happened, by the bit of `events`. */
export const EVENT = { zebesAwake: 0x00, escape: 0x0e } as const;

/** Bits of an area's byte of `bosses`. */
export const BOSS = { main: 1, second: 2, torizo: 4 } as const;

export const ROM = {
    /** the record of each kind of enemy, by its number (`ENEMY_RECORD`), and what hurts it */
    enemies: 0xa00000,
    enemyHurts: 0xb40000,
    /** the first room of the planet, and of the station before it: every other is a door away */
    landingSite: 0x8f91f8,
    ceres: 0x8fdf45,
    rooms: 0x8f0000,
    doors: 0x830000,
    /** a word for each tile set: where its three parts are named */
    tileSets: 0x8fe7a7,
    /** the tiles and blocks every room shares */
    sharedTiles: 0xb98000,
    sharedBlocks: 0xb9a09d,
    /** for each kind of slope, how far down each of its 16 columns the ground starts */
    slopes: 0x948b2b,
    /** the last room of the station: its only picture is of what flies out of it */
    ceresLast: 0x8fe0b5,
    /** what is placed in rooms: for each id, what makes it and then the list it goes by */
    things: 0x840000,
    /** the tiles of the items that have their own */
    itemTiles: 0x890000,
    /** where a room's list of beings is, 16 bytes each */
    beings: 0xa10000,
    /** the open sky's parts from the top down, a word for each screen: over land, and over the sea */
    skyOverLand: 0x88ad9c,
    skyOverSea: 0x88ada6,
    skyBank: 0x8a0000,
    /** where each area's own map is, three bytes for each */
    areaMaps: 0x82964a,
    /** a word for each area: which squares its map station shows, a bit each, as `exploredBit` has them */
    stationMaps: 0x829717,
    /** what is drawn over play: its tiles, its four rows of words, its digits and three pictures */
    displayTiles: 0x9ab200,
    display: 0x80988b,
    displayDigits: 0x809dbf,
    displayMissiles: 0x8099a3,
    displaySupers: 0x8099af,
    displayBombs: 0x8099b7,
} as const;

/** One kind of enemy's record in the cartridge. */
export const ENEMY_RECORD = {
    colours: 0x02,
    health: 0x04,
    /** what its touch costs her in her first suit */
    touch: 0x06,
    bank: 0x0c,
    /** the list of what each weapon does to it; 0 is the list most share */
    hurts: 0x3c,
    hurtsOfMost: 0xec1c,
} as const;

/** The routines a room's state names, that say which sky it draws. */
export const ROOM_CODE = { skyOverLand: [0xc116, 0xc120], skyOverSea: [0xc11b] } as const;

/** What tells one state of a room from another, and what each check is of. */
export const STATE_CHECK = {
    otherwise: 0xe5e6,
    door: 0xe5eb,
    mainBoss: 0xe5ff,
    event: 0xe612,
    boss: 0xe629,
    morphBall: 0xe640,
    morphBallAndMissiles: 0xe652,
    powerBombs: 0xe669,
    speedBooster: 0xe678,
} as const;

/** Things placed in rooms, by the id the game's own lists have. */
export const PLACED = {
    mapStation: 0xb6d3,
    energyStation: 0xb6df,
    missileStation: 0xb6eb,
    saveStation: 0xb76f,
    elevator: 0xb70b,
    /** the first of 21 items in the open; then the same 21 in an orb, and hidden in a block */
    firstItem: 0xeed7,
    /** doors that open to more than a shot: one id for each way it faces (left, right, up, down) */
    greyDoor: 0xc842,
    yellowDoor: 0xc85a,
    greenDoor: 0xc872,
    redDoor: 0xc88a,
    /** a gate that is down until a shot hits the block beside it */
    gate: 0xc82a,
    /** a grey door of its own, in one room */
    torizoDoor: 0xbaf4,
    eyeDoorRight: 0xdb4c,
    eyeDoorLeft: 0xdb5a,
} as const;

/** bytes from one door's id to the next one's */
export const DOOR_ID_BYTES = 6;
export const DOOR_WAYS = 4;
/** bytes from one item's id to the next one's */
export const ITEM_ID_BYTES = 4;

/**
 * Who a room's list of beings can name that the save keeps as beaten, and the bit it does by.
 */
export const BOSSES = [
    { being: 0xe2bf, name: 'Kraid', mask: BOSS.main },
    { being: 0xe4bf, name: 'Phantoon', mask: BOSS.main },
    { being: 0xde3f, name: 'Draygon', mask: BOSS.main },
    { being: 0xe17f, name: 'Ridley', mask: BOSS.main },
    { being: 0xe13f, name: 'Ridley', mask: BOSS.main },
    { being: 0xdf3f, name: 'Spore Spawn', mask: BOSS.second },
    { being: 0xddbf, name: 'Crocomire', mask: BOSS.second },
    { being: 0xf293, name: 'Botwoon', mask: BOSS.second },
    { being: 0xec3f, name: 'Mother Brain', mask: BOSS.second },
    { being: 0xeeff, name: 'Bomb Torizo', mask: BOSS.torizo },
    { being: 0xef7f, name: 'Golden Torizo', mask: BOSS.torizo },
] as const;
