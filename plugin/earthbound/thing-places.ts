import { placeId } from './places.js';
import type { Step } from './steps.js';

/*
 * Which present holds what, which keeper sells what, and who gives what away, by the game's own
 * numbers: nothing of where they stand or what they ask. cartridge.test.ts holds every row against
 * the cartridge.
 */

/** A present and the thing in it: 0 for one with money, or nothing, in it. */
type Holds = readonly [present: number, thing: number];
export interface PresentsIn {
    readonly area: string;
    readonly place: string;
    readonly presents: readonly Holds[];
}
export interface Keeper {
    /** the game's own number for who sells it */
    readonly id: number;
    readonly area: string;
    /** what the room is there, or null out in the open */
    readonly part: string | null;
    readonly place: string;
    readonly sells: readonly number[];
}

/* a present's mark in the save is its own number, less this */
const MARKS_FROM = 607;
export const openedMark = (present: number): number => present - MARKS_FROM;

const presents = (area: string, place: number, ...holds: readonly Holds[]): PresentsIn => ({
    area,
    place: placeId(place),
    presents: holds,
});
const keeper = (id: number, area: string, part: string | null, place: number, ...sells: readonly number[]): Keeper => ({
    id,
    area,
    part,
    place: placeId(place),
    sells,
});

export const PRESENTS: readonly PresentsIn[] = [
    presents('Onett', 8, [1407, 103], [1408, 90], [1410, 0], [1411, 106], [1409, 90]),
    presents('Giant Step Cave', 232, [1413, 90], [1414, 224], [1415, 111]),
    presents('Twoson', 16, [1416, 224]),
    presents('Twoson', 97, [1418, 4]),
    presents('Onett', 98, [1412, 17]),
    presents('Threed', 24, [1430, 149], [1431, 2], [1432, 0], [1433, 224]),
    presents('Peaceful Rest Valley', 48, [1422, 77], [1424, 54], [1421, 117], [1426, 252], [1423, 102], [1425, 147]),
    presents('Twoson', 130, [1417, 2]),
    presents('Underground Passage', 217, [1434, 225], [1435, 66]),
    presents('Lilliput Steps Cave', 228, [1427, 98], [1429, 102], [1428, 55]),
    presents('Happy Happy Village', 154, [1419, 224], [1420, 102]),
    presents('Dusty Dunes Desert', 64, [1492, 252], [1491, 233], [1494, 98], [1490, 233], [1493, 225], [1496, 159], [1489, 145], [1495, 0]),
    presents('Gold Mine', 240, [1500, 114], [1504, 2], [1503, 129], [1509, 93], [1507, 102], [1497, 98], [1501, 117], [1498, 216], [1510, 147], [1506, 145], [1499, 113], [1508, 191], [1502, 82], [1505, 148]),
    presents('Fourside', 32, [1511, 253]),
    presents('Grapefruit Falls', 49, [1467, 108], [1468, 147]),
    presents('Monkey Caves', 229, [1480, 95], [1481, 127], [1482, 95], [1484, 90], [1483, 140], [1485, 108], [1486, 90], [1488, 90], [1487, 93]),
    presents('Fourside, Sewers', 241, [1519, 151], [1520, 13], [1522, 102], [1523, 9], [1521, 7]),
    presents('Cave by Grapefruit Falls', 209, [1469, 144]),
    presents('Belch’s Base', 226, [1461, 147], [1463, 116], [1462, 135], [1464, 191], [1465, 113], [1460, 8]),
    presents('Saturn Valley', 50, [1470, 150]),
    presents('Saturn Valley, Cave', 234, [1472, 143], [1473, 7], [1471, 159]),
    presents('Monkey Caves', 213, [1475, 12], [1474, 58], [1476, 160], [1477, 195], [1478, 100], [1479, 252]),
    presents('Fourside', 80, [1513, 116], [1512, 159]),
    presents('Milky Well Cave', 227, [1466, 81]),
    presents('Rainy Circle Cave', 225, [1449, 64], [1450, 144]),
    presents('Brick Road’s Dungeon', 224, [1448, 103], [1445, 37], [1447, 102], [1446, 149], [1444, 9]),
    presents('Winters, Cave', 225, [1451, 90]),
    presents('Dungeon Man', 216, [1540, 127], [1533, 98], [1532, 159], [1538, 0], [1535, 95], [1539, 113], [1530, 252], [1536, 3], [1537, 199], [1534, 238], [1541, 0], [1531, 219]),
    presents('Winters', 185, [1443, 10]),
    presents('Winters', 176, [1436, 88], [1437, 88], [1438, 88], [1439, 88], [1440, 88], [1441, 88], [1442, 88]),
    presents('Stonehenge Base', 235, [1459, 244], [1453, 114], [1457, 252]),
    presents('Stonehenge Base', 219, [1454, 15], [1455, 98]),
    presents('Pyramid', 0, [1526, 200], [1527, 69], [1524, 160], [1525, 115], [1528, 252], [1529, 59]),
    presents('Stonehenge Base', 236, [1456, 70], [1458, 115], [1452, 14]),
    presents('Moonside', 33, [1516, 233], [1517, 108], [1518, 129], [1514, 60], [1515, 155]),
    presents('Dalaam', 152, [1545, 110], [1548, 110], [1546, 236], [1547, 126]),
    presents('Dalaam', 73, [1542, 100], [1543, 252], [1544, 201]),
    presents('Pink Cloud Cave', 233, [1550, 159], [1549, 101], [1551, 73]),
    presents('Deep Darkness', 51, [1553, 101], [1557, 242], [1556, 190], [1554, 113], [1555, 252], [1552, 86]),
    presents('Tenda Village', 242, [1567, 45]),
    presents('Lumine Hall Cave', 208, [1559, 252], [1558, 57], [1562, 117], [1561, 87], [1563, 245], [1565, 246], [1564, 113], [1566, 148], [1560, 101]),
    presents('Lost Underworld', 1, [1571, 114], [1570, 61], [1568, 100], [1572, 63], [1569, 130]),
    presents('Fire Spring Cave', 211, [1573, 47], [1576, 160], [1575, 71], [1577, 115], [1574, 130]),
    presents('Magicant', 40, [1581, 24], [1580, 72], [1582, 207], [1578, 160], [1579, 98]),
    presents('Cave of the Past', 2, [1583, 25]),
];

