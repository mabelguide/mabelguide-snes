/*
 * The game's places and their rooms. A room is known by the game's own number, and one that the
 * story changes has a number for each state of it with the very same picture: they are one floor
 * here. The names are ours, by what is there or where it lies; README.md, "Map".
 */

export interface FloorPlan {
    readonly name: string;
    /** the first is the one drawn */
    readonly rooms: readonly [number, ...number[]];
}

export interface PlacePlan {
    readonly id: string;
    readonly name: string;
    readonly floors: readonly FloorPlan[];
}

/** From the first fight to Land’s End: the rest of the 510 rooms is not sorted yet. */
export const PLACES: readonly PlacePlan[] = [
    {
        id: 'bowsers-keep',
        name: 'Bowser’s Keep',
        floors: [
            { name: 'Statue Hall', rooms: [3, 476] },
            { name: 'Long Hall', rooms: [4, 477] },
            { name: 'Lava Bridge', rooms: [261, 478] },
            { name: 'Throne Room', rooms: [10] },
        ],
    },
    {
        id: 'marios-pad',
        name: 'Mario’s Pad',
        floors: [
            { name: 'Outside', rooms: [16] },
            { name: 'Mario’s House', rooms: [189] },
        ],
    },
    {
        id: 'mushroom-way',
        name: 'Mushroom Way',
        floors: [
            { name: 'First Path', rooms: [203] },
            { name: 'The Three Mounds', rooms: [204] },
            { name: 'Last Path', rooms: [205] },
        ],
    },
    {
        id: 'mushroom-kingdom',
        name: 'Mushroom Kingdom',
        floors: [
            { name: 'Town', rooms: [23, 190, 191] },
            { name: 'Castle, Main Hall', rooms: [17, 325] },
            { name: 'Castle, Way to the Throne', rooms: [320, 323] },
            { name: 'Castle, Throne Room', rooms: [18, 29, 326] },
            { name: 'Castle, Stairs', rooms: [19, 327] },
            { name: 'Castle, Way to Toadstool’s Room', rooms: [32, 332] },
            { name: 'Castle, Toadstool’s Room', rooms: [20, 30, 328] },
            { name: 'Castle, Way to the Vault', rooms: [21, 329] },
            { name: 'Castle, Guest Room', rooms: [22, 330] },
            { name: 'Castle, Vault', rooms: [31, 331] },
            { name: 'Inn', rooms: [49, 485, 493] },
            { name: 'Inn, Upstairs', rooms: [52, 494] },
            { name: 'Item Shop', rooms: [47, 483, 491] },
            { name: 'Item Shop, Cellar', rooms: [53, 484, 492] },
            { name: 'West House', rooms: [44, 480, 488] },
            { name: 'West House, Upstairs', rooms: [45, 481, 489] },
            { name: 'Middle House', rooms: [46, 482, 490] },
            { name: 'South House', rooms: [51, 487, 495] },
        ],
    },
    {
        id: 'bandits-way',
        name: 'Bandit’s Way',
        floors: [
            { name: 'First Path', rooms: [76] },
            { name: 'The Two Mounds', rooms: [207] },
            { name: 'Winding Path', rooms: [77] },
            { name: 'Short Path', rooms: [78] },
            { name: 'Last Path', rooms: [206] },
        ],
    },
    {
        id: 'kero-sewers',
        name: 'Kero Sewers',
        floors: [
            { name: 'The Pipe Down', rooms: [333] },
            { name: 'First Pool', rooms: [62] },
            { name: 'Long Pool', rooms: [56] },
            { name: 'Five Pipes', rooms: [57] },
            { name: 'Narrow Pool', rooms: [58] },
            { name: 'Sunken Floor', rooms: [59] },
            { name: 'Great Steps', rooms: [60] },
            { name: 'Water Switch', rooms: [301] },
            { name: 'Far End', rooms: [302, 303] },
        ],
    },
    {
        id: 'midas-river',
        name: 'Midas River',
        floors: [{ name: 'Landing', rooms: [67] }],
    },
    {
        id: 'tadpole-pond',
        name: 'Tadpole Pond',
        floors: [
            { name: 'The Pond', rooms: [75] },
            { name: 'Lined Water', rooms: [74] },
        ],
    },
    {
        id: 'rose-way',
        name: 'Rose Way',
        floors: [
            { name: 'The Lake', rooms: [79] },
            { name: 'North Path', rooms: [80] },
            { name: 'Winding Path', rooms: [82] },
            { name: 'Five Chests', rooms: [81] },
            { name: 'Last Clearing', rooms: [66] },
        ],
    },
    {
        id: 'rose-town',
        name: 'Rose Town',
        floors: [
            { name: 'Town', rooms: [84, 83] },
            { name: 'Inn', rooms: [86, 85, 99] },
            { name: 'Inn, Upstairs', rooms: [96, 95] },
            { name: 'Item Shop', rooms: [87] },
            { name: 'West House', rooms: [90, 89] },
            { name: 'East House', rooms: [91] },
            { name: 'House on the Hill', rooms: [94, 93] },
            { name: 'House on the Hill, Upstairs', rooms: [98, 97] },
            { name: 'Gardener’s House, Outside', rooms: [417] },
            { name: 'Gardener’s House', rooms: [418] },
        ],
    },
    {
        id: 'forest-maze',
        name: 'Forest Maze',
        floors: [
            { name: 'First Clearing', rooms: [224] },
            { name: 'Lit Stump', rooms: [226] },
            { name: 'First Burrow', rooms: [233] },
            { name: 'Lone Stump', rooms: [228] },
            { name: 'Seven Stumps', rooms: [225] },
            { name: 'Under the Seven Stumps', rooms: [242] },
            { name: 'Far Stump', rooms: [229] },
            { name: 'Second Burrow', rooms: [236] },
            { name: 'Third Burrow', rooms: [235] },
            { name: 'Way to the Crossroads', rooms: [227] },
            { name: 'Crossroads', rooms: [230] },
            { name: 'Hidden Clearing', rooms: [231] },
            { name: 'Hidden Burrow', rooms: [234] },
            { name: 'Six Stumps', rooms: [232] },
        ],
    },
    {
        id: 'pipe-vault',
        name: 'Pipe Vault',
        floors: [
            { name: 'Outside', rooms: [55] },
            { name: 'Lava Room', rooms: [123] },
            { name: 'Stairs Up', rooms: [127] },
            { name: 'Row of Pipes', rooms: [124] },
            { name: 'Goomba Game', rooms: [143] },
            { name: 'Row of Coins', rooms: [125] },
            { name: 'Blocks and a Red Pipe', rooms: [129] },
            { name: 'Four Red Pipes', rooms: [126] },
            { name: 'Moving Platforms', rooms: [128] },
        ],
    },
    {
        id: 'yoster-isle',
        name: 'Yo’ster Isle',
        floors: [
            { name: 'The Pipe', rooms: [33] },
            { name: 'Race Track', rooms: [34] },
        ],
    },
    {
        id: 'moleville',
        name: 'Moleville',
        floors: [
            { name: 'Town', rooms: [108, 102] },
            { name: 'Item Shop', rooms: [336] },
            { name: 'Inn', rooms: [337] },
            { name: 'Dyna and Mite’s House', rooms: [338, 105] },
            { name: 'Fireworks Shop', rooms: [339] },
            { name: 'Trading Shop', rooms: [340] },
        ],
    },
    {
        id: 'moleville-mines',
        name: 'Moleville Mines',
        floors: [
            { name: 'Entrance', rooms: [276] },
            { name: 'Upper and Lower Ledge', rooms: [274] },
            { name: 'Stalagmites', rooms: [278] },
            { name: 'Trampoline', rooms: [273] },
            { name: 'Three Lamps', rooms: [277] },
            { name: 'Small Room with a Sign', rooms: [275] },
            { name: 'Two Crates by the Track', rooms: [281] },
            { name: 'Crate Stack', rooms: [279] },
            { name: 'Bent Track', rooms: [283] },
            { name: 'End of the Track', rooms: [282] },
            { name: 'Two Lights', rooms: [272] },
            { name: 'Way Down', rooms: [286] },
            { name: 'Long Track', rooms: [285] },
            { name: 'Row of Crates', rooms: [287] },
            { name: 'High Ledge', rooms: [280] },
            { name: 'Save Room', rooms: [288] },
            { name: 'Deepest Room', rooms: [289, 271] },
            { name: 'Mine Cart', rooms: [284] },
            { name: 'Back Way In', rooms: [290] },
        ],
    },
    {
        id: 'booster-pass',
        name: 'Booster Pass',
        floors: [
            { name: 'First Path', rooms: [100] },
            { name: 'Second Path', rooms: [101] },
            { name: 'Hidden Wall', rooms: [405] },
        ],
    },
    {
        id: 'booster-tower',
        name: 'Booster Tower',
        floors: [
            { name: 'Outside', rooms: [202] },
            { name: 'Main Hall', rooms: [43] },
            { name: 'Tall Corner', rooms: [197] },
            { name: 'Steps by Two Windows', rooms: [196] },
            { name: 'Railway', rooms: [194] },
            { name: 'Steps by the Curtains', rooms: [193] },
            { name: 'Bare Room', rooms: [259] },
            { name: 'Checkered Pillar', rooms: [42] },
            { name: 'Three Ledges', rooms: [37] },
            { name: 'Steps Down to the Right', rooms: [39] },
            { name: 'Save Room', rooms: [201] },
            { name: 'Row of Portraits', rooms: [195] },
            { name: 'Low Ledges', rooms: [200] },
            { name: 'Three Floors in One', rooms: [36] },
            { name: 'Climb by the Wall', rooms: [35] },
            { name: 'Wide Checkered Floor', rooms: [41] },
            { name: 'Tall Room', rooms: [48] },
            { name: 'Long Steps', rooms: [40] },
            { name: 'Rails by the Curtain', rooms: [38] },
            { name: 'Long Way Up the Wall', rooms: [198] },
            { name: 'Yellow Platforms', rooms: [199] },
            { name: 'Curtain Room', rooms: [192] },
        ],
    },
    {
        id: 'marrymore',
        name: 'Marrymore',
        floors: [
            { name: 'Town', rooms: [64, 5] },
            { name: 'Inn', rooms: [7] },
            { name: 'Inn, Second Floor', rooms: [6] },
            { name: 'Inn, Guest Room', rooms: [9] },
            { name: 'Inn, Third Floor', rooms: [11] },
            { name: 'Inn, Suite', rooms: [12] },
            { name: 'Chapel, Main Hall', rooms: [152] },
            { name: 'Chapel, Kitchen', rooms: [155] },
            { name: 'Chapel, Back Room', rooms: [156] },
            { name: 'Chapel, Way to the Sanctuary', rooms: [153] },
            { name: 'Chapel, Sanctuary', rooms: [65, 154] },
        ],
    },
    {
        id: 'star-hill',
        name: 'Star Hill',
        floors: [
            { name: 'First Field', rooms: [145] },
            { name: 'Second Field', rooms: [158] },
            { name: 'Third Field', rooms: [157] },
            { name: 'Last Field', rooms: [159] },
        ],
    },
    {
        id: 'seaside-town',
        name: 'Seaside Town',
        floors: [
            { name: 'Town', rooms: [304, 208] },
            { name: 'Inn', rooms: [305, 209] },
            { name: 'Inn, Upstairs', rooms: [306, 210] },
            { name: 'Elder’s House', rooms: [307, 211] },
            { name: 'Elder’s House, Upstairs', rooms: [308, 212] },
            { name: 'Beetles Are Us', rooms: [309, 213] },
            { name: 'Weapon and Armour Shop', rooms: [310, 214] },
            { name: 'Health Food Store', rooms: [311, 215] },
            { name: 'Mushroom Boy’s Shop', rooms: [312, 216] },
            { name: 'Accessory Shop', rooms: [313, 217] },
            { name: 'Shed', rooms: [314, 218] },
            { name: 'Beach', rooms: [316, 315] },
        ],
    },
    {
        id: 'sea',
        name: 'Sea',
        floors: [
            { name: 'Entrance', rooms: [135] },
            { name: 'Cave with a Shop', rooms: [130] },
            { name: 'Two Ledges', rooms: [134] },
            { name: 'Low Cave', rooms: [131] },
            { name: 'Save Room', rooms: [132] },
            { name: 'Pool', rooms: [133] },
            { name: 'Under the Pool', rooms: [136] },
            { name: 'Bay', rooms: [174, 219] },
        ],
    },
    {
        id: 'sunken-ship',
        name: 'Sunken Ship',
        floors: [
            { name: 'Way In', rooms: [160] },
            { name: 'Save Room by the Way In', rooms: [164] },
            { name: 'Grating over the Crates', rooms: [161] },
            { name: 'Grating over the Barrels', rooms: [162] },
            { name: 'Long Stairs Down', rooms: [167] },
            { name: 'Upper and Lower Passage', rooms: [165] },
            { name: 'First Puzzle Room', rooms: [166] },
            { name: 'Second Puzzle Room', rooms: [163] },
            { name: 'Third Puzzle Room', rooms: [168] },
            { name: 'Fourth Puzzle Room', rooms: [171] },
            { name: 'Fifth Puzzle Room', rooms: [172] },
            { name: 'Passage’s End', rooms: [169] },
            { name: 'Wall of Barrels', rooms: [176] },
            { name: 'Password Room', rooms: [177] },
            { name: 'Below the Password Room', rooms: [173] },
            { name: 'Two Floors in One', rooms: [180] },
            { name: 'Row of Cannons', rooms: [181] },
            { name: 'Long Stairs Up', rooms: [178] },
            { name: 'Hollow in the Crates', rooms: [175] },
            { name: 'Bare Room', rooms: [179] },
            { name: 'Tall Crates', rooms: [182] },
            { name: 'Room behind the Crates', rooms: [183] },
            { name: 'Second Save Room', rooms: [184] },
            { name: 'Flooded Hold', rooms: [187] },
            { name: 'Hold with a Whirlpool', rooms: [188] },
            { name: 'Stairs under Water', rooms: [26] },
            { name: 'Cannons under Water', rooms: [27] },
            { name: 'Room off the Cannons', rooms: [185] },
            { name: 'Long Stairs Up from the Water', rooms: [24] },
            { name: 'Short Stairs Down', rooms: [25] },
            { name: 'Captain’s Room', rooms: [28] },
            { name: 'Room behind the Captain’s', rooms: [186] },
        ],
    },
    {
        id: 'lands-end',
        name: 'Land’s End',
        floors: [
            { name: 'First Cliff', rooms: [137] },
            { name: 'Second Cliff', rooms: [138] },
            { name: 'Third Cliff', rooms: [139] },
            { name: 'Turning Flowers', rooms: [141] },
            { name: 'Two Towers', rooms: [142] },
            { name: 'Desert, First Part', rooms: [317] },
            { name: 'Desert, Second Part', rooms: [318] },
            { name: 'Desert, Third Part', rooms: [402] },
            { name: 'Desert, Fourth Part', rooms: [404] },
            { name: 'Desert, Fifth Part', rooms: [403] },
            { name: 'Desert, Last Part', rooms: [319] },
            { name: 'Tall Cliff', rooms: [407] },
            { name: 'First Cave', rooms: [263] },
            { name: 'Second Cave', rooms: [264] },
            { name: 'Third Cave', rooms: [265] },
            { name: 'Fourth Cave', rooms: [262] },
            { name: 'Hidden Cave', rooms: [270] },
            { name: 'Hidden Cave, Far Half', rooms: [401] },
        ],
    },
];

/** What is ridden or run down from one end to the other: rooms with a name for their way in, and no map. */
export const RIDES: ReadonlyArray<{ readonly way: string; readonly rooms: readonly number[] }> = [
    { way: 'Down Midas River', rooms: [68, 69, 70, 71, 72, 73] },
    { way: 'To Booster Hill', rooms: [14, 54] },
];

/** Where he is when it is no place of these: before play, on the map of the world, and in a room that has no map yet. */
export const MENUS = 'menus';
export const WORLD = 'world-map';
export const ELSEWHERE = 'elsewhere';

const FLOORS = PLACES.flatMap(place => place.floors.map(floor => ({ place, floor })));

export function floorWith(room: number): { place: PlacePlan; floor: FloorPlan } | undefined {
    return FLOORS.find(({ floor }) => floor.rooms.includes(room));
}

export const floorId = ({ rooms: [first] }: FloorPlan): string => `room-${first}`;

/** The app's world: the pixels of a room's own sheet, with up the screen as north. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];
