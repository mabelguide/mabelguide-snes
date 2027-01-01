import type { Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { both, hasBeen, mayName } from './been.js';
import { partOf, placeName } from './gazetteer.js';
import { atLeast, from, within, type Stretch } from './marks.js';
import type { Step } from './steps.js';
import { ARMOR_NUMBERS, GOOD_PRICES, STOCKS } from './thing-numbers.js';
import { ARMOR, GOODS } from './things.js';

/*
 * Who sells what, where one can sleep, who forges, and the cannons. Each stands where the cartridge has the event
 * that does it, and is there and at work for as long as the cartridge says. `cartridge.test.ts` holds each to it,
 * both ways.
 */

interface Stand {
    readonly map: number;
    readonly event: number;
    /** how he looks, where he isn't the usual one of his trade */
    readonly kind?: number;
    /** the values of a mark at which this one is there and does what it is marked for; any of several,
     * and always without */
    readonly open?: readonly Stretch[];
}
/* who stands there, by the cartridge's number for how he looks */
const MERCHANT = 207;
const CAT = 153;
const WATTS = 156;
const CANNON_KEEPER = 206;

export interface Keeper extends Stand {
    /** the cats sell where nobody else does, for twice as much */
    readonly isNeko?: true;
    /** and all but one save the game */
    readonly saves?: true;
    readonly stock: number;
    /** the story has led them there once this step is over, or by this mark; null where it is gone by then */
    readonly since: Step['id'] | Stretch | null;
    /** the place has shut behind them from here on, whoever may stand there still */
    readonly shut?: Condition;
}

const only = (mark: number, least: number, most: number): readonly Stretch[] => [
    { mark, least, most },
];
/* they are still aboard as the fight there ends (12), and set down in the desert only after a scene (14) */
const OFF_THE_SHIP = from(0x28, 14);
const NEKO = { isNeko: true, saves: true } as const;

/** In the order the story comes to them. */
/* prettier-ignore */
export const KEEPERS: readonly Keeper[] = [
    {
        map: 257, event: 768, stock: 0, since: 'step-home',
        open: [...only(0x10, 0, 3), ...only(0x10, 10, 15)], shut: atLeast(0x10, 11),
    },
    { map: 279, event: 153, stock: 1, since: 'step-palace', ...NEKO },
    { map: 261, event: 219, stock: 2, since: 'step-castle', open: only(0x12, 0, 14) },
    { map: 261, event: 218, stock: 5, since: 'step-castle', open: only(0x12, 9, 14) },
    { map: 280, event: 771, stock: 3, since: 'step-navel', open: only(0x12, 0, 14) },
    { map: 73, event: 471, stock: 1, since: 'step-navel', open: only(0x17, 0, 0), ...NEKO },
    { map: 293, event: 772, kind: 154, stock: 4, since: 'step-smith' },
    { map: 28, event: 471, stock: 1, since: null, open: only(0x17, 0, 0), ...NEKO },
    { map: 308, event: 478, stock: 1, since: 'step-witch', open: only(0x17, 0, 7), ...NEKO },
    { map: 52, event: 572, stock: 6, since: 'step-upper', open: only(0x20, 0, 2), ...NEKO },
    { map: 59, event: 572, stock: 6, since: 'step-moogles', open: only(0x20, 3, 15), ...NEKO },
    { map: 282, event: 775, kind: 175, stock: 7, since: 'step-matango' },
    { map: 89, event: 777, stock: 9, since: OFF_THE_SHIP, open: only(0x29, 0, 14) },
    { map: 298, event: 776, kind: 159, stock: 8, since: 'step-ice' },
    { map: 78, event: 1631, stock: 8, since: 'step-ice', ...NEKO },
    { map: 127, event: 778, stock: 10, since: 'step-number', open: only(0x30, 0, 14) },
    { map: 126, event: 779, stock: 11, since: 'step-southtown', open: only(0x33, 0, 14) },
    { map: 342, event: 780, stock: 12, since: 'step-dark' },
    { map: 62, event: 792, stock: 12, since: 'step-dark', open: only(0x3f, 0, 5), ...NEKO },
    { map: 125, event: 781, stock: 13, since: 'step-gold', open: only(0x37, 0, 14) },
    { map: 37, event: 782, stock: 14, since: 'step-tasnica', open: only(0x3c, 4, 14) },
    { map: 195, event: 793, stock: 15, since: 'step-city', open: only(0x41, 3, 4), isNeko: true },
];

interface Inn extends Stand {
    readonly price: number;
}
export const INNS: readonly Inn[] = [
    { map: 259, event: 800, price: 5 },
    { map: 262, event: 220, price: 10, open: only(0x12, 0, 14) },
    { map: 281, event: 801, price: 10, open: only(0x12, 0, 14) },
    { map: 292, event: 802, kind: 154, price: 15 },
    { map: 274, event: 804, kind: 175, price: 50 },
    { map: 376, event: 804, price: 50 },
    { map: 299, event: 804, kind: 159, price: 50 },
    { map: 127, event: 805, price: 100, open: only(0x30, 0, 14) },
    { map: 126, event: 806, price: 120, open: only(0x33, 0, 14) },
    { map: 125, event: 808, price: 200, open: only(0x37, 0, 14) },
    { map: 341, event: 807, price: 150 },
];

export interface Smith extends Stand {
    readonly since: Step['id'] | Stretch;
}
export const SMITHS: readonly Smith[] = [
    { map: 294, event: 432, since: 'step-axe', open: only(0x14, 7, 14) },
    { map: 55, event: 573, since: 'step-upper', open: only(0x20, 0, 2) },
    { map: 59, event: 573, since: 'step-moogles', open: only(0x20, 3, 15) },
    { map: 336, event: 615, since: 'step-matango' },
    { map: 89, event: 700, since: OFF_THE_SHIP },
    { map: 298, event: 885, since: 'step-ice' },
    { map: 126, event: 888, since: 'step-southtown', open: only(0x33, 0, 14) },
    { map: 342, event: 985, since: 'step-dark', open: only(0x3e, 0, 14) },
    { map: 125, event: 188, since: 'step-gold', open: only(0x37, 0, 14) },
    { map: 71, event: 574, since: 'step-city', open: only(0x47, 0, 0) },
];

const LATER = only(0x24, 8, 15);
export const CANNONS: readonly Stand[] = [
    { map: 159, event: 206 },
    { map: 171, event: 223 },
    { map: 57, event: 207 },
    { map: 158, event: 208, open: LATER },
    { map: 157, event: 225, open: LATER },
    { map: 156, event: 224, open: LATER },
    { map: 155, event: 226, open: LATER },
];

const ARMOR_PRICES = new Map(ARMOR_NUMBERS.map(([armor, price]) => [armor, price]));
/** What a keeper asks for a thing. */
export function priceOf({ isNeko }: Keeper, thing: { good: number } | { armor: number }): number {
    const price = 'good' in thing ? GOOD_PRICES[thing.good] : ARMOR_PRICES.get(thing.armor);
    return need(price ?? undefined, 'a thing with no price') * (isNeko ? 2 : 1);
}
export const stockOf = ({ stock }: Keeper): (typeof STOCKS)[number] =>
    need(STOCKS[stock], `no list ${stock}`);

const sells = (keeper: Keeper, thing: { good: number } | { armor: number }): boolean =>
    'good' in thing
        ? stockOf(keeper).goods.includes(thing.good)
        : stockOf(keeper).armor.includes(thing.armor);

const openOf = ({ open }: Stand): Condition | undefined => {
    const [one, ...more] = (open ?? []).map(within);
    return one && more.length > 0 ? { any: [one, ...more] } : one;
};

function goodsOf(keeper: Keeper): string {
    const { goods, armor } = stockOf(keeper);
    return [
        ...goods.map(good => `${GOODS[good] ?? ''} (${priceOf(keeper, { good })} GP)`),
        ...armor.map(
            piece => `${ARMOR.get(piece) ?? ''} (${priceOf(keeper, { armor: piece })} GP)`,
        ),
    ].join(', ');
}

export interface StandPin extends Stand {
    readonly id: string;
    /** how who stands there looks */
    readonly looks: number;
    readonly what: 'shop' | 'inn' | 'smith' | 'cannon';
    readonly label: string;
    readonly context: string;
    /** he is called by his name from here on, and "Shop" before; always by the label without */
    readonly namedWhen?: Condition;
    /** while this one is there and at work; always without */
    readonly isOpen?: Condition;
    /** once they are in the place or the story has led them there: what it sells can be read then */
    readonly told: Condition;
}
const pinId = (what: StandPin['what'], { map, event }: Stand): string => `${what}-${map}-${event}`;
const pinned = (
    what: StandPin['what'],
    stand: Stand,
): Omit<StandPin, 'label' | 'context' | 'looks'> => {
    const isOpen = openOf(stand);
    const { map, event } = stand;
    const { place } = need(partOf(map), `map ${map} is in no place`);
    /* an inn and a cannon go by the first who sells or forges in the same place */
    const since = [...KEEPERS, ...SMITHS].find(one => partOf(one.map)?.place === place)?.since;
    return {
        what,
        map,
        event,
        id: pinId(what, stand),
        told: hasBeen(place, since ?? null),
        ...(isOpen ? { isOpen } : {}),
    };
};
const FIRST_SHOT = 159;
/* a cat says who he is as he sells: the first of them, and where he lives has his name */
const FIRST_CAT = 279;
const KNOWS_CATS = hasBeen(
    need(partOf(FIRST_CAT), 'the first cat is in no place').place,
    'step-palace',
);
const isNamedLater = ({ isNeko, map }: Keeper): boolean => isNeko === true && map !== FIRST_CAT;
export const STANDS: readonly StandPin[] = [
    ...KEEPERS.map(keeper => ({
        ...pinned('shop', keeper),
        looks: keeper.kind ?? (keeper.isNeko ? CAT : MERCHANT),
        label: keeper.isNeko ? 'Neko' : 'Shop',
        ...(isNamedLater(keeper) ? { namedWhen: KNOWS_CATS } : {}),
        context: [
            ...(keeper.saves ? ['Saves your game.'] : []),
            `Sells ${keeper.isNeko ? 'at twice the price: ' : ''}${goodsOf(keeper)}.`,
            ...(keeper.isNeko && !keeper.saves ? ['This one doesn’t save your game.'] : []),
        ].join(' '),
    })),
    ...INNS.map(inn => ({
        ...pinned('inn', inn),
        looks: inn.kind ?? MERCHANT,
        label: 'Inn',
        context: `A night costs ${inn.price} GP, and you can save here. Everyone’s HP and MP are full again after it.`,
    })),
    ...SMITHS.map(smith => ({
        ...pinned('smith', smith),
        looks: smith.kind ?? WATTS,
        label: 'Smith',
        context: 'Forges a weapon one level further, for GP and an orb of its kind.',
    })),
    ...CANNONS.map(cannon => ({
        ...pinned('cannon', cannon),
        looks: CANNON_KEEPER,
        label: 'Cannon',
        context:
            cannon.map === FIRST_SHOT
                ? 'Shoots you far away. The first shot is paid for; after that it is 50 GP.'
                : 'Shoots you far away, for 50 GP.',
    })),
];

/** Those in whose place a word is wanted beside the mark: each goes as a spot of the place, for the app names one of
 * those at every zoom and a person only close by. */
export const KEPT: readonly StandPin[] = STANDS.filter(({ what }) => what !== 'cannon');
/** The mark of a cat before they know what he is called. */
export const unnamedId = (id: string): string => `${id}-unnamed`;

/** While what one who is there and sells it has can be read: until then its name would be kept back there as well. */
export function namedAtShop(thing: { good: number } | { armor: number }): Condition | undefined {
    const told = KEEPERS.filter(keeper => sells(keeper, thing)).map(keeper => {
        const { told: isTold, isOpen } = pinned('shop', keeper);
        return both([isTold, ...(isOpen ? [isOpen] : [])]);
    });
    return told.length > 0 ? { any: told } : undefined;
}

/** Somebody is marked for what they sell, forge or let: the mark of who they are would lie on top of it. */
export const isStand = (map: number, event: number, isIn: (stretch: Stretch) => boolean): boolean =>
    [...KEEPERS, ...INNS, ...SMITHS].some(
        stand =>
            stand.map === map &&
            stand.event === event &&
            (stand.open === undefined || stand.open.some(isIn)),
    );

/** One place a thing is to be had: what is said of it there, and when that holds. */
export interface Had {
    readonly place: string;
    readonly says: string;
    readonly when: Condition;
    readonly pin: { readonly pinId: string; readonly locationId: string };
}
const hadName = (what: StandPin['what'], { map, event }: Stand): string =>
    `had-${what}-${map}-${event}`;
function hadWhen(stand: Keeper | Smith): Condition {
    const { place } = need(partOf(stand.map), `map ${stand.map} is in no place`);
    const isOpen = openOf(stand);
    return both([
        /* a title may name a place they have yet to get to */
        mayName(place),
        hasBeen(place, stand.since),
        ...(isOpen ? [isOpen] : []),
        ...('shut' in stand && stand.shut ? [{ not: stand.shut }] : []),
    ]);
}
/** When each who sells or forges is told of from afar, by name: many things ask the same, and a copy in each made
 * the pack three times as long to load. */
export const HAD_CONDITIONS: Readonly<Record<string, Condition>> = Object.fromEntries([
    ...KEEPERS.flatMap(keeper => {
        const name = hadName('shop', keeper);
        const when = hadWhen(keeper);
        return isNamedLater(keeper)
            ? [
                  [name, both([when, KNOWS_CATS])] as const,
                  [unnamedId(name), both([when, { not: KNOWS_CATS }])] as const,
              ]
            : [[name, when] as const];
    }),
    ...SMITHS.map(smith => [hadName('smith', smith), hadWhen(smith)] as const),
]);
function hadAt(what: 'shop' | 'smith', stand: Keeper | Smith, says: string): Had {
    const { place } = need(partOf(stand.map), `map ${stand.map} is in no place`);
    return {
        place: placeName(place) ?? place,
        says,
        when: { ref: hadName(what, stand) },
        pin: { pinId: pinId(what, stand), locationId: place },
    };
}

/** Who sells it, the one the story led them to last first. A cat they don't know yet is a shop here as on the Map, and its
 * mark there is the one without his name. */
export const soldBy = (thing: { good: number } | { armor: number }): Had[] =>
    KEEPERS.filter(keeper => sells(keeper, thing))
        .flatMap(keeper => {
            const price = `${priceOf(keeper, thing)} GP`;
            const had = hadAt('shop', keeper, `${keeper.isNeko ? 'Neko' : 'Shop'}, ${price}`);
            if (!isNamedLater(keeper)) return [had];
            const unnamed: Had = {
                ...had,
                says: `Shop, ${price}`,
                when: { ref: unnamedId(hadName('shop', keeper)) },
                pin: { ...had.pin, pinId: unnamedId(had.pin.pinId) },
            };
            return [had, unnamed];
        })
        .reverse();

export const forgedBy = (): Had[] =>
    SMITHS.map(smith => hadAt('smith', smith, 'The smith forges it further')).reverse();