/* in the order of the story: the last he can get to is who is shown */
export const KEEPERS: readonly Keeper[] = [
    keeper(33, 'Onett', 'Burger Shop', 164, 106, 232, 89, 90),
    keeper(8, 'Onett', 'Drugstore', 165, 111),
    keeper(9, 'Onett', 'Drugstore', 165, 17, 18, 49, 74, 64),
    keeper(40, 'Onett', 'Bakery', 162, 88, 103, 224, 226),
    keeper(338, 'Twoson', null, 16, 118, 119, 120, 121, 122, 123, 124),
    keeper(311, 'Twoson', null, 16, 161, 150, 54, 65, 7, 9),
    keeper(318, 'Twoson', null, 16, 190),
    keeper(316, 'Twoson', null, 16, 88, 103, 224, 226, 106, 232),
    keeper(295, 'Twoson', 'Department Store', 160, 111, 2),
    keeper(296, 'Twoson', 'Department Store', 160, 18, 28, 50, 64, 74, 78),
    keeper(291, 'Twoson', 'Department Store', 160, 106, 232, 89, 90),
    keeper(292, 'Twoson', 'Department Store', 160, 88, 103, 224, 226),
    keeper(404, 'Happy Happy Village', 'Drugstore', 165, 111, 128, 102, 224, 226, 106, 232),
    keeper(403, 'Happy Happy Village', 'Drugstore', 165, 19, 28, 65, 75, 78),
    keeper(536, 'Threed', null, 24, 38, 147, 144, 150),
    keeper(505, 'Threed', 'Drugstore', 166, 111, 112, 128, 154, 191),
    keeper(504, 'Threed', 'Drugstore', 166, 20, 29, 77, 149, 65),
    keeper(509, 'Threed', 'Bakery', 162, 88, 103, 102, 224, 226, 106, 232),
    keeper(606, 'Winters', 'Drugstore', 167, 212, 248, 221, 93, 225, 226, 232),
    keeper(708, 'Grapefruit Falls', null, 49, 102, 191, 232),
    keeper(715, 'Saturn Valley', 'House', 200, 149, 153, 128, 234, 130, 129, 165),
    keeper(714, 'Saturn Valley', 'House', 200, 58, 59, 60, 235),
    keeper(713, 'Saturn Valley', 'House', 200, 51, 54, 55, 66, 79),
    keeper(775, 'Dusty Dunes Desert', null, 64, 106, 232, 90, 93, 224, 127, 251),
    keeper(769, 'Dusty Dunes Desert', null, 64, 40, 147, 144, 150),
    keeper(747, 'Dusty Dunes Desert', 'Drugstore', 205, 21, 29, 30, 66, 81),
    keeper(749, 'Dusty Dunes Desert', 'Drugstore', 205, 127, 128, 191, 224, 226, 106, 93),
    keeper(959, 'Fourside', null, 32, 5, 9, 161, 150),
    keeper(934, 'Fourside', 'Department Store', 161, 19, 20, 21, 74),
    keeper(933, 'Fourside', 'Department Store', 161, 52, 81, 82, 79, 218, 2),
    keeper(923, 'Fourside', 'Department Store', 161, 111, 128, 108, 191),
    keeper(922, 'Fourside', 'Department Store', 161, 30, 31, 66, 67, 149, 154, 143),
    keeper(925, 'Fourside', 'Department Store', 161, 106, 232, 89, 90, 233),
    keeper(932, 'Fourside', 'Department Store', 161, 91, 103, 102, 190, 93),
    keeper(926, 'Fourside', 'Department Store', 161, 118, 119, 120, 121, 122, 123, 124),
    keeper(853, 'Fourside', 'Bakery', 162, 88, 103, 102, 224, 225, 226),
    keeper(936, 'Fourside', 'Department Store, south-west room', 196, 42, 147, 148, 144, 145),
    keeper(1374, 'Moonside', 'Hotel', 180, 106, 232, 90, 233, 226),
    keeper(1069, 'Summers', null, 56, 207),
    keeper(1061, 'Summers', null, 56, 198),
    keeper(1025, 'Summers', 'Restaurant', 179, 96, 94, 109, 107, 106, 232),
    keeper(1011, 'Summers', 'Shop', 171, 22, 31, 83, 67, 68, 69, 3),
    keeper(1008, 'Summers', 'Harbour House', 178, 82, 110, 129, 225, 226, 232, 106),
    keeper(1098, 'Dalaam', 'House', 152, 110, 236, 126, 100),
    keeper(1139, 'Scaraba', null, 144, 199, 200, 112),
    keeper(1156, 'Scaraba', null, 144, 118, 119, 120, 121, 122, 123, 124),
    keeper(1140, 'Scaraba', null, 144, 213, 216, 161, 56, 11, 162),
    keeper(1157, 'Scaraba', null, 144, 237, 238, 240, 91, 92, 232, 110),
    keeper(1146, 'Scaraba', null, 144, 246),
    keeper(1147, 'Scaraba', null, 144, 32, 43, 146, 133, 246, 242, 129),
    keeper(1123, 'Scaraba', 'Shop', 158, 127, 112, 129, 159, 108, 190),
    keeper(1125, 'Scaraba', 'Hotel', 153, 147, 148, 144, 145),
    keeper(1233, 'Deep Darkness', null, 51, 217, 222, 129, 242, 223, 108, 246),
    keeper(1232, 'Deep Darkness', null, 51, 53, 148, 146, 151),
    keeper(1282, 'Lost Underworld', null, 1, 214, 34, 85, 130, 243, 245, 246),
    keeper(1312, 'Magicant', 'House', 42, 247, 194),
];

