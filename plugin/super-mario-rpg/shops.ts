import { guardNotNull, type Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { happened, type Mark } from './marks.js';
import { floorWith } from './places.js';
import { overStep } from './side-quests.js';
import type { Step } from './steps.js';
import { THING_NAMES } from './things.js';

/*
 * Who sells what, and where one can sleep. A stock is the cartridge's own list, by its number there, and a
 * keeper stands where the event that opens it is. `cartridge.test.ts` holds both to the cartridge.
 */

/** What each keeper's list has, by the number the scripts open it with. */
/* prettier-ignore */
export const STOCKS: readonly (readonly number[])[] = [
    [96, 99, 102, 103, 37, 38, 76, 84],
    [96, 99, 102, 103],
    [39, 40, 76, 84, 85, 87, 86],
    [123, 126, 80, 88, 79],
    [8, 9, 10, 41, 44, 42, 43, 97, 100],
    [14, 15, 16, 13, 45, 46, 47, 48, 83, 97, 100],
    [111, 104, 105, 153, 154],
    [20, 14, 15, 16, 50, 51, 52, 53, 97, 100, 102, 103, 127],
    [112, 120, 144, 113, 114],
    [119],
    [119, 121],
    [119, 121, 122],
    [119, 121, 122, 108],
    [18, 19, 20, 21, 22, 7, 8, 9, 10, 13, 14, 15, 16, 17, 35],
    [50, 51, 52, 53, 37, 38, 39, 40, 41, 42, 44, 45, 46, 47, 48],
    [76, 84, 85, 86, 87, 74],
    [96, 97, 99, 100, 102, 103, 127],
    [23, 54, 97, 100, 102, 103, 127],
    [97, 100, 102, 103, 127],
    [59, 60, 61, 62, 63],
    [175],
    [97, 100, 102, 103, 127, 24, 25, 26, 27, 55, 56, 57, 58],
    [97, 100, 102, 127, 59, 60, 61, 62, 63],
    [97, 100, 102, 127, 64, 65, 66, 67, 68],
    [97, 98, 100, 102, 103, 127, 119],
];

/** A list, and the marks any of which has the keeper open it; always without. */
type Opened = readonly [stock: number, marks?: readonly Mark[]];

interface Stand {
    /** the room he stands in, and the event of his */
    readonly room: number;
    readonly event: number;
}
export interface Keeper extends Stand {
    /** what he is called on the Map, and in a thing's list of places */
    readonly kind: string;
    readonly opens: readonly Opened[];
    /** his shop is open to him, and its place known, once this step is over, or once this is set */
    readonly since: Step['id'] | { readonly mark: Mark };
    /** and somebody else is there from when this one is */
    readonly until?: Step['id'];
    /** in place of the plain list, or after it */
    readonly says?: string;
    readonly adds?: string;
}

const MEMBER: readonly Mark[] = ['7051.4', '7054.5', '7054.6'];
const ITEMS = 'Item shop';

export const SHOPS: readonly Keeper[] = [
    { room: 47, event: 338, kind: ITEMS, opens: [[0]], since: 'step-chancellor' },
    { room: 87, event: 525, kind: ITEMS, opens: [[1]], since: 'step-rose-town' },
    { room: 87, event: 526, kind: 'Armor shop', opens: [[2]], since: 'step-rose-town' },
    { room: 308, event: 1148, kind: 'Shop for Frog Coins', opens: [[3]], since: 'step-elder' },
    { room: 336, event: 1624, kind: ITEMS, opens: [[4]], since: 'step-mines' },
    { room: 7, event: 602, kind: 'Shop and inn', opens: [[5]], since: 'step-chapel' },
    {
        room: 75,
        event: 1112,
        kind: 'Shop for Frog Coins',
        opens: [[6]],
        since: 'step-sage',
        adds: 'Talk to a tadpole, and the keeper swims up.',
    },
    {
        room: 75,
        event: 1116,
        kind: 'Juice bar',
        opens: [[9], [10, MEMBER], [11, MEMBER.slice(1)], [12, MEMBER.slice(2)]],
        since: 'step-sage',
        says: 'Sells FroggieDrink, and one thing more for each card the songs of the pond bring. Talk to a tadpole, and the keeper swims up.',
    },
    { room: 130, event: 3297, kind: ITEMS, opens: [[7]], since: 'step-dive' },
    { room: 169, event: 3311, kind: ITEMS, opens: [[7]], since: 'step-captain' },
    {
        room: 213,
        event: 1140,
        kind: ITEMS,
        opens: [[8]],
        since: 'step-elder',
        until: 'step-beach',
        says: 'Sells bombs and mushrooms, only while the town is so strange. Later the keeper sells a Beetle Box and buys beetles.',
    },
    { room: 310, event: 1173, kind: 'Weapon shop', opens: [[13]], since: 'step-true-elder' },
    { room: 310, event: 1174, kind: 'Armor shop', opens: [[14]], since: 'step-true-elder' },
    { room: 313, event: 1171, kind: 'Accessory shop', opens: [[15]], since: 'step-true-elder' },
    { room: 311, event: 1170, kind: ITEMS, opens: [[16]], since: 'step-true-elder' },
    { room: 398, event: 2054, kind: ITEMS, opens: [[17], [20, ['7088.7']]], since: 'step-landlady' },
    {
        room: 353,
        event: 2100,
        kind: 'Shop and inn',
        opens: [[18], [19]],
        since: 'step-dragon',
    },
    { room: 344, event: 3643, kind: ITEMS, opens: [[21]], since: 'step-statue-maker' },
    { room: 452, event: 1862, kind: ITEMS, opens: [[22]], since: 'step-doors' },
    { room: 450, event: 1863, kind: ITEMS, opens: [[23]], since: 'step-roof' },
    { room: 406, event: 2643, kind: ITEMS, opens: [[24]], since: { mark: '7059.5' } },
];

/** Who sells a thing or two outright, with no list: each thing with the mark it is sold under, or none
 *  where there is always another. */
export interface Seller extends Stand {
    readonly kind: string;
    readonly since: Step['id'];
    readonly says: string;
    readonly sells: ReadonlyArray<
        readonly [thing: number, detail: string, sold?: Mark, since?: Step['id']]
    >;
}
export const SELLERS: readonly Seller[] = [
    {
        room: 336,
        event: 2272,
        kind: 'Seller of finds',
        since: 'step-beach',
        says: 'Sells old things, each of them once, and has more later on.',
        sells: [
            [148, 'Sold once, for 100 coins', '7088.1'],
            [145, 'Sold once, for 200 coins', '7088.0'],
            [34, 'Sold once, for 300 coins, by the name of Metal Plate', '7088.2', 'step-five'],
        ],
    },
    {
        room: 336,
        event: 1626,
        kind: 'Trader',
        since: 'step-landlady',
        says: 'Trades a Carbo Cookie for a Shiny Stone.',
        sells: [[137, 'Traded for a Shiny Stone in the item shop']],
    },
    {
        room: 108,
        event: 1643,
        kind: 'Trader',
        since: 'step-mines',
        says: 'Trades a Shiny Stone for Fireworks.',
        sells: [[138, 'Traded for Fireworks by a girl in the town']],
    },
    {
        room: 339,
        event: 1872,
        kind: 'Fireworks',
        since: 'step-mines',
        says: 'Sells Fireworks for 500 coins.',
        sells: [[172, 'Sold for 500 coins']],
    },
    {
        room: 309,
        event: 1169,
        kind: 'Beetles',
        since: 'step-true-elder',
        says: 'Sells a Beetle Box, and buys the beetles you catch in it.',
        sells: [[146, 'Sold for 50 coins, and 100 more the first time']],
    },
];

/** Where he can sleep: HP and FP are whole again after it. */
export const INNS: readonly Stand[] = [
    { room: 49, event: 289 },
    { room: 85, event: 289 },
    { room: 337, event: 1633 },
    { room: 305, event: 1168 },
    { room: 399, event: 2081 },
    { room: 343, event: 3644 },
];

const nameOf = (thing: number): string => need(THING_NAMES.get(thing), `no thing has the number ${thing}`);
const stockOf = (stock: number): readonly number[] => need(STOCKS[stock], `no list ${stock}`);

function contextOf({ opens, says, adds }: Keeper): string {
    const [[first] = []] = opens;
    guardNotNull(first, 'a keeper with nothing to sell');
    const always = opens.filter(([, marks]) => marks === undefined).flatMap(([stock]) => stockOf(stock));
    return [says ?? `Sells ${always.map(nameOf).join(', ')}.`, ...(adds ? [adds] : [])].join(' ');
}

export interface StandPin extends Stand {
    readonly id: string;
    readonly label: string;
    readonly isInn: boolean;
    readonly context: string;
}

const pinId = (what: string, { room, event }: Stand): string => `${what}-${room}-${event}`;
const SLEEPS = 'HP and FP are full again after a night.';
export const STANDS: readonly StandPin[] = [
    ...SHOPS.map(keeper => ({
        ...pinned('shop', keeper),
        label: keeper.kind,
        isInn: false,
        context: contextOf(keeper),
    })),
    ...SELLERS.map(seller => ({
        ...pinned('shop', seller),
        label: seller.kind,
        isInn: false,
        context: seller.says,
    })),
    ...INNS.map(inn => ({
        ...pinned('inn', inn),
        label: 'Inn',
        isInn: true,
        context: SLEEPS,
    })),
];
function pinned(what: string, { room, event }: Stand): Pick<StandPin, 'id' | 'room' | 'event'> {
    return { id: pinId(what, { room, event }), room, event };
}

/** One place a thing is sold: what it says there, and when that holds. */
export interface Sold {
    readonly place: string;
    readonly says: string;
    readonly when: Condition;
    readonly pin: { readonly pinId: string; readonly locationId: string };
}

const both = (all: readonly Condition[]): Condition => {
    const [only] = all;
    return only && all.length === 1 ? only : { all: [...all] };
};
const sinceOf = (since: Keeper['since']): Condition =>
    typeof since === 'string' ? overStep(since) : happened(since.mark);

function soldAt(stand: Stand, says: string, when: readonly Condition[]): Sold {
    const { place } = need(floorWith(stand.room), `room ${stand.room} is in no place`);
    return {
        place: place.name,
        says,
        when: both(when),
        pin: { pinId: pinId('shop', stand), locationId: place.id },
    };
}

/** What is had once, and no list of anybody's: with its mark on the Map, which may be there for something else too. */
interface Once {
    readonly thing: number;
    readonly room: number;
    readonly pin: string;
    readonly says: string;
    /** it can be had from the end of this step on, to the end of that one, and until one of these is set */
    readonly since: Step['id'];
    readonly until?: Step['id'];
    readonly had?: readonly Mark[];
}
const DOORS = {
    room: 144,
    pin: 'chest-144-0',
    says: 'A prize for each way through the six doors',
    since: 'step-bus',
    until: 'step-doors',
} as const;
export const ONCE: readonly Once[] = [
    ...[29, 30, 31, 32].map(thing => ({ thing, ...DOORS })),
    {
        thing: 12,
        room: 197,
        pin: 'chest-197-0',
        says: 'The chest above the seesaw, once the seesaw throws you up to it',
        since: 'step-tower',
        had: ['7048.0'],
    },
    {
        thing: 130,
        room: 47,
        pin: 'shop-47-338',
        says: 'The item shop trades it for the rare coin',
        since: 'step-thief',
        had: ['7083.4'],
    },
    {
        thing: 166,
        room: 301,
        pin: 'chest-301-1',
        says: 'The chest that hangs out of reach at first',
        since: 'step-sewers',
        had: ['7055.4'],
    },
];
export function hadOnce(thing: number): Sold[] {
    return ONCE.filter(once => once.thing === thing).map(({ room, pin, says, since, until, had = [] }) => {
        const { place } = need(floorWith(room), `room ${room} is in no place`);
        return {
            place: place.name,
            says,
            when: both([
                overStep(since),
                ...(until ? [{ not: overStep(until) }] : []),
                ...had.map(mark => ({ not: happened(mark) })),
            ]),
            pin: { pinId: pin, locationId: place.id },
        };
    });
}

export function soldBy(thing: number): Sold[] {
    return [
        ...SHOPS.flatMap(keeper => {
            const has = keeper.opens.filter(([stock]) => stockOf(stock).includes(thing));
            if (has.length === 0) return [];
            const isAlways = has.some(([, marks]) => marks === undefined);
            const marks = has.flatMap(([, any = []]) => any);
            return [
                soldAt(keeper, keeper.kind, [
                    sinceOf(keeper.since),
                    ...(keeper.until ? [{ not: overStep(keeper.until) }] : []),
                    ...(isAlways ? [] : [{ any: [...new Set(marks)].map(happened) }]),
                ]),
            ];
        }),
        ...SELLERS.flatMap(seller =>
            seller.sells
                .filter(([sold]) => sold === thing)
                .map(([, says, sold, since]) =>
                    soldAt(seller, says, [
                        overStep(since ?? seller.since),
                        ...(sold ? [{ not: happened(sold) }] : []),
                    ]),
                ),
        ),
    ];
}
