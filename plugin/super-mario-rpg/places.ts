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

/** From the first fight to the sewers: the rest of the 510 rooms is not sorted yet. */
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
];

const FLOORS = PLACES.flatMap(place => place.floors.map(floor => ({ place, floor })));

export function floorWith(room: number): { place: PlacePlan; floor: FloorPlan } | undefined {
    return FLOORS.find(({ floor }) => floor.rooms.includes(room));
}

export const floorId = ({ rooms: [first] }: FloorPlan): string => `room-${first}`;

/** The app's world: the pixels of a room's own sheet, with up the screen as north. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];