/** Marks of the story that say when something can be had of somebody. */
export interface Times {
    /** every one of them is made; any one of those given together */
    readonly once?: ReadonlyArray<number | readonly number[]>;
    /** none of them is made yet */
    readonly until?: readonly number[];
    /** or this one is, whatever those say */
    readonly unless?: number;
}
/* the shops of Onett are shut, and the store's people gone, from a mark on */
const ONETT_SHUT = { until: [632] };
const STORE_GONE = { until: [57] };
const DEPARTMENT_STORE: readonly number[] = [934, 933, 923, 922, 925, 932, 926, 936];
/** Keepers who aren't always there, or whose door isn't always open. */
export const KEEPER_TIMES: ReadonlyMap<number, Times> = new Map<number, Times>([
    ...[33, 8, 9, 40].map((id): [number, Times] => [id, ONETT_SHUT]),
    [536, { until: [740] }],
    [708, { until: [213] }],
    [714, { once: [74] }],
    [775, { once: [174] }],
    ...DEPARTMENT_STORE.map((id): [number, Times] => [id, STORE_GONE]),
    [1069, { once: [617] }],
]);

/* the cave behind the houses, which the save has no mark of */
const CAVE = 'Saturn Valley, Cave';
/** Somebody who gives a thing, or sells one thing alone. */
export interface Giver extends Times {
    readonly id: number;
    readonly thing: number;
    /** the mark made as they give it; null for who goes on giving, or keeps no count of it */
    readonly givenMark: number | null;
    readonly area: string;
    readonly part: string | null;
    readonly place: string;
    /** told of only once the story is past a step */
    readonly after?: Step['id'];
    /** they want money for it */
    readonly sells?: boolean;
}
const giver = (
    [id, thing, givenMark]: readonly [id: number, thing: number, givenMark: number | null],
    area: string,
    part: string | null,
    place: number,
    more: Pick<Giver, 'after' | 'sells' | keyof Times> = {},
): Giver => ({ id, thing, givenMark, area, part, place: placeId(place), ...more });

