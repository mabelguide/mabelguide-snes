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

/** From the first fight to Yo’ster Isle: the rest of the 510 rooms is not sorted yet. */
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
];

/** Midas River itself, which is ridden down from fall to fall: its rooms share one sheet and have no map. */
export const RIVER: readonly number[] = [68, 69, 70, 71, 72, 73];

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
