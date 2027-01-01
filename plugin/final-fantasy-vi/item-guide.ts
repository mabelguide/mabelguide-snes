import { actorLabelToSlug, guard, guardNotNull, type Catalogue, type Condition } from '@mabelguide/sdk';
import { happened, isOpened } from './flags.js';
import { doneOf } from './guide.js';
import { KINDS, type KindId } from './kinds.js';
import { ITEM_NAMES } from './names.js';
import { SIDES } from './side-quests.js';
import { CHAPTERS, TURNED } from './steps.js';
import {
    ADDS,
    BETS,
    CHESTS,
    DEFENSE,
    IN_CHESTS,
    ON_FOES,
    POWER,
    STOCKS,
    type Chest,
    type Stock,
} from './thing-numbers.js';
import { THING_WORDS } from './thing-words.js';
import { allMarked } from './things.js';

/*
 * What a thing is good for, and where another is to be had. The app draws the lines of an entry as
 * they are, so those that name no place are all it gets outright: a town, a chest or a bet is a row,
 * which waits until he has been there.
 */

type Entry = NonNullable<Catalogue['itemGuide']>[number];

/** He has been through the step: whatever it names is behind him. */
function through(step: string): Condition {
    const found = CHAPTERS.flatMap(({ steps }) => steps).find(({ id }) => id === `step-${step}`);
    guardNotNull(found, `no step is called ${step}`);
    const done = doneOf(found);
    guardNotNull(done, `nothing says that ${step} is over`);
    return done;
}
function errand(id: string): Condition {
    const found = SIDES.find(side => side.id === id);
    guardNotNull(found, `no errand is called ${id}`);
    return found.done;
}
/* gone once the world is */
const before = (condition: Condition): Condition => ({
    all: [condition, { not: happened(TURNED) }],
});

/* the step that has brought him to each town, or to where he can walk or fly to it, and the one that has
 * once the world has turned: three are no more by then. The save doesn't say where he has been */
const TOWNS: Readonly<Record<string, readonly [step: string, later?: string]>> = {
    Narshe: ['castle', 'tomb'],
    'Figaro Castle': ['castle-talk', 'engine'],
    'South Figaro': ['harbour', 'cave-again'],
    'Returners’ Hideout': ['hideout'],
    Mobliz: ['east-boy'],
    Nikeah: ['east-current', 'thieves'],
    Kohlingen: ['tower', 'castle-west'],
    Jidoor: ['letter', 'tomb'],
    Vector: ['factory'],
    Albrook: ['factory', 'leave-island'],
    Tzen: ['factory', 'falling-house'],
    Maranda: ['factory', 'tomb'],
    Thamasa: ['village', 'tomb'],
    Airship: ['return', 'tomb'],
};

const BEEN: Readonly<Record<string, Condition>> = {
    kolts: before(through('ridge')),
    gate: before(through('gate')),
    mountain: before(through('statues')),
    mine: through('stand'),
    'mine-later': errand('mine-again'),
    'harbour-cellar': through('town-clock'),
    'harbour-cave': through('cave-again'),
    zozo: through('tower'),
    village: through('village'),
    figaro: through('engine'),
    tomb: through('tomb'),
    tower: through('three-ways'),
    plain: errand('cave-on-the-plain'),
    fanatics: errand('magic-tower'),
    castle: errand('queen'),
    swallowed: errand('swallowed'),
    phoenix: errand('star-mountains'),
    'zozo-mountain': errand('letters-from-zozo'),
    painter: errand('painter'),
    'white-cave': errand('white-cave'),
};

const townName = (town: string): string => `in-${actorLabelToSlug(town).replaceAll('_', '-')}`;
const opensName = (shop: number): string => `opens-${shop}`;
const sellsName = (shop: number): string => `sells-${shop}`;
const beenName = (been: string): string => `been-${been}`;
/** He stands where somebody sells things now: some shops stand empty for part of the story. */
export const IN_A_SHOP: Condition = {
    any: [...new Set(STOCKS.map(([, place]) => place))].map(at => ({
        all: [
            { at },
            { any: STOCKS.filter(([, place]) => place === at).map(([shop]) => ({ ref: opensName(shop) })) },
        ],
    })),
};
const closedName = ([, bit]: Chest): string => `closed-${bit}`;
export const BETS_OPEN = 'bets-open';

