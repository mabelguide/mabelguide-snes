import type { PackTheme, PinRule } from '@mabelguide/sdk';
import { figureId } from './figures.js';

/* The game's own drawings that stand for a kind of mark on the Map or for a page of the app, by the game's own numbers. */

const TRASH_CAN = 214;
const GIFT_BOX = 195;
const STANDING_CASKET = 322;
const TELEPHONE = 215;
const CASH_MACHINE = 259;
const HINT_SIGN = 446;
const METEORITE = 197;
/* what somebody says, over their head */
const SPEECH = 232;
const HIM = 1;

/** Every look a telephone and a cash machine have. */
export const TELEPHONES: readonly number[] = [TELEPHONE, 216, 385, 411, 427];
export const CASH_MACHINES: readonly number[] = [CASH_MACHINE, 428, 447];

/* as they stand in some places alone; any other present is the box with the bow, and any other casket the one that stands up */
export const OTHER_LOOKS: ReadonlyMap<number, readonly number[]> = new Map([
    [
        233,
        [
            1474, 1476, 1478, 1479, 1480, 1481, 1482, 1483, 1484, 1485, 1486, 1487, 1488, 1511,
            1542, 1543, 1544, 1545, 1546, 1547, 1548,
        ],
    ],
    [33, [1568, 1569, 1570, 1571, 1572]],
    [262, [1434, 1435]],
]);
const BY_LABEL: ReadonlyArray<readonly [label: string, figure: number]> = [
    ['Present', GIFT_BOX],
    ['Trash can', TRASH_CAN],
    ['Casket', STANDING_CASKET],
    ['Telephone', TELEPHONE],
    ['Cash machine', CASH_MACHINE],
    ['Hint Shop', HINT_SIGN],
];

/** Each present is drawn on the Map as it stands there. */
export const LOOKS_ON_MAP: readonly PinRule[] = [
    ...[...OTHER_LOOKS].map(([figure, presents]) => ({
        id: `looks-${figure}`,
        match: { ids: presents.map(present => `present-${present}`) },
        icon: figureId(figure),
    })),
    ...BY_LABEL.map(([label, figure]) => ({
        id: `looks-${figure}`,
        match: { kind: 'poi' as const, label },
        icon: figureId(figure),
    })),
];

/** The app's own pages. */
export const TAB_ICONS: NonNullable<PackTheme['tabIcons']> = {
    map: figureId(HIM),
    inventory: figureId(GIFT_BOX),
    missions: figureId(METEORITE),
    reference: figureId(HINT_SIGN),
    chat: figureId(SPEECH),
};
export const LOOK_FIGURES: readonly number[] = [
    ...OTHER_LOOKS.keys(),
    ...BY_LABEL.map(([, figure]) => figure),
    HINT_SIGN,
    METEORITE,
    SPEECH,
];