export const GIVERS: readonly Giver[] = [
    giver([46, 196, null], 'Onett', 'The Minches’ House', 86, { after: 'step-neighbours', once: [303] }),
    giver([128, 54, 78], 'Onett', null, 8, { once: [108] }),
    giver([98, 202, 511], 'Onett', 'Library', 141, { until: [663, 89] }),
    giver([122, 76, 77], 'Onett', 'Treehouse', 201, { until: [73, 632] }),
    giver([94, 197, 512], 'Onett', 'House', 94, { until: [632] }),
    giver([86, 170, 80], 'Onett', 'Town Hall, the mayor’s room', 120, { after: 'step-gang', until: [73] }),
    giver([198, 193, 79], 'Onett', null, 8, { after: 'step-lacking', once: [132] }),
    giver([314, 92, null], 'Twoson', null, 16, { sells: true }),
    giver([313, 140, null], 'Twoson', null, 16, { sells: true }),
    giver([312, 163, 670], 'Twoson', null, 16, { sells: true }),
    giver([212, 176, 81], 'Twoson', 'Cycle Shop', 194, { until: [12, 13], unless: 638 }),
    giver([213, 188, 84], 'Twoson', 'Polestar Preschool', 129, { once: [[85, 13]], until: [73, 776] }),
    giver([222, 181, 82], 'Twoson', 'Apple Kid’s House', 97, { after: 'step-park', once: [112], until: [339] }),
    giver([254, 180, 85], 'Twoson', 'Everdred’s House', 100, { after: 'step-free', once: [12, 624] }),
    giver([329, 125, 553], 'Twoson', null, 16, { after: 'step-free', once: [[12, 13]], until: [549] }),
    giver([437, 1, 86], 'Peaceful Rest Valley', 'Cabin', 204, { after: 'step-cabin', until: [68, 13] }),
    giver([376, 171, 68], 'Happy Happy Village', 'Happy-Happyism Headquarters, far room', 154, { after: 'step-village' }),
    giver([594, 205, 604], 'Winters', 'Snow Wood Boarding School, west room', 176, { until: [88, 605] }),
    giver([594, 172, 88], 'Winters', 'Snow Wood Boarding School, west room', 176, { once: [605] }),
    giver([607, 104, 323], 'Winters', 'Drugstore', 167),
    giver([616, 210, 618], 'Winters', 'Dr. Andonuts’s Lab', 185, { after: 'step-shy', once: [620], until: [70] }),
    giver([794, 187, 385], 'Dusty Dunes Desert', null, 64),
    giver([779, 168, null], 'Dusty Dunes Desert', null, 64, { sells: true }),
    giver([770, 182, 90], 'Dusty Dunes Desert', null, 64, { after: 'step-mine', once: [272] }),
    giver([921, 178, null], 'Fourside', 'Department Store', 161, { until: [57], sells: true }),
    giver([848, 178, null], 'Fourside', 'Topolla Theater', 186, { sells: true }),
    giver([842, 183, 91], 'Fourside', 'Topolla Theater, backstage', 186, { after: 'step-trial', once: [140, 147, 374] }),
    giver([871, 189, 141], 'Fourside', 'Monotoli Building 7', 83, { after: 'step-maid', until: [73] }),
    giver([821, 166, 464], 'Monkey Caves', '19', 213, { once: [462] }),
    giver([829, 139, 554], 'Monkey Caves', 'far end', 213, { once: [516], until: [73, 764] }),
    giver([737, 249, 172], CAVE, 'Cave', 234, { once: [71], until: [74, 173] }),
    giver([737, 252, 171], CAVE, 'Cave', 234, { once: [71], until: [74, 172, 173] }),
    giver([737, 153, 173], CAVE, 'Cave', 234, { once: [71], until: [74] }),
    giver([1038, 185, 343], 'Summers', 'Museum, room upstairs', 187, { after: 'step-trial', once: [346] }),
    giver([1138, 141, null], 'Scaraba', null, 144, { sells: true }),
    giver([1149, 192, 336], 'Scaraba', null, 144, { after: 'step-pyramid', until: [445] }),
    giver([1240, 99, 439], 'Deep Darkness', null, 51),
    giver([1241, 99, 440], 'Deep Darkness', null, 51),
    giver([1242, 99, 441], 'Deep Darkness', null, 51),
    giver([1243, 99, 442], 'Deep Darkness', null, 51),
    giver([1244, 99, 443], 'Deep Darkness', null, 51),
    giver([1226, 209, 650], 'Deep Darkness', null, 51),
    giver([1252, 160, 92], 'Tenda Village', null, 242, { after: 'step-read', once: [155], until: [73] }),
    giver([660, 220, 644], 'Stonehenge Base', '8', 219, { after: 'step-stones', once: [51] }),
    giver([1273, 130, 223], 'Lost Underworld', 'north-west side', 74, { once: [75] }),
    giver([1335, 74, 93], 'Magicant', null, 40),
];

/** A town and its cave are one for what is had there: the save has no mark of the cave. */
export const townOf = (area: string): string => (area === CAVE ? 'Saturn Valley' : area);
