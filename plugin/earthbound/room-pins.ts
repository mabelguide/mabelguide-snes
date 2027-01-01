import type { Condition, MapLandmark } from '@mabelguide/sdk';
import { ROM } from './addresses.js';
import { findBoss, metBoss } from './bosses.js';
import { CAST_BY_FIGURE } from './cast.js';
import { findDesk } from './desks.js';
import { findFight, findFightAt } from './fights.js';
import { foeName, FOES, isMet } from './foes.js';
import type { Floor, Gazetteer } from './gazetteer.js';
import { everHappened } from './guide.js';
import {
    isAlwaysOpen,
    lockOf,
    neverOpens,
    shutWithTown,
    TOWN_IS_SHUT,
    waitsForHim,
} from './locks.js';
import { CASH_MACHINES, TELEPHONES } from './looks.js';
import { happened, holdsWhen } from './marks.js';
import { isHeard, isTold } from './melodies.js';
import type { Door, Held, Person } from './people.js';
import { photographPins } from './photographs.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { REST_LABEL, REST_WORDS, RESTS } from './rests.js';
import { sanctuariesOf, sanctuaryPin } from './sanctuaries.js';
import { toWorld } from './places.js';
import { GOALS, spotOf } from './goals.js';
import { GIVERS } from './thing-places.js';
import { givesByMarks } from './thing-reference.js';
import { THING_NAMES } from './things.js';

/* What a floor's map marks: the ways out of it, its presents, and who and what helps him there. */

const TILE_PX = 8;

/* what somebody looks like, by the number of the game's drawing */
const TRASH_CAN = 214;
const CASKETS: readonly number[] = [262, 322];
const HELPS: ReadonlyArray<{
    readonly looks: readonly number[];
    readonly label: string;
    readonly category: string;
    readonly context?: string;
}> = [
    {
        looks: TELEPHONES,
        label: 'Telephone',
        category: PIN_CATEGORIES.phones,
        context: 'Call your father from here to save.',
    },
    { looks: CASH_MACHINES, label: 'Cash machine', category: PIN_CATEGORIES.cash },
    {
        looks: [136],
        label: 'Hint Shop',
        category: PIN_CATEGORIES.hints,
        context: 'Sells a hint on where to go next.',
    },
    {
        looks: [189],
        label: 'Healer',
        category: PIN_CATEGORIES.healers,
        context: 'Cures what a night’s sleep doesn’t.',
    },
];

const heldName = (holds: Held): string => {
    switch (holds.kind) {
        case 'thing':
            return THING_NAMES[holds.thing] ?? `Thing ${holds.thing}`;
        case 'money':
            return `$${holds.amount}`;
        case 'nothing':
            return 'Nothing';
    }
};

const presentLabel = (looks: number): string => {
    if (looks === TRASH_CAN) return 'Trash can';
    return CASKETS.includes(looks) ? 'Casket' : 'Present';
};

const not = (condition: Condition): Condition => ({ not: condition });
/* somebody who comes or goes with the story isn't there the rest of the time */
const goneWhen = ({ thereWhen }: Person): Condition[] =>
    thereWhen === null ? [] : [holdsWhen({ ...thereWhen, isMade: !thereWhen.isMade })];
const awayWhen = (person: Person): Pick<MapLandmark, 'hiddenWhen'> => {
    const [gone] = goneWhen(person);
    return gone ? { hiddenWhen: gone } : {};
};

const THINGS_A_SHOP = 7;
const THING_BYTES = 39;
const PRICE = 26;

function goodsOf({ world: { rom } }: Gazetteer, shop: number): string {
    const goods = [...rom.part(ROM.shops + shop * THINGS_A_SHOP, THINGS_A_SHOP)].filter(
        thing => thing !== 0,
    );
    return goods
        .map(thing => {
            const price = rom.word(ROM.things + thing * THING_BYTES + PRICE);
            return `${heldName({ kind: 'thing', thing })} ($${price})`;
        })
        .join(', ');
}