/* the town still stands, and he has come to it since the world turned, if it has */
function beenTo(town: string): Condition {
    const steps = TOWNS[town];
    guardNotNull(steps, `no step leads to ${town}`);
    const [step, later] = steps;
    return { any: [before(through(step)), ...(later === undefined ? [] : [through(later)])] };
}

export const ITEM_CONDITIONS: Record<string, Condition> = {
    ...Object.fromEntries(Object.keys(TOWNS).map(town => [townName(town), beenTo(town)])),
    /* the keeper is there, and sells this now */
    ...Object.fromEntries(
        STOCKS.map(([shop, , , , marks]): [string, Condition] => [opensName(shop), allMarked(marks)]),
    ),
    /* and he has been to the town */
    ...Object.fromEntries(
        STOCKS.map(([shop, , town]): [string, Condition] => [
            sellsName(shop),
            { all: [{ ref: townName(town) }, { ref: opensName(shop) }] },
        ]),
    ),
    ...Object.fromEntries(Object.entries(BEEN).map(([id, when]) => [beenName(id), when])),
    /* he has been there, and left it closed */
    ...Object.fromEntries(
        CHESTS.map((chest): [string, Condition] => [
            closedName(chest),
            { all: [{ ref: beenName(chest[4]) }, { not: isOpened(chest[1]) }] },
        ]),
    ),
    [BETS_OPEN]: { all: [happened(TURNED), through('tomb')] },
};

const isA = (id: KindId, item: number): boolean =>
    KINDS.some(kind => kind.id === id && kind.things.includes(item));

function strengthOf(item: number): string[] {
    /* dice go by what they show */
    if (isA('weapons', item)) return (POWER[item] ?? 0) > 1 ? [`Power ${POWER[item]}.`] : [];
    const defense = DEFENSE[item - POWER.length];
    return defense ? [`Defense ${defense[0]}, against magic ${defense[1]}.`] : [];
}

const ADDS_TO = ['vigor', 'speed', 'stamina', 'magic'] as const;
/** "Vigor +5, speed -2." */
function addsOf(item: number): string[] {
    const [, ...adds] = ADDS.find(([id]) => id === item) ?? [item];
    const all = ADDS_TO.flatMap((name, i) => {
        const by = adds[i] ?? 0;
        return by === 0 ? [] : [`${name} ${by > 0 ? '+' : ''}${by}`];
    }).join(', ');
    return all === '' ? [] : [`${all.charAt(0).toUpperCase()}${all.slice(1)}.`];
}

const SOLD: ReadonlySet<number> = new Set(STOCKS.flatMap(([, , , , , sells]) => sells));
const WON: ReadonlySet<number> = new Set(BETS.map(([, wins]) => wins));
/* what neither a shop, a chest, an enemy nor a bet gives, and a prize the game keeps dark */
const OTHERWISE: Readonly<Record<string, string>> = {
    Illumina: 'Only a bet wins it.',
    'Merit Award': 'Only a bet wins it.',
    ValiantKnife: 'The only one there is.',
    'Cursed Shld': 'The only one there is.',
    'Paladin Shld': 'What the Cursed Shld becomes.',
    'Chocobo Brsh': 'Somebody joins with it.',
    Cards: 'Somebody joins with them.',
    MetalKnuckle: 'Somebody joins with it.',
    'Leather Hat': 'Somebody joins with it.',
    LeatherArmor: 'Somebody joins with it.',
};

/** "In shops, in chests and from enemies.": no place, so it can be read from the start. */
export function whereOf(item: number): string {
    const ways = [
        ...(SOLD.has(item) ? ['in shops'] : []),
        ...(IN_CHESTS.includes(item) ? ['in chests'] : []),
        ...(ON_FOES.includes(item) ? ['from enemies'] : []),
    ];
    if (ways.length === 0) {
        const other = WON.has(item) ? 'Only a bet wins it.' : OTHERWISE[nameOf(item)];
        guardNotNull(other, `nothing says where ${nameOf(item)} is from`);
        return other;
    }
    const all = [ways.slice(0, -1).join(', '), ...ways.slice(-1)].filter(Boolean).join(' and ');
    return `${all.charAt(0).toUpperCase()}${all.slice(1)}.`;
}

