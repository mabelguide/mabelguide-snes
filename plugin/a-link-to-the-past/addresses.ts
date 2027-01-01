/*
 * Where the US cartridge keeps what is read: facts from public disassemblies of the game and its
 * published RAM maps, each checked against the game's own screen or its own picture of the place
 * (this game's README, Verification). No code or data of the game is here.
 */

/** Offsets into work RAM, whose first byte the console has at 7E:0000. */
export const RAM = {
    module: 0x10,
    submodule: 0x11,
    frame: 0x1a,
    indoors: 0x1b,
    y: 0x20,
    x: 0x22,
    facing: 0x2f,
    area: 0x8a,
    room: 0xa0,
    /** the save as it is in play; the offsets of SAVE are into this */
    save: 0xf000,
    colours: 0xc500,
    /** map16 numbers, a word each, 64 to a row */
    areaMap: 0x2000,
    animatedTiles: 0xa680,
    areaShown: 0x40a,

    /** which of the room's two layers lies over the other, or that one isn't drawn */
    layers: 0x414,
    entrance: 0x10e,
    palace: 0x40c,
    /** the floor he is on: 0 is 1F, 0xff is B1 */
    floor: 0xa4,
    /** the room whose doors and finds the next three are of: it lags as he changes rooms */
    roomLoaded: 0x48e,
    doorsOpened: 0x400,
    roomFinds: 0x402,
    quartersSeen: 0x408,
    /** where he was in the open when he went in */
    outsideY: 0xc148,
    outsideX: 0xc14a,
    outsideArea: 0xc14c,
    /** the top left corner of what is on the screen, a word each */
    screenX: 0xe2,
    screenY: 0xe8,
    /** which of a room's two levels he is on: 0 is the upper, 1 the one below it */
    level: 0xee,
    /** the thing Y does, by its place in the menu */
    picked: 0x202,
    /** the line at the top of the screen: a tilemap word each */
    display: 0xc700,
    /** everybody near him (BEING) */
    beings: 0xd00,
    /** how hard each class of harm hits each kind, once unpacked: sixteen bytes a kind */
    harmLevels: 0x16000,
    /** which of its lists an area's beings have their colours from, a byte an area */
    beingColours: 0xfd40,
    tileSet: 0xaa1,
    /** a room's two layers, 64 tilemap words to a row */
    upperLayer: 0x2000,
    lowerLayer: 0x4000,
    /** where each staircase to another room is, as a layer's word number */
    staircases: 0x6b0,
    /** twice how many of the staircases, counted from the first, go up; and how many there are */
    staircasesUp: 0x4a4,
    staircasesAll: 0x4a8,
    /** where each chest is, as an offset into a layer */
    chests: 0x6e0,
    chestsFound: 0x496,
    /** each door's kind, then where each is as an offset into a layer, then which way it is */
    doorKinds: 0x1980,
    doorsAt: 0x19a0,
    doorWays: 0x19c0,
    /** twice how many doors */
    doors: 0x460,
    /** the rooms its holes and its staircases lead to, a byte each: the holes' first */
    leadsTo: 0xc000,
    /** how each tile of the room behaves, a byte each, 64 to a row */
    behaviour: 0x12000,
} as const;

/** Sixteen of everybody near him, a byte each in each of these. */
export const BEING = {
    yLow: 0xd00,
    xLow: 0xd10,
    yHigh: 0xd20,
    xHigh: 0xd30,
    /** how far its own routine is */
    mind: 0xd80,
    /** each kind keeps its own things in these (enemy-signs.ts) */
    a: 0xd90,
    b: 0xda0,
    c: 0xdb0,
    /** how many turns its own routine has moved it */
    moved: 0xe80,
    e: 0xe90,
    clock: 0xec0,
    /** which of its pictures it shows */
    graphics: 0xdc0,
    state: 0xdd0,
    kind: 0xe20,
    health: 0xe50,
    /** which of a room's two levels it is on, as RAM.level */
    level: 0xf20,
} as const;
/** the states of one that is there to be met: about its business, and stunned or frozen */
export const LIVING: ReadonlySet<number> = new Set([9, 11]);

export const SAVE = {
    /** a word for each room */
    rooms: 0,
    /** a byte for each area */
    areas: 0x280,
    items: 0x340,
    sword: 0x359,
    shield: 0x35a,
    armour: 0x35b,
    bottles: 0x35c,
    rupees: 0x362,
    heartPieces: 0x36b,
    healthMax: 0x36c,
    health: 0x36d,
    magic: 0x36e,
    /** a word each, a bit for each dungeon from the top one down */
    compasses: 0x364,
    bigKeys: 0x366,
    maps: 0x368,
    keys: 0x36f,
    /** how often each bag was made bigger, up to 7 times */
    bombBag: 0x370,
    quiver: 0x371,
    pendants: 0x374,
    arrows: 0x377,
    crystals: 0x37a,
    /** what magic costs: 0 is all of it, 1 is half */
    magicCost: 0x37b,
    progress: 0x3c5,
    /** a bit for each of some people he has helped */
    helped: 0x3c9,
    dark: 0x3ca,
    /** who walks behind him */
    follower: 0x3cc,
    bytes: 0x3d0,
} as const;

/** the bit of an area's byte that says its heart piece, or other thing lying there, is taken */
export const AREA_ITEM_TAKEN = 0x40;