function personPin(gazetteer: Gazetteer, person: Person): MapLandmark | null {
    const { id, x, y, looks, present, script } = person;
    const world = toWorld(x, y);
    if (present)
        return {
            id: `present-${id}`,
            label: presentLabel(looks),
            world,
            kind: 'poi',
            category: PIN_CATEGORIES.presents,
            collectedBy: happened(present.openedMark),
            holds: heldName(present.holds),
        };
    const shop = gazetteer.shops.get(script);
    const desk = findDesk(id);
    if (shop !== undefined)
        return {
            id: `shop-${id}`,
            label: 'Shop',
            world,
            kind: 'npc',
            category: PIN_CATEGORIES.shops,
            context: `Sells ${goodsOf(gazetteer, shop)}.${desk ? ' Gets you all a doctor, for money.' : ''}`,
            ...awayWhen(person),
        };
    if (desk)
        return {
            id: `desk-${id}`,
            label: desk.label,
            world,
            kind: 'poi',
            category: PIN_CATEGORIES.desks,
            ...awayWhen(person),
        };
    const help = HELPS.find(h => h.looks.includes(looks));
    if (!help) return null;
    const { looks: _looks, ...pin } = help;
    return { id: `help-${id}`, ...pin, world, kind: 'poi', ...awayWhen(person) };
}

/** Where a door leads, in words: within a town or cave, only what is there. A room with a number alone keeps
 * the place's last word, "Caves 3". */
export function wayName(here: Floor, there: Floor | undefined): string {
    if (there === undefined) return 'A way out';
    if (there.area !== here.area || there.name === there.area) return `To ${there.name}`;
    const rest = there.name.slice(there.area.length).replace(/^[, ]+/, '');
    const isNumber = /^\d+$/.test(rest);
    return `To ${isNumber ? `${there.area.split(' ').at(-1)} ` : ''}${rest}`;
}

/** A house of the town with nobody in it who sells or heals: its door is one of the quiet ones. */
export const isOrdinaryHouse = (here: Floor, there: Floor | undefined, helps: boolean): boolean =>
    here.part === null && there?.part === 'House' && !helps;

const isOfHelp = (gazetteer: Gazetteer, floor: Floor | undefined): boolean =>
    floor?.people.some(
        person =>
            !person.present && (RESTS.has(person.id) || personPin(gazetteer, person) !== null),
    ) ?? false;

/* doors side by side that lead to one floor are one door to him */
const NEAR_PX = 3 * TILE_PX;
const isBeside = (a: Door, b: Door): boolean =>
    Math.abs(a.x - b.x) <= NEAR_PX && Math.abs(a.y - b.y) <= NEAR_PX;

/* late in the story the first town is shut: another mark then says so, and a tap opens its words, not the room he can't get to */
function withTownShut(pin: MapLandmark, doors: readonly Door[]): MapLandmark[] {
    const isShut = shutWithTown(doors);
    if (!isShut) return [pin];
    const { contextRevealWhen: _shutBefore, opensPlace: _leads, ...late } = pin;
    return [
        { ...pin, hiddenWhen: isShut },
        {
            ...late,
            id: `${pin.id}${AGAIN}`,
            context: TOWN_IS_SHUT,
            hiddenWhen: { not: isShut },
        },
    ];
}
/** The end of the id of a door's second mark. */
export const AGAIN = '-again';