const nameOf = (item: number): string => {
    const name = ITEM_NAMES[item];
    guardNotNull(name, `no thing has the number ${item}`);
    return name;
};
const namesOf = (items: readonly number[]): string =>
    [items.slice(0, -1).map(nameOf).join(', '), ...items.slice(-1).map(nameOf)]
        .filter(Boolean)
        .join(' or ');

const plainWords = (item: number): string =>
    isA('shields', item) ? 'Now and then it blocks a blow.' : 'Nothing more to it.';

type Row = NonNullable<Entry['rows']>[number];

function anyOf(names: readonly string[]): Condition {
    const refs = names.map(ref => ({ ref }));
    const [only, ...more] = refs;
    return only && more.length === 0 ? only : { any: refs };
}

function betsOn(item: number): Row[] {
    const wins = BETS.find(([bet]) => bet === item)?.[1];
    const bets = BETS.flatMap(([bet, won]) => (won === item && bet !== item ? [bet] : []));
    const detail = [
        ...(wins === undefined || wins === item ? [] : [`Bet this to win ${nameOf(wins)}.`]),
        ...(bets.length === 0 ? [] : [`To win this, bet ${namesOf(bets)}.`]),
    ].join(' ');
    return detail === '' ? [] : [{ label: 'Colosseum', detail, revealWhen: { ref: BETS_OPEN } }];
}

/* a town sells one thing in one shop, whichever of its stocks it is */
function shopRows(stocks: readonly Stock[]): Row[] {
    return [...new Set(stocks.map(([, , town]) => town))].map(town => {
        const here = stocks.filter(stock => stock[2] === town);
        return {
            label: town,
            detail: [...new Set(here.map(([, , , kind]) => kind))].join(', '),
            revealWhen: anyOf(here.map(([shop]) => sellsName(shop))),
        };
    });
}

function chestRows(chests: readonly Chest[]): Row[] {
    return [...new Set(chests.map(([, , , name]) => name))].map(name => {
        const here = chests.filter(chest => chest[3] === name);
        return {
            label: name,
            detail: here.every(chest => chest[5])
                ? 'Something hidden, not found yet'
                : 'A chest you left closed',
            revealWhen: anyOf(here.map(closedName)),
        };
    });
}

/* `map-77-100-1` is a room of map 77, and a pin's id has the map's number */
const mapOf = (place: string): string => place.split('-')[1] ?? '';

function entryOf(item: number): Entry {
    const title = nameOf(item);
    const stocks = STOCKS.filter(([, , , , , sells]) => sells.includes(item));
    const chests = CHESTS.filter(chest => chest[0] === item);
    const rows = [...shopRows(stocks), ...chestRows(chests), ...betsOn(item)];
    const pins = [
        ...stocks.map(([shop, place]) => ({
            when: { ref: sellsName(shop) },
            pinId: `shop-${mapOf(place)}-${shop}`,
            locationId: place,
        })),
        ...chests.map(chest => ({
            when: { ref: closedName(chest) },
            pinId: `chest-${mapOf(chest[2])}-${chest[1]}`,
            locationId: chest[2],
        })),
    ];
    const does = [...addsOf(item), THING_WORDS[title] ?? ''].filter(Boolean);
    const strength = strengthOf(item);
    guard(strength.length + does.length > 0, () => `nothing to say of ${title}`);
    const summary = [...strength, ...(does.length > 0 ? does : [plainWords(item)])].join(' ');
    return {
        id: `thing-${item}`,
        title,
        item: `item_${item}`,
        summary,
        where: whereOf(item),
        ...(rows.length > 0 ? { rows } : {}),
        ...(pins.length > 0 ? { pins } : {}),
    };
}

export const ITEM_GUIDE: readonly Entry[] = KINDS.flatMap(({ things }) => things).map(entryOf);
