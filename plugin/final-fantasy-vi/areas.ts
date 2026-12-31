/*
 * What the maps are called that the game leaves without a name, or that no door joins to the place
 * they are part of: its scripts take the player there. By the map's number, in our own words, or
 * in the game's where it names the same place elsewhere. Whoever hasn't been there isn't shown it.
 */

/** the numbers from the first to the last, or the one */
type Maps = readonly [first: number, last?: number];

const NAMES: ReadonlyArray<readonly [name: string, ...maps: Maps[]]> = [
    ['Airship', [6, 8], [10, 13], [17]],
    ['Chocobo Stable', [15]],
    ['Figaro Castle', [54], [67]],
    ['Figaro Castle, Basement 1', [61]],
    ['Cave to South Figaro', [53], [68, 73], [90], [92]],
    ['South Figaro, Cafe', [78]],
    ['Cabin near Mt. Kolts', [93, 94]],
    ['Lete River', [114]],
    ['Lone House', [115, 116], [131]],
    ['Imperial Camp', [119]],
    ['Doma Castle', [123], [125, 126]],
    ['A Dream', [317], [319, 320]],
    ['Cabin on the Plain', [127, 128]],
    ['A Mountaintop', [129], [136]],
    ['Phantom Forest', [130], [174]],
    ['Phantom Train', [137, 147], [149], [151, 153], [321, 322]],
    ['Mobliz', [148], [183]],
    ['Baren Falls', [159], [170]],
    ['Serpent Trench', [175]],
    ['House in the North', [185, 186]],
    ['Kohlingen', [195], [197]],
    ['Narshe', [211]],
    ['Opera House', [236], [239]],
    ['Imperial Castle', [241]],
    ['The Last Scenes', [254, 261]],
    ['Magitek Factory', [263]],
    ['Magitek Res. Facility', [266], [272]],
    [
        'Kefka’s Tower',
        [267, 268],
        [287],
        [291, 296],
        [303, 304],
        [329],
        [331],
        [334, 339],
        [352],
        [354, 357],
        [409, 412],
    ],
    ['Inside the Zone Eater', [276, 280]],
    ['Yeti’s Cave', [281, 283]],
    ['Thamasa', [351]],
    ['The Floating Land', [358], [376], [380], [393], [395]],
    ['Fanatics’ Tower', [359, 370]],
    ['Mountain Caves', [371, 375]],
    ['Out in the World', [381], [389]],
    ['Jidoor', [392]],
    ['Ebot’s Rock', [404, 405]],
    ['Small Island', [396, 400]],
    ['Darill’s Tomb, Basement 2', [301]],
    ['Ancient Castle', [401, 402], [406, 408]],
];

export const AREA_NAMES: ReadonlyMap<number, string> = new Map(
    NAMES.flatMap(([name, ...maps]) =>
        maps.flatMap(([first, last = first]) =>
            Array.from({ length: last - first + 1 }, (_, i) => [first + i, name] as const),
        ),
    ),
);
