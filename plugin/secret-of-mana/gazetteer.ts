import { guard } from '@mabelguide/sdk';

/*
 * Which place each of the game's maps belongs to, and what that part of it is called. The game has a
 * name for only the thirty places one can save in; those are its own, the rest are ours. README.md,
 * "Places".
 */

export interface Part {
    readonly map: number;
    readonly name: string;
    readonly place: string;
}

export interface Place {
    readonly id: string;
    readonly name: string;
    readonly parts: readonly Part[];
}

/** Maps by what they are, or only by number where there is nothing to tell them apart by. */
type Told = readonly (readonly [name: string, ...maps: number[]])[];

const PLACES: readonly (readonly [id: string, name: string, parts: Told])[] = [
    [
        'below-the-falls',
        'Below the Falls',
        [
            ['the fallen log', 256],
            ['the stream', 128],
            ['the way home', 129, 130],
        ],
    ],
    [
        'potos',
        'Potos Village',
        [
            ['village', 131],
            ['houses', 258, 257],
            ['inn', 259],
            ['under the village', 260],
        ],
    ],
    [
        'potos-field',
        'Potos Field',
        [
            ['field', 16],
            ['cannon', 159],
        ],
    ],
    [
        'nekos',
        'Neko’s',
        [
            ['outside', 132],
            ['inside', 279],
        ],
    ],
    ['crossroads', 'The Crossroads', [['road', 19]]],
    [
        'water-palace',
        'Water Palace',
        [
            ['outside', 136],
            ['corridor', 137, 140],
            ['the seed’s chamber', 139, 142, 143],
            ['below', 135],
        ],
    ],
    [
        'underground-cave',
        'Cave behind the Falls',
        [
            ['outside', 109],
            ['cave', 275, 277, 278],
        ],
    ],
    [
        'pandora',
        'Pandora',
        [
            ['town', 144],
            ['houses', 261],
            ['inn', 262],
            ['shops', 263],
        ],
    ],
    [
        'pandora-castle',
        'Pandora Castle',
        [
            ['outside', 145],
            ['ground floor', 264],
            ['rooms', 265, 283],
            ['throne room', 266],
            ['chamber', 267],
            ['treasury', 268],
        ],
    ],
    [
        'pandora-field',
        'Pandora Field',
        [
            ['west', 23],
            ['south', 170],
        ],
    ],
    [
        'pandora-ruins',
        'Pandora Ruins',
        [
            ['outside', 160],
            ['entrance', 161],
            ['corridors', 162, 163],
            ['deep hall', 164, 167],
            ['rooms', 165],
            ['far hall', 166],
        ],
    ],
    [
        'kippo',
        'Kippo Village',
        [
            ['village', 168],
            ['houses', 280],
            ['inn', 281],
        ],
    ],
    [
        'gaias-navel',
        'Gaia’s Navel',
        [
            ['outside', 25],
            ['north path', 27],
            ['cannon', 171],
            ['upper cave', 284, 73],
            ['lava', 285],
            ['stream', 286],
            ['long stair', 288],
            ['cavern', 289],
        ],
    ],
    [
        'dwarf-village',
        'Dwarf Village',
        [
            ['village', 287, 290],
            ['inn', 292],
            ['shop', 293],
            ['forge', 294],
            ['crossing', 295],
            ['elder’s room', 296, 297],
            ['by the lava', 291],
        ],
    ],
    [
        'underground-palace',
        'Underground Palace',
        [
            ['hall', 312],
            ['spiral', 313],
            ['round room', 314, 495],
            ['rooms', 269],
            ['the seed’s chamber', 276],
        ],
    ],
    [
        'iron-ship',
        'The Iron Ship',
        [
            ['deck', 311],
            ['inside', 315, 316],
            ['great room', 317],
        ],
    ],
    [
        'haunted-forest',
        'Haunted Forest',
        [
            ['wood', 28, 29, 30, 31],
            ['clearing', 38],
        ],
    ],
    [
        'witchs-castle',
        'Witch’s Castle',
        [
            ['outside', 196],
            ['entrance', 300],
            ['room', 301, 343, 344],
            ['hall', 302, 303, 304, 305],
            ['prison', 308],
            ['chamber', 306],
            ['terrace', 309, 310],
        ],
    ],
    [
        'upper-land',
        'Upper Land',
        [
            ['north', 39],
            ['south-west', 40],
            ['south-east', 41],
            ['spring', 52],
            ['summer', 53],
            ['autumn', 54],
            ['winter', 49, 55],
            ['north cannon', 158],
            ['summer cannon', 57],
        ],
    ],
    ['moogle-village', 'Moogle Village', [['village', 59, 58]]],
    [
        'sprite-village',
        'Sprite Village',
        [
            ['village', 56],
            ['clearing', 60],
        ],
    ],
    [
        'wind-palace',
        'Wind Palace',
        [
            ['outside', 47],
            ['the seed’s chamber', 273],
        ],
    ],
    [
        'matango-cave',
        'Matango Cave',
        [
            ['cave', 320, 321, 322, 323],
            ['side cave', 307],
            ['hollow', 325],
            ['deep cave', 134],
        ],
    ],
    [
        'matango',
        'Matango',
        [
            ['front', 223],
            ['village', 224],
            ['back', 222],
            ['castle', 336],
            ['throne room', 337],
            ['bedroom', 338],
            ['inn', 274],
            ['shop', 282],
        ],
    ],
    [
        'desert',
        'Kakkara Desert',
        [
            ['desert', 67, 68, 69, 70, 84, 85, 86, 87, 88, 92, 93, 94, 91, 340],
            ['under the stars', 95, 97, 96],
        ],
    ],
    [
        'kakkara',
        'Kakkara',
        [
            ['village', 89],
            ['inn', 376],
            ['cannon', 157],
        ],
    ],
    [
        'sandship',
        'Sandship',
        [
            ['deck', 98, 99],
            ['cabins', 270, 271],
            ['stores', 318, 319, 324],
            ['captain’s room', 339],
        ],
    ],
    [
        'fire-palace',
        'Fire Palace',
        [
            ['outside', 90],
            ['entrance', 326],
            ['hall', 327, 328, 329, 330],
            ['stair', 331],
            ['corridor', 345, 346],
            ['pillars', 240],
            ['side room', 241],
            ['great hall', 347],
            ['lava', 348],
            ['the seed’s chamber', 349],
        ],
    ],
    [
        'sea-of-stars',
        'Sea of Stars',
        [
            ['landing', 32],
            ['crossing', 33, 34],
        ],
    ],
    [
        'moon-palace',
        'Moon Palace',
        [
            ['outside', 48],
            ['darkness', 35],
            ['inside', 350],
            ['the seed’s chamber', 351],
        ],
    ],
    [
        'frosty-forest',
        'Frosty Forest',
        [
            ['north-west', 76],
            ['south-west', 77],
            ['north-east', 80],
            ['south-east', 81],
            ['clearing', 78],
            ['castle road', 83],
            ['frozen glade', 79],
            ['cannon', 156],
        ],
    ],
    [
        'todo',
        'Todo Village',
        [
            ['village', 228],
            ['houses', 298],
            ['inn', 299],
        ],
    ],
    [
        'north-house',
        'The House in the Snow',
        [
            ['outside', 332],
            ['inside', 333],
        ],
    ],
    [
        'snow-town',
        'The Resort in the Snow',
        [
            ['town', 194, 197],
            ['houses', 335],
        ],
    ],
    [
        'ice-castle',
        'Ice Castle',
        [
            ['outside', 75],
            ['entrance', 352],
            ['room', 353, 356, 357, 358, 365],
            ['hall', 354, 355, 359, 360, 362],
            ['pool', 361],
            ['throne room', 363],
            ['great hall', 364],
        ],
    ],
    [
        'southtown',
        'Southtown',
        [
            ['town', 114],
            ['houses', 124, 127],
            ['cannon', 155],
        ],
    ],
    ['sewers', 'The Sewers', [['tunnels', 20]]],
    [
        'northtown',
        'Northtown',
        [
            ['town', 115],
            ['houses', 122, 123, 126, 138],
        ],
    ],
    [
        'northtown-ruins',
        'Northtown Ruins',
        [
            ['outside', 21],
            ['hall', 400],
            ['rooms', 406, 409, 410],
            ['corridors', 401, 403, 404],
            ['deep hall', 402, 405],
            ['far hall', 407, 408],
        ],
    ],
    [
        'empire-castle',
        'Empire Castle',
        [
            ['outside', 82],
            ['pool', 377],
            ['cellars', 378, 379, 380, 381],
            ['entrance', 382],
            ['room', 383, 388],
            ['hall', 384, 385, 389, 390],
            ['council room', 386],
            ['long table', 387],
            ['throne room', 391],
            ['bridge', 100],
        ],
    ],
    [
        'gold-city',
        'Gold City',
        [
            ['town', 113],
            ['houses', 125],
        ],
    ],
    [
        'lighthouse',
        'The Lighthouse',
        [
            ['outside', 112],
            ['floor', 393, 394, 395, 396],
            ['roof', 110],
        ],
    ],
    [
        'gold-tower',
        'The Golden Tower',
        [
            ['outside', 116],
            ['floor', 117, 118],
            ['hall', 111, 119],
            ['the seed’s chamber', 120],
        ],
    ],
    [
        'tasnica',
        'Tasnica',
        [
            ['outside', 24, 26],
            ['inside', 36, 37],
            ['throne room', 51, 121],
        ],
    ],
    [
        'mandala',
        'Mandala',
        [
            ['village', 63],
            ['temple road', 64],
            ['temple', 65, 66],
            ['houses', 342],
            ['inn', 341],
        ],
    ],
    [
        'mountain-road',
        'Mountain Road',
        [
            ['ledges', 61],
            ['peak', 62],
        ],
    ],
    [
        'sages-cave',
        'Sage’s Cave',
        [
            ['entrance', 18],
            ['cave', 17],
            ['far end', 72],
        ],
    ],
    [
        'dark-palace',
        'Palace in the Mountains',
        [
            ['cave', 367, 370],
            ['hall', 368, 369, 373, 374],
            ['side room', 371, 372],
            ['the seed’s chamber', 375],
            ['the dark', 489],
        ],
    ],
    [
        'turtle-island',
        'Turtle Island',
        [
            ['island', 22],
            ['inside', 448, 449],
        ],
    ],
    [
        'lost-continent',
        'Lost Continent',
        [
            ['above', 195],
            ['ruins', 432, 436],
            ['streets', 433],
            ['pool', 434, 435],
            ['tunnels', 42, 43, 71],
            ['train', 44, 45],
            ['depot', 46],
        ],
    ],
    [
        'tree-palace',
        'Tree Palace',
        [
            ['entrance', 412],
            ['hall', 413, 414, 415, 416, 417],
            ['round room', 418],
            ['coloured room', 419, 420, 421, 422, 423, 424, 425, 426],
            ['side room', 428],
            ['upper hall', 430],
            ['the seed’s chamber', 431],
            ['far floor', 237, 238],
        ],
    ],
    [
        'pure-land',
        'Pure Land',
        [
            ['the tree', 198],
            ['glade', 199, 200, 201, 202, 203, 205, 206, 207, 208, 209, 210],
            ['wide glade', 204, 213, 226],
            ['cave', 211, 212, 214],
            ['wood', 215, 216, 217, 218, 219, 220, 221, 225, 227, 229],
            ['temple', 233, 234, 235],
            ['high place', 230, 231, 232, 444, 445, 446],
        ],
    ],
    [
        'mana-fortress',
        'Mana Fortress',
        [
            ['outside', 255],
            ['rooms', 243, 244, 248, 249, 250],
            ['great floor', 251],
            ['far floor', 245, 246],
            ['the dark', 488, 253],
        ],
    ],
];

const partsOf = (place: string, told: Told): Part[] =>
    told.flatMap(([name, ...maps]) =>
        maps.map((map, i) => ({ map, place, name: maps.length > 1 ? `${name} ${i + 1}` : name })),
    );

const capital = (text: string): string => text.slice(0, 1).toUpperCase() + text.slice(1);

export const GAZETTEER: readonly Place[] = PLACES.map(([id, name, told]) => ({
    id,
    name,
    parts: partsOf(id, told).map(part => ({ ...part, name: capital(part.name) })),
}));

const PARTS = new Map<number, Part>();
for (const { parts } of GAZETTEER)
    for (const part of parts) {
        guard(!PARTS.has(part.map), () => `map ${part.map} is in two places`);
        PARTS.set(part.map, part);
    }

export const WORLD = 'world';
export const WORLD_NAME = 'The World from Above';

/** What a map is part of: none for a scene of the story's own, which nobody walks about in. */
export const partOf = (map: number): Part | undefined => PARTS.get(map);

const NAMES = new Map(GAZETTEER.map(({ id, name }) => [id, name]));
export const placeName = (id: string): string | undefined => NAMES.get(id);