/** The ways out of a floor, each with what opens it where it waits for something. */
export function exitPins(gazetteer: Gazetteer, here: Floor): MapLandmark[] {
    const groups: Array<{ readonly there: Floor | undefined; readonly doors: Door[] }> = [];
    for (const door of here.doors) {
        const there = gazetteer.at(door.toX, door.toY);
        /* a house that is only ever locked: its door leads to its own doorstep */
        if (there === here || neverOpens(door.opensWhen)) continue;
        /* one that waits is no part of one that is open, close as they are: its sign would be lost */
        const isOpen = isAlwaysOpen([door]);
        const group = groups.find(
            g =>
                g.there === there &&
                isAlwaysOpen(g.doors) === isOpen &&
                g.doors.some(d => isBeside(d, door)),
        );
        if (group) group.doors.push(door);
        else groups.push({ there, doors: [door] });
    }
    /* the app takes one pin of a floor as the way to a place; the others lead there all the same */
    const opened = new Set<string>([here.place]);
    return groups.flatMap(({ there, doors }, i): MapLandmark[] => {
        const along = (axis: 'x' | 'y'): number =>
            doors.reduce((sum, door) => sum + door[axis], 0) / doors.length + TILE_PX / 2;
        const isFirst = there !== undefined && !opened.has(there.place);
        if (there) opened.add(there.place);
        const pin: MapLandmark = {
            id: `way-${here.room.paint}-${here.room.number}-${i + 1}`,
            label: wayName(here, there),
            world: toWorld(along('x'), along('y')),
            kind: 'exit',
            ...(isOrdinaryHouse(here, there, isOfHelp(gazetteer, there)) && !waitsForHim(doors)
                ? { category: PIN_CATEGORIES.houses }
                : { category: PIN_CATEGORIES.ways }),
            /* a house of the town he stands in is no secret: only another town's name waits */
            ...(there && there.area !== here.area ? { area: there.place } : {}),
            ...(isFirst ? { opensPlace: there.place } : {}),
            /* a door to another room of the same place: the Map changes to it */
            ...(there?.place === here.place ? { opensFloor: there.id } : {}),
            ...lockOf(doors),
        };
        return withTownShut(pin, doors);
    });
}

function sanctuaryPins(gazetteer: Gazetteer, here: Floor): MapLandmark[] {
    return sanctuariesOf(gazetteer)
        .filter(({ x, y }) => gazetteer.at(x, y) === here)
        .map(({ melody, i, x, y }) => ({
            id: sanctuaryPin(i),
            label: 'Your Sanctuary',
            world: toWorld(x, y),
            kind: 'poi',
            category: PIN_CATEGORIES.sanctuaries,
            collectedBy: isHeard(i),
            hiddenWhen: { not: isTold(melody, i) },
        }));
}

/* of several who are to be fought, one that is beaten is no longer where to go */
function wonAlready(person: number): Pick<MapLandmark, 'hiddenWhen'> {
    const fight = findFight(person);
    return fight ? { hiddenWhen: everHappened(fight.won) } : {};
}

/** Where a step of the story is done, if somebody or something stands there: drawn for Next alone. */
const goalPins = ({ people, place }: Floor): MapLandmark[] =>
    people
        .filter(({ id }) => GOALS.get(id) === place)
        .map(({ id, x, y }) => ({
            id: `goal-${id}`,
            label: spotOf(id),
            world: toWorld(x, y),
            kind: 'objective',
            goal: { locationId: place, pinId: `goal-${id}` },
            ...wonAlready(id),
        }));

/** Who stands there and fights: told once he has met one, and ticked once the fight is won. */
function fightPins({ people }: Floor): MapLandmark[] {
    return people.flatMap((person): MapLandmark[] => {
        const fight = findFightAt(person.id);
        if (!fight) return [];
        const won = everHappened(fight.won);
        const boss = findBoss(fight.foe);
        const foe = FOES.find(({ numbers }) => numbers.includes(fight.foe));
        const known = boss ? metBoss(boss) : foe ? isMet(foe) : won;
        const met = { any: [known, won] };
        return [
            {
                id: `fight-${person.id}`,
                label: foeName(fight.foe),
                world: toWorld(person.x, person.y),
                kind: 'enemy',
                ...(boss
                    ? { category: PIN_CATEGORIES.bosses }
                    : { category: PIN_CATEGORIES.fights }),
                hiddenWhen: { not: met },
                revealWhen: met,
                collectedBy: won,
            },
        ];
    });
}

