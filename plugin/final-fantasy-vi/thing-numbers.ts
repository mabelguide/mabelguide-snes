/*
 * What the cartridge says of its things, in numbers: what each shop sells and when, what a bet at the
 * Colosseum wins, and how strong each thing one wears is. `cartridge.test.ts` holds it to the cartridge.
 */

export type Stock = readonly [
    /** the game's number for the shop and what it sells */
    shop: number,
    place: string,
    town: string,
    kind: string,
    /** it is so while each of these marks of the story is as it says */
    marks: ReadonlyArray<readonly [mark: number, isSet: boolean]>,
    sells: readonly number[],
];
/* prettier-ignore */
export const STOCKS: readonly Stock[] = [
    [46, 'map-7-3-28', 'Airship', 'Item shop', [[0x45b, true]], [233, 235, 241, 240, 245, 252, 253, 247]],
    [68, 'map-24-22-3', 'Narshe', 'Weapon shop', [[0x600, true], [0xa4, true]], [0]],
    [41, 'map-24-22-3', 'Narshe', 'Weapon shop', [[0x600, true], [0xa4, false], [0x6b, true]], [56, 30, 71, 70, 73, 39]],
    [0, 'map-24-22-3', 'Narshe', 'Weapon shop', [[0x600, true], [0xa4, false], [0x6b, false]], [11, 84, 44, 29, 3, 68, 69]],
    [69, 'map-25-3-2', 'Narshe', 'Armor shop', [[0x600, true], [0xa4, true]], [0]],
    [42, 'map-25-3-2', 'Narshe', 'Armor shop', [[0x600, true], [0xa4, false], [0x6b, true]], [93, 113, 114, 116, 117, 118, 140, 144]],
    [1, 'map-25-3-2', 'Narshe', 'Armor shop', [[0x600, true], [0xa4, false], [0x6b, false]], [92, 109, 110, 111, 136, 135]],
    [71, 'map-26-41-2', 'Narshe', 'Item shop', [[0x600, true], [0xa4, true]], [233, 235, 240, 241, 245, 251, 246, 247]],
    [44, 'map-26-41-2', 'Narshe', 'Item shop', [[0x600, true], [0xa4, false], [0x6b, true]], [233, 235, 240, 248, 247, 171, 172, 173]],
    [3, 'map-26-41-2', 'Narshe', 'Item shop', [[0x600, true], [0xa4, false], [0x6b, false]], [232, 233, 235, 244, 240, 252, 246, 247]],
    [70, 'map-27-54-2', 'Narshe', 'Relic shop', [[0x600, true], [0xa4, true]], [0]],
    [43, 'map-27-54-2', 'Narshe', 'Relic shop', [[0x600, true], [0xa4, false], [0x6b, true]], [195, 227, 186, 187, 213]],
    [2, 'map-27-54-2', 'Narshe', 'Relic shop', [[0x600, true], [0xa4, false], [0x6b, false]], [230, 181, 182, 183, 184, 190]],
    [64, 'map-59-8-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, true]], [233, 235, 242, 243, 251, 240, 245, 247]],
    [47, 'map-59-8-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, false], [0x48, true]], [233, 235, 240, 241, 242, 243, 244, 247]],
    [4, 'map-59-8-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, false], [0x48, false]], [232, 235, 242, 244, 251, 240, 246, 247]],
    [84, 'map-59-42-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, true]], [170, 163, 164, 165, 167, 168]],
    [83, 'map-59-42-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, false], [0x48, true]], [170, 163, 164, 165, 168]],
    [82, 'map-59-42-8', 'Figaro Castle', 'Item shop', [[0x300, true], [0xa4, false], [0x48, false]], [170, 163, 164]],
    [62, 'map-76-47-1', 'South Figaro', 'Relic shop', [[0x300, true], [0xa4, true]], [176, 177, 182, 179, 186, 187, 189, 193]],
    [7, 'map-76-47-1', 'South Figaro', 'Relic shop', [[0x300, true], [0xa4, false]], [230, 176, 177, 181, 190]],
    [60, 'map-77-100-1', 'South Figaro', 'Weapon shop', [[0x300, true], [0xa4, true]], [30, 31, 19, 34]],
    [5, 'map-77-100-1', 'South Figaro', 'Weapon shop', [[0x300, true], [0xa4, false]], [0, 1, 10, 11, 163, 164]],
    [61, 'map-77-100-1', 'South Figaro', 'Armor shop', [[0x300, true], [0xa4, true]], [95, 113, 114, 124, 141, 146, 149]],
    [6, 'map-77-100-1', 'South Figaro', 'Armor shop', [[0x300, true], [0xa4, false]], [90, 91, 106, 107, 133, 134]],
    [63, 'map-85-101-47', 'South Figaro', 'Item shop', [[0x300, true], [0xa4, true]], [233, 235, 243, 251, 240, 241, 245, 247]],
    [8, 'map-85-101-47', 'South Figaro', 'Item shop', [[0x300, true], [0xa4, false]], [232, 242, 244, 243, 251, 240, 246, 247]],
    [36, 'map-109-3-6', 'Returners’ Hideout', 'Item shop', [[0x43a, true]], [243, 232, 233, 235, 251, 246, 247, 230]],
    [9, 'map-161-7-32', 'Mobliz', 'Weapon shop', [[0x653, true]], [1, 10, 84, 44]],
    [10, 'map-161-7-32', 'Mobliz', 'Armor shop', [[0x653, true]], [90, 91, 107, 109, 110, 111, 134, 135]],
    [11, 'map-162-27-7', 'Mobliz', 'Relic shop', [[0x653, true]], [230, 180]],
    [12, 'map-164-27-40', 'Mobliz', 'Item shop', [[0x653, true]], [254, 232, 233, 243, 248, 240, 246, 247]],
    [58, 'map-169-0-0', 'Nikeah', 'Item shop', [[0x300, true], [0xa4, true]], [233, 235, 244, 240, 241, 245, 246, 247]],
    [15, 'map-169-0-0', 'Nikeah', 'Item shop', [[0x300, true], [0xa4, false]], [232, 233, 251, 252, 248, 240, 246, 247]],
    [56, 'map-169-0-0', 'Nikeah', 'Weapon shop', [[0x300, true], [0xa4, true]], [12, 13, 14, 15, 19]],
    [13, 'map-169-0-0', 'Nikeah', 'Weapon shop', [[0x300, true], [0xa4, false]], [84, 44, 29]],
    [59, 'map-169-0-0', 'Nikeah', 'Relic shop', [[0x300, true], [0xa4, true]], [180, 189, 192, 226, 210, 212, 179, 193]],
    [16, 'map-169-0-0', 'Nikeah', 'Relic shop', [[0x300, true], [0xa4, false]], [176, 177, 180, 182]],
    [57, 'map-169-0-0', 'Nikeah', 'Armor shop', [[0x300, true], [0xa4, true]], [95, 113, 114, 124, 141, 144, 146]],
    [14, 'map-169-0-0', 'Nikeah', 'Armor shop', [[0x300, true], [0xa4, false]], [91, 107, 109, 110, 111, 134, 136, 135]],
    [65, 'map-194-7-27', 'Kohlingen', 'Weapon shop', [[0x64f, true], [0xa4, true]], [78, 81, 80, 19, 34]],
    [17, 'map-194-7-27', 'Kohlingen', 'Weapon shop', [[0x64f, true], [0xa4, false]], [3, 68, 69, 65, 171, 172, 173, 174]],
    [66, 'map-194-7-27', 'Kohlingen', 'Armor shop', [[0x64f, true], [0xa4, true]], [95, 113, 114, 124, 146, 149]],
    [18, 'map-194-7-27', 'Kohlingen', 'Armor shop', [[0x64f, true], [0xa4, false]], [92, 109, 110, 115, 111, 136, 135]],
    [67, 'map-194-7-27', 'Kohlingen', 'Item shop', [[0x64f, true], [0xa4, true]], [233, 235, 242, 240, 241, 245, 246, 247]],
    [19, 'map-194-7-27', 'Kohlingen', 'Item shop', [[0x64f, true], [0xa4, false]], [233, 235, 241, 242, 248, 240, 246, 247]],
    [78, 'map-201-29-8', 'Jidoor', 'Item shop', [[0x300, true], [0xa4, true]], [233, 235, 240, 241, 245, 253, 246, 247]],
    [22, 'map-201-29-8', 'Jidoor', 'Item shop', [[0x300, true], [0xa4, false]], [233, 235, 242, 244, 241, 240, 251, 247]],
    [79, 'map-202-47-10', 'Jidoor', 'Relic shop', [[0x300, true], [0xa4, true]], [193, 185, 196, 188]],
    [23, 'map-202-47-10', 'Jidoor', 'Relic shop', [[0x300, true], [0xa4, false]], [178, 183, 184, 195, 190, 227]],
    [77, 'map-203-54-37', 'Jidoor', 'Armor shop', [[0x300, true], [0xa4, true]], [122, 125, 126, 150]],
    [21, 'map-203-54-37', 'Jidoor', 'Armor shop', [[0x300, true], [0xa4, false]], [92, 115, 137, 138, 139]],
    [76, 'map-204-35-35', 'Jidoor', 'Weapon shop', [[0x300, true], [0xa4, true]], [6, 32, 20, 75]],
    [20, 'map-204-35-35', 'Jidoor', 'Weapon shop', [[0x300, true], [0xa4, false]], [45, 85, 38, 69, 171, 172, 173, 175]],
    [27, 'map-246-20-4', 'Vector', 'Weapon shop', [[0x63c, true]], [45, 86, 16, 39]],
    [28, 'map-248-2-2', 'Vector', 'Armor shop', [[0x63c, true]], [115, 113, 137, 138, 139]],
    [80, 'map-289-47-10', 'Maranda', 'Weapon shop', [[0x656, true], [0xa4, true]], [58, 7, 21, 171, 172, 173, 174, 175]],
    [37, 'map-289-47-10', 'Maranda', 'Weapon shop', [[0x656, true], [0xa4, false]], [29, 30, 86, 16, 71]],
    [81, 'map-290-41-2', 'Maranda', 'Armor shop', [[0x656, true], [0xa4, true]], [99, 126, 127, 150, 151, 152]],
    [38, 'map-290-41-2', 'Maranda', 'Armor shop', [[0x656, true], [0xa4, false]], [113, 114, 116, 137, 140]],
    [54, 'map-307-29-8', 'Tzen', 'Item shop', [[0x662, true], [0xa4, true]], [233, 235, 248, 240, 251, 241, 246, 250]],
    [31, 'map-307-29-8', 'Tzen', 'Item shop', [[0x662, true], [0xa4, false]], [233, 235, 243, 248, 251, 241, 240, 247]],
    [52, 'map-309-35-35', 'Tzen', 'Weapon shop', [[0x662, true], [0xa4, true]], [85, 86, 13, 14, 15, 87]],
    [29, 'map-309-35-35', 'Tzen', 'Weapon shop', [[0x662, true], [0xa4, false]], [3, 69, 16, 71]],
    [53, 'map-310-54-37', 'Tzen', 'Armor shop', [[0x662, true], [0xa4, true]], [93, 108, 119, 118, 144, 143]],
    [30, 'map-310-54-37', 'Tzen', 'Armor shop', [[0x662, true], [0xa4, false]], [113, 116, 137, 138, 139]],
    [55, 'map-312-77-7', 'Tzen', 'Relic shop', [[0x662, true], [0xa4, true]], [191, 199, 213, 225, 227, 178, 181, 179]],
    [32, 'map-312-77-7', 'Tzen', 'Relic shop', [[0x662, true], [0xa4, false]], [195, 186, 213, 179]],
    [49, 'map-326-1-44', 'Albrook', 'Weapon shop', [[0x65e, true], [0xa4, true]], [13, 14, 15]],
    [25, 'map-326-1-44', 'Albrook', 'Weapon shop', [[0x65e, true], [0xa4, false]], [45, 86, 16, 39, 65, 171, 172, 173]],
    [50, 'map-327-79-2', 'Albrook', 'Armor shop', [[0x65e, true], [0xa4, true]], [93, 113, 114, 118, 143]],
    [26, 'map-327-79-2', 'Albrook', 'Armor shop', [[0x65e, true], [0xa4, false]], [115, 113, 137, 138, 139]],
    [48, 'map-328-27-40', 'Albrook', 'Item shop', [[0x65e, true], [0xa4, true]], [233, 235, 240, 241, 245, 246, 252, 253]],
    [24, 'map-328-27-40', 'Albrook', 'Item shop', [[0x65e, true], [0xa4, false]], [233, 235, 243, 245, 241, 240, 247, 253]],
    [51, 'map-330-4-1', 'Albrook', 'Relic shop', [[0x65e, true], [0xa4, true]], [230, 196, 195, 183, 184, 190, 187, 181]],
    [40, 'map-330-4-1', 'Albrook', 'Relic shop', [[0x65e, true], [0xa4, false]], [176, 178, 195, 227, 187, 179]],
    [72, 'map-345-7-32', 'Thamasa', 'Weapon shop', [[0x500, true], [0xa4, true]], [62, 58, 57, 80, 34, 6, 65, 66]],
    [33, 'map-345-7-32', 'Thamasa', 'Weapon shop', [[0x500, true], [0xa4, false], [0x7d, true]], [52, 53, 54, 55, 70, 73, 31, 78]],
    [73, 'map-345-7-32', 'Thamasa', 'Armor shop', [[0x500, true], [0xa4, true]], [121, 122, 125, 145, 146]],
    [34, 'map-345-7-32', 'Thamasa', 'Armor shop', [[0x500, true], [0xa4, false], [0x7d, true]], [93, 119, 117, 118, 121, 144, 141, 143]],
    [74, 'map-347-34-34', 'Thamasa', 'Item shop', [[0x500, true], [0xa4, true]], [233, 235, 240, 241, 245, 252, 246, 247]],
    [35, 'map-347-34-34', 'Thamasa', 'Item shop', [[0x500, true], [0xa4, false], [0x7d, true]], [232, 233, 235, 245, 253, 241, 240, 247]],
    [75, 'map-350-41-2', 'Thamasa', 'Relic shop', [[0x500, true], [0xa4, true]], [183, 182, 187, 181, 193, 185, 178, 189]],
    [45, 'map-350-41-2', 'Thamasa', 'Relic shop', [[0x500, true], [0xa4, false], [0x7d, true]], [195, 227, 186, 187, 213, 191, 230]],
];

/** A thing bet, and the thing it wins: not the Elixir most win, nor a prize the game keeps dark. */
/* prettier-ignore */
export const BETS: ReadonlyArray<readonly [bet: number, wins: number]> = [
    [4, 207], [5, 7], [8, 0], [9, 5], [13, 23], [14, 23], [15, 23], [17, 17], [18, 18], [20, 19], [21, 96], [22, 21],
    [23, 22], [25, 23], [26, 25], [28, 8], [33, 49], [35, 50], [36, 128], [40, 47], [42, 49], [47, 48], [48, 49], [49, 33],
    [50, 35], [51, 60], [59, 58], [60, 49], [64, 58], [66, 67], [67, 72], [72, 74], [74, 147], [75, 74], [76, 75], [79, 74],
    [80, 80], [82, 87], [87, 87], [88, 75], [89, 87], [94, 101], [96, 97], [97, 96], [98, 100], [100, 98], [101, 131], [102, 194],
    [103, 104], [104, 130], [112, 123], [120, 112], [123, 129], [126, 124], [129, 126], [130, 142], [131, 128], [142, 147], [147, 147], [148, 148],
    [151, 151], [152, 97], [153, 156], [154, 169], [155, 101], [156, 153], [157, 158], [158, 159], [159, 160], [160, 154], [161, 162], [162, 223],
    [169, 192], [194, 169], [197, 198], [198, 197], [199, 207], [200, 201], [201, 200], [202, 205], [203, 204], [204, 205], [205, 217], [206, 217],
    [207, 0], [208, 98], [209, 98], [216, 206], [217, 205], [219, 219], [220, 217], [221, 223], [222, 223], [223, 217], [224, 229], [228, 229],
    [229, 228], [231, 224], [238, 231], [239, 229], [240, 249],
];

/** How hard a weapon hits, by its number: the first 90 things are the weapons. */
/* prettier-ignore */
export const POWER: readonly number[] = [
    26, 30, 59, 76, 88, 106, 146, 164, 204, 145, 38, 54, 55, 108, 108, 108, 98, 117, 121, 135,
    167, 176, 125, 182, 217, 208, 255, 255, 255, 70, 93, 112, 150, 194, 139, 227, 253, 82, 93, 112,
    121, 190, 220, 57, 66, 81, 101, 110, 162, 199, 215, 200, 60, 79, 79, 79, 86, 124, 120, 111,
    168, 60, 100, 130, 146, 86, 132, 190, 86, 95, 109, 102, 117, 111, 151, 172, 198, 104, 115, 187,
    133, 1, 1, 55, 65, 83, 95, 122, 188, 215,
];
/** What a shield, a helmet or armor takes off a blow and off magic, from the 91st thing on. */
/* prettier-ignore */
export const DEFENSE: ReadonlyArray<readonly [blow: number, magic: number]> = [
    [16, 10], [22, 14], [27, 18], [34, 23], [46, 52], [40, 27], [41, 28], [42, 28], [43, 28], [50, 34],
    [54, 50], [66, 66], [0, 0], [59, 59], [0, 70], [11, 7], [12, 8], [14, 9], [21, 21], [15, 16],
    [16, 10], [18, 12], [23, 23], [19, 21], [19, 13], [16, 10], [20, 13], [22, 20], [22, 15], [21, 13],
    [24, 17], [24, 25], [25, 19], [28, 23], [27, 18], [26, 17], [29, 19], [32, 31], [33, 33], [36, 38],
    [38, 0], [42, 42], [28, 19], [32, 21], [34, 23], [40, 27], [39, 29], [45, 30], [47, 32], [47, 35],
    [51, 34], [53, 43], [48, 36], [55, 37], [52, 35], [60, 43], [65, 44], [78, 55], [69, 68], [70, 47],
    [68, 46], [68, 50], [72, 49], [70, 64], [90, 80], [100, 100], [88, 70], [54, 36], [56, 38], [58, 52],
    [86, 67], [94, 73], [128, 90],
];

/** What lies in some chest, and what some enemy drops or can be robbed of. */
/* prettier-ignore */
export const IN_CHESTS: readonly number[] = [
    2, 3, 4, 5, 6, 11, 12, 13, 14, 15, 17, 18, 22, 28, 41, 42, 46, 47, 51, 53, 54, 55, 57, 58,
    59, 63, 64, 67, 76, 79, 82, 87, 91, 93, 94, 96, 97, 98, 100, 104, 108, 112, 114, 118, 120, 123, 126, 129,
    135, 143, 147, 148, 152, 153, 154, 156, 157, 158, 159, 160, 166, 169, 177, 180, 182, 183, 184, 186, 187, 188, 189, 190,
    191, 192, 195, 196, 197, 198, 199, 200, 201, 202, 205, 207, 208, 209, 210, 212, 214, 215, 216, 217, 219, 220, 221, 222,
    225, 226, 227, 228, 230, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 251,
    253,
];

/* prettier-ignore */
export const ON_FOES: readonly number[] = [
    0, 1, 2, 3, 4, 7, 8, 10, 12, 13, 14, 17, 18, 20, 22, 24, 25, 27, 28, 31, 32, 33, 34, 35,
    36, 37, 40, 43, 46, 47, 48, 49, 50, 52, 53, 54, 55, 56, 60, 65, 66, 67, 68, 69, 72, 74, 84, 86,
    88, 89, 90, 92, 93, 96, 97, 98, 101, 104, 107, 110, 111, 114, 115, 119, 124, 125, 130, 131, 137, 140, 141, 143,
    146, 147, 148, 155, 156, 157, 158, 159, 160, 161, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 176, 178, 179,
    180, 181, 183, 184, 186, 188, 189, 191, 193, 195, 196, 199, 200, 202, 203, 204, 206, 207, 209, 210, 211, 213, 215, 219,
    220, 225, 229, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252,
    253, 254,
];

export type Chest = readonly [
    item: number,
    /** the game's number for the chest */
    bit: number,
    place: string,
    name: string,
    /** what says that he has been there: `item-guide.ts` has each */
    been: string,
    isHidden: boolean,
];
/** What no shop sells, in the chests of places one can go back to. */
/* prettier-ignore */
export const CHESTS: readonly Chest[] = [
    [2, 38, 'map-96-0-0', 'Mt. Kolts', 'kolts', false],
    [5, 122, 'map-382-23-29', 'Cave to the Sealed Gate', 'gate', false],
    [22, 155, 'map-65-64-1', 'Figaro Castle', 'figaro', true],
    [28, 132, 'map-384-86-46', 'Sealed Gate', 'gate', false],
    [41, 193, 'map-353-36-4', 'Cave in the Veldt', 'plain', false],
    [42, 182, 'map-368-3-1', 'Fanatics’ Tower', 'fanatics', false],
    [46, 123, 'map-383-45-40', 'Cave to the Sealed Gate', 'gate', false],
    [51, 109, 'map-375-41-7', 'Mountain Caves', 'mountain', false],
    [59, 206, 'map-406-51-2', 'Ancient Castle', 'castle', false],
    [63, 236, 'map-276-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [64, 219, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [67, 220, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [67, 224, 'map-338-51-23', 'Kefka’s Tower', 'tower', false],
    [67, 234, 'map-280-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [76, 172, 'map-315-0-2', 'Phoenix Cave', 'phoenix', false],
    [76, 197, 'map-401-35-1', 'Ancient Castle', 'castle', false],
    [79, 199, 'map-401-33-32', 'Ancient Castle', 'castle', false],
    [82, 215, 'map-304-28-28', 'Kefka’s Tower', 'tower', false],
    [94, 164, 'map-179-1-1', 'Mt. Zozo', 'zozo-mountain', false],
    [94, 241, 'map-410-1-8', 'Kefka’s Tower', 'tower', false],
    [97, 163, 'map-179-1-1', 'Mt. Zozo', 'zozo-mountain', false],
    [98, 165, 'map-179-1-1', 'Mt. Zozo', 'zozo-mountain', false],
    [98, 228, 'map-280-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [100, 181, 'map-367-3-1', 'Fanatics’ Tower', 'fanatics', false],
    [104, 217, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [112, 214, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [120, 162, 'map-179-1-1', 'Mt. Zozo', 'zozo-mountain', false],
    [120, 221, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [123, 154, 'map-66-1-47', 'Figaro Castle', 'figaro', false],
    [129, 156, 'map-299-39-36', 'Darill’s Tomb', 'tomb', false],
    [147, 209, 'map-276-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [148, 183, 'map-369-3-1', 'Fanatics’ Tower', 'fanatics', false],
    [148, 218, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [153, 158, 'map-300-34-53', 'Darill’s Tomb', 'tomb', false],
    [154, 237, 'map-276-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [156, 223, 'map-338-2-33', 'Kefka’s Tower', 'tower', false],
    [157, 107, 'map-373-0-0', 'Mountain Caves', 'mountain', false],
    [158, 108, 'map-374-0-0', 'Mountain Caves', 'mountain', false],
    [159, 213, 'map-207-69-32', 'Jidoor', 'painter', false],
    [160, 225, 'map-296-22-8', 'Kefka’s Tower', 'tower', false],
    [166, 73, 'map-225-95-42', 'Zozo', 'zozo', false],
    [169, 185, 'map-370-3-1', 'Fanatics’ Tower', 'fanatics', false],
    [197, 202, 'map-406-51-19', 'Ancient Castle', 'castle', false],
    [198, 191, 'map-353-4-2', 'Cave in the Veldt', 'plain', false],
    [200, 11, 'map-38-33-2', 'Moogle’s Cave', 'mine', false],
    [201, 19, 'map-90-38-3', 'Cave to South Figaro', 'harbour-cave', false],
    [201, 226, 'map-410-1-8', 'Kefka’s Tower', 'tower', false],
    [201, 233, 'map-280-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [202, 13, 'map-44-95-40', 'Moogle’s Cave', 'mine-later', false],
    [202, 171, 'map-313-0-5', 'Phoenix Cave', 'phoenix', false],
    [202, 216, 'map-292-79-2', 'Kefka’s Tower', 'tower', false],
    [202, 242, 'map-334-0-0', 'Kefka’s Tower', 'tower', false],
    [202, 254, 'map-89-91-31', 'South Figaro', 'harbour-cellar', false],
    [205, 166, 'map-177-0-0', 'Mt. Zozo', 'zozo-mountain', false],
    [205, 203, 'map-406-51-19', 'Ancient Castle', 'castle', false],
    [207, 75, 'map-225-8-53', 'Zozo', 'zozo', false],
    [208, 169, 'map-281-36-33', 'Yeti’s Cave', 'white-cave', false],
    [208, 235, 'map-296-22-8', 'Kefka’s Tower', 'tower', false],
    [209, 125, 'map-384-0-0', 'Sealed Gate', 'gate', false],
    [214, 133, 'map-385-0-0', 'Cave to the Sealed Gate', 'gate', false],
    [215, 208, 'map-276-0-5', 'Inside the Zone Eater', 'swallowed', false],
    [216, 184, 'map-366-3-2', 'Fanatics’ Tower', 'fanatics', false],
    [217, 177, 'map-315-0-2', 'Phoenix Cave', 'phoenix', false],
    [219, 227, 'map-349-56-7', 'Thamasa', 'village', true],
    [220, 180, 'map-365-3-1', 'Fanatics’ Tower', 'fanatics', false],
    [221, 258, 'map-207-69-32', 'Jidoor', 'painter', false],
    [222, 207, 'map-44-95-40', 'Moogle’s Cave', 'mine-later', true],
    [228, 159, 'map-300-34-53', 'Darill’s Tomb', 'tomb', false],
];

/** What a thing one wears adds to, or takes from, whoever has it on. */
/* prettier-ignore */
export const ADDS: ReadonlyArray<
    readonly [item: number, vigor: number, speed: number, stamina: number, magic: number]
> = [
    [2, 0, 4, 0, 0], [4, 0, 3, 0, 0], [5, 0, 3, 0, 2], [13, 0, 0, 0, 2], [14, 0, 0, 0, 2], [15, 0, 0, 0, 2], [19, 0, 0, 0, 7],
    [24, 2, 2, 1, 1], [26, 7, 7, 7, 7], [27, 7, 3, 7, 7], [33, 0, 0, 0, 3], [35, 3, 2, 1, 3], [52, 0, 0, 0, 2], [60, 0, 0, 0, 7],
    [61, 0, 0, 0, 1], [62, 0, 1, 0, 1], [63, 0, 1, 1, 1], [64, 1, 2, 1, 2], [76, 7, 7, 1, 2], [88, 2, 0, 0, 1], [89, 3, 2, 2, 3],
    [102, -7, -7, -7, -7], [108, 0, 0, 0, 3], [109, 0, 0, 0, 5], [112, 0, 2, 0, 4], [115, 3, 1, 2, 0], [117, 0, 0, 0, 2], [119, 3, 2, 1, 0],
    [120, 4, 3, 2, 0], [121, 0, 1, 0, 3], [122, 2, 1, 3, 4], [123, 1, 1, 1, 1], [128, 0, 2, 0, 4], [135, 0, -2, 0, 0], [136, 0, 0, 0, 1],
    [138, 0, 2, 0, 0], [139, 0, 0, 0, 5], [142, 0, 6, 0, 0], [144, 5, 1, 5, 0], [145, 0, 0, 0, 2], [147, 5, 2, 4, 1], [150, 0, 6, 0, 0],
    [151, 0, 0, 0, 5], [153, 1, 2, 2, 3], [154, 5, 3, 2, 3], [156, 1, 2, 1, 4], [157, 2, 2, 2, 2], [158, 3, 6, 2, 0], [159, 0, 0, 0, 5],
    [160, 0, 7, 0, 3], [161, 6, 6, 6, 6], [183, 0, 0, 0, 2], [197, 0, 0, 0, 5], [198, 5, 0, 0, 0], [199, 0, 5, 0, 0],
];