/** The cartridge's own routines that load an area, run in this order (overworld.ts). */
export const ROUTINE = {
    loadArea: 0x02ab08,
    loadSheets: 0x00d394,
    loadTiles: 0x00e19b,
    loadColours: 0x02c692,
    /** which pictures and colours the beings of each area have */
    beingsOfAreas: 0x00fc41,
    areaColours: 0x0ed5a8,
    backColours: 0x0ed618,
    finishColours: 0x02c65f,
    /** what shows where an area draws nothing: grass, or nothing on the mountain */
    openGround: 0x0bfe70,
    drawArea: 0x02eec5,
    /** the tiles of the menus, and with them the pictures of what he holds */
    loadMenuTiles: 0x00e2d0,
    /** lays out the line at the top of the screen from the save (on-screen.ts) */
    layDisplay: 0x0dfa70,

    /** the same for a room under a roof (palace-rooms.ts) */
    enter: 0x02d8b3,
    loadRoom: 0x01873a,
    loadRoomSheets: 0x00d337,
    loadRoomColours: 0x02c630,
    /** unpacks how hard each class of harm hits each kind */
    unpackHarms: 0x02fe71,
    /** a turn of the game for one being, and what goes before the first (enemy-pictures.ts) */
    startDrawing: 0x0683d3,
    oneBeing: 0x0684e2,
    behaviourOfTiles: 0x0e97d9,
    behaviourOfTileSet: 0x0e942a,
    behaviourOfRoom: 0x01b8bf,
} as const;

export const ROM = {
    /** four tilemap words for each map16 number */
    map16: 0x0f8000,
    /** how the ground behaves, a byte for each of 512 tiles */
    ground: 0x0e9459,
    /** not 0 for an area of one screen, 0 for one of four */
    isSmallArea: 0x02f88d,
    areaColourSet: 0x00fd1c,
    /** each area's list of what stands in it, by how far the story is */
    areaThings: [0x09c901, 0x09ca21],

    /** for each dungeon, where its floors' squares of 25 rooms start */
    floorSquares: 0x0af605,
    /** for each dungeon, which drawing the pause map uses for each room in those squares */
    roomDrawings: 0x0afbe4,
    /** the drawings, a tilemap word for each quarter */
    quarterDrawings: 0x0af009,
    /** for each dungeon, how many floors are below the ground (4 bits) and above it (4 bits) */
    floorCounts: 0x0af5d9,

    /** for each way in: the room it leads to (a word), and the dungeon that is (a byte) */
    entranceRooms: 0x02c813,
    entrancePalaces: 0x02d48b,
    /** where it puts him, by the game's own count of its pixels (a word) */
    entranceX: 0x02d063,
    entranceY: 0x02cf59,
    /** the doors out in the world: the area (a word), the block in it (a word) and the way in */
    doorAreas: 0x1bb96f,
    doorBlocks: 0x1bba71,
    doorEntrances: 0x1bbb73,
    /** the same for the holes he can drop into */
    holeAreas: 0x1bb826,
    holeBlocks: 0x1bb800,
    holeEntrances: 0x1bb84c,
    /** three rooms the pause map draws as another, then what it draws each as (words) */
    mapStandIns: 0x0ae7f9,
    /** which tile sheets go with a room's tile set */
    roomSheets: 0x02811e,
    /** every chest: its room (a word, its top bit set for a big one) and what is in it */
    chests: 0x01e96e,
    /** for each room, its list of who and what stands in it */
    roomThings: 0x09d62e,
    /** for each kind, the health it starts with, and how it hurts him by touch (4 bits) */
    healths: 0x0db173,
    touches: 0x0db266,
    /** what each class of harm takes, by how hard it hits: eight levels a class */
    harms: 0x0db8f1,
    /** what a touch takes from him, in eighths of a heart: for each way three, by what he wears */
    harmsToHim: 0x06f427,
    /** for each room, its list of what lies under its pots and blocks */
    roomPots: 0x01db69,
    /** what the pause menu draws for each thing he may hold: four tilemap words for each level of it,
     * by the id of its first level (items.ts) */
    itemPictures: {
        bow: 0x0df629,
        boomerang: 0x0df651,
        hookshot: 0x0df669,
        mushroom: 0x0df689,
        fire_rod: 0x0df6a1,
        ice_rod: 0x0df6b1,
        bombos: 0x0df6c1,
        ether: 0x0df6d1,
        quake: 0x0df6e1,
        lamp: 0x0df6f1,
        magic_hammer: 0x0df701,
        shovel: 0x0df711,
        bug_net: 0x0df731,
        book_of_mudora: 0x0df741,
        empty_bottle: 0x0df751,
        cane_of_somaria: 0x0df799,
        cane_of_byrna: 0x0df7a9,
        magic_cape: 0x0df7b9,
        magic_mirror: 0x0df7c9,
        power_glove: 0x0df7e9,
        pegasus_boots: 0x0df801,
        flippers: 0x0df811,
        moon_pearl: 0x0df821,
        fighters_sword: 0x0df839,
        fighters_shield: 0x0df861,
        green_mail: 0x0df881,
        /* a pendant's first level is the hollow it goes in, and none of these three has another */
        pendant_of_courage: 0x0df8f1,
        pendant_of_power: 0x0df8e1,
        pendant_of_wisdom: 0x0df8d1,
        compass: 0x0df8a1,
        big_key: 0x0df8b1,
        dungeon_map: 0x0df8c9,
        heart_piece: 0x0df911,
    },
    /** the small signs on the line at the top of the screen: one tilemap word, or two side by side */
    signs: { rupee: 0x0dfe89, bomb: 0x0dfe8f, arrow: 0x0dfe95, small_key: 0x0dfe9b },
} as const;