/** Who has something for him, once he has been there: ticked when it is given. */
function givesPins({ people }: Floor): MapLandmark[] {
    return people.flatMap(person => {
        const gifts = GIVERS.filter(({ id }) => id === person.id);
        const [first] = gifts;
        if (!first) return [];
        const given = gifts.flatMap(({ givenMark }) => givenMark ?? []).map(happened);
        const isTicked = given.length === gifts.length;
        const things = gifts.map(({ thing }) => heldName({ kind: 'thing', thing })).join(', ');
        return [
            {
                id: `gives-${person.id}`,
                world: toWorld(person.x, person.y),
                kind: 'npc' as const,
                ...(first.sells
                    ? { label: 'Shop', category: PIN_CATEGORIES.shops, context: `Sells ${things}.` }
                    : {
                          label: 'Has something for you',
                          category: PIN_CATEGORIES.gives,
                          holds: things,
                      }),
                hiddenWhen: {
                    any: [
                        not({ any: gifts.map(gift => givesByMarks(gift).told) }),
                        ...goneWhen(person),
                    ],
                },
                ...(isTicked ? { collectedBy: { all: given } } : {}),
            },
        ];
    });
}

/* while somebody gives something to him, or a rest, that is what their mark says */
const restsWhen = (person: number): Condition[] => {
    const rest = RESTS.get(person);
    return rest === undefined ? [] : [rest ?? { all: [] }];
};
const waitsWithAGift = (person: number): Condition[] =>
    GIVERS.filter(({ id }) => id === person).map(gift => givesByMarks(gift).waits);

/** Where they get well for nothing, while it is given: under the name of who gives it, once he knows it. */
function restPins({ people }: Floor): MapLandmark[] {
    return people.flatMap((person): MapLandmark[] => {
        const [rests] = restsWhen(person.id);
        if (!rests) return [];
        const met = CAST_BY_FIGURE.get(person.looks);
        const closed = [
            ...(RESTS.get(person.id) ? [not(rests)] : []),
            ...goneWhen(person),
            ...waitsWithAGift(person.id),
        ];
        const pin = {
            world: toWorld(person.x, person.y),
            category: PIN_CATEGORIES.rests,
            context: REST_WORDS,
        };
        const hides = (also: readonly Condition[]): Pick<MapLandmark, 'hiddenWhen'> =>
            closed.length + also.length > 0 ? { hiddenWhen: { any: [...closed, ...also] } } : {};
        const plain = {
            id: `rest-${person.id}`,
            label: REST_LABEL,
            kind: 'poi' as const,
            ...pin,
        };
        if (!met) return [{ ...plain, ...hides([]) }];
        const named = {
            id: `rest-with-${person.id}`,
            label: met.name,
            kind: 'npc' as const,
            ...pin,
        };
        if (!met.met) return [{ ...named, ...hides([]) }];
        return [
            { ...plain, ...hides([met.met]) },
            { ...named, ...hides([not(met.met)]), revealWhen: met.met },
        ];
    });
}

/** Those he knows by name, where they are at this point of the story. */
function knownPins({ people }: Floor): MapLandmark[] {
    return people.flatMap(person => {
        const known = CAST_BY_FIGURE.get(person.looks);
        if (!known || person.present || findFightAt(person.id)) return [];
        if (RESTS.get(person.id) === null) return [];
        const marked = [...waitsWithAGift(person.id), ...restsWhen(person.id)];
        const unmet: Condition[] = known.met ? [{ not: known.met }] : [];
        const hidden = [...unmet, ...goneWhen(person), ...marked];
        return [
            {
                id: `who-${person.id}`,
                label: known.name,
                world: toWorld(person.x, person.y),
                kind: 'npc' as const,
                category: PIN_CATEGORIES.people,
                ...(hidden.length > 0 ? { hiddenWhen: { any: hidden } } : {}),
                ...(known.met ? { revealWhen: known.met } : {}),
            },
        ];
    });
}

export const pinsOf = (gazetteer: Gazetteer, floor: Floor): MapLandmark[] => [
    ...exitPins(gazetteer, floor),
    ...sanctuaryPins(gazetteer, floor),
    ...photographPins(gazetteer, floor),
    ...goalPins(floor),
    ...fightPins(floor),
    ...givesPins(floor),
    ...knownPins(floor),
    ...restPins(floor),
    ...floor.people.flatMap(person => personPin(gazetteer, person) ?? []),
];
