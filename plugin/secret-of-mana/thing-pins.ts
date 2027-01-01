import { guard, type Condition, type MapLandmark } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { foeKey } from './actor-keys.js';
import { both } from './been.js';
import { FIGHTS } from './boss-fights.js';
import { givenBy } from './events.js';
import { FOE_NAMES } from './foe-names.js';
import { partOf, type Part } from './gazetteer.js';
import { GIFTS } from './givers.js';
import { giftPin } from './guide.js';
import { STANDS, unnamedId } from './keepers.js';
import type { Maps, Thing } from './maps.js';
import { atLeast, ORB_MARKS, SEED_MARKS, within } from './marks.js';
import { WEAPONS } from './names.js';
import { personName } from './people.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { toWorld } from './places.js';
import { goalPin, isWay, sealed, STEPS, type Goal, type WayGoal } from './steps.js';
import { lockPins } from './usables.js';
import { walkedLayers, waysOverTime } from './ways.js';

/*
 * What stands on a map and is worth a mark: chests, Mana Seeds, whoever has a gift, and where a step
 * of the story is done. From the game's own list of what stands on each map.
 */

const FIELD_PX = 16;
const EVENT = 0x7ff;
const CHEST = 235;
const SEED = 223;
const ORB_CHESTS = 0x670;
/* what sealing a seed sets off, by its mark */
const SEALING = new Map([
    ...[0x588, 0x12e].map(event => [event, SEED_MARKS[0]] as const),
    [0x58b, SEED_MARKS[1]],
    [0x58a, SEED_MARKS[2]],
    [0x589, SEED_MARKS[3]],
    [0x58c, SEED_MARKS[4]],
    [0x58d, SEED_MARKS[5]],
    [0x58e, SEED_MARKS[6]],
]);
/* a chest the game shuts, opened or not, by its mark: from which value on */
const SHUT = new Map([[0xdd, 2]]);
/* the two things a chest gives, by the game's number */
const THINGS = new Map([
    [0x46, 'Magic Rope'],
    [0xa4, 'Whip'],
]);

const eventOf = (thing: Thing): number => thing.event & EVENT;
const spotOf = ({ x, y }: Thing): MapLandmark['world'] =>
    toWorld((x + 0.5) * FIELD_PX, (y + 0.5) * FIELD_PX);

/**
 * The save has no mark of its own for a chest with an orb: it stands while few enough orbs of its
 * kind are found. So one that is gone may have been opened, or a later orb was found instead.
 */
function orbChest({ map }: Part, thing: Thing, kind: number): MapLandmark {
    const weapon = WEAPONS[kind];
    guard(weapon !== undefined, () => `no weapon ${kind}`);
    const mark = ORB_MARKS[kind];
    guard(thing.flag === mark, () => `an orb chest on map ${map} goes by mark ${thing.flag}`);
    const orbs = thing.most === 0 ? 'an orb' : `${thing.most + 1} orbs`;
    return {
        id: `chest-${map}-${eventOf(thing)}`,
        label: 'Weapon orb',
        world: spotOf(thing),
        kind: 'poi',
        category: PIN_CATEGORIES.orbs,
        hiddenWhen: atLeast(mark, thing.most + 1),
        holds: `An orb for the ${weapon}`,
        context: `It stands here until you have found ${orbs} of its kind, wherever they come from.`,
    };
}

function chest(maps: Maps, { map }: Part, thing: Thing): MapLandmark {
    const { things, money } = givenBy(maps.rom, eventOf(thing));
    const holds = [
        ...things.map(number => THINGS.get(number) ?? `Thing ${number}`),
        ...(money > 0 ? [`${money} GP`] : []),
    ].join(', ');
    const opened = thing.most + 1;
    const shut = SHUT.get(thing.flag);
    const collectedBy = shut
        ? within({ mark: thing.flag, least: opened, most: shut - 1 })
        : atLeast(thing.flag, opened);
    /* once it is shut nothing tells whether it was opened, so it is no longer marked */
    const hiddenWhen =
        thing.least > 0
            ? { not: atLeast(thing.flag, thing.least) }
            : shut && atLeast(thing.flag, shut);
    return {
        id: `chest-${map}-${eventOf(thing)}`,
        label: 'Chest',
        world: spotOf(thing),
        kind: 'poi',
        category: PIN_CATEGORIES.chests,
        collectedBy,
        ...(hiddenWhen ? { hiddenWhen } : {}),
        ...(shut ? { context: 'It is gone once you walk into the front hall.' } : {}),
        holds,
    };
}

const seed = ({ map }: Part, thing: Thing, mark: number): MapLandmark => ({
    id: `seed-${map}`,
    label: 'Mana Seed',
    world: spotOf(thing),
    kind: 'poi',
    category: PIN_CATEGORIES.seeds,
    collectedBy: within(sealed(mark)),
});

function gifts({ map }: Part, thing: Thing): MapLandmark[] {
    return GIFTS.filter(gift => gift.map === map && gift.event === eventOf(thing)).map(gift => ({
        id: giftPin(gift),
        label: 'Speak here',
        world: spotOf(thing),
        kind: 'npc',
        category: PIN_CATEGORIES.people,
        collectedBy: gift.over,
        ...(gift.from ? { hiddenWhen: { not: gift.from } } : {}),
    }));
}

const CATEGORY_OF = {
    shop: { category: PIN_CATEGORIES.shops },
    inn: { category: PIN_CATEGORIES.inns },
    smith: { category: PIN_CATEGORIES.smiths },
    cannon: { category: PIN_CATEGORIES.cannons },
} as const;
/** Who sells, forges or has a bed, and the cannons, while each is there and at work. */
function stands({ map }: Part, things: readonly Thing[]): MapLandmark[] {
    return STANDS.filter(stand => stand.map === map).flatMap(
        ({ id, what, event, looks, label, namedWhen, context, isOpen, told }) => {
            const thing = things.find(t => eventOf(t) === event);
            guard(
                thing?.kind === looks,
                () => `who has event ${event} on map ${map} isn't drawn as ${looks}`,
            );
            const during = (...when: readonly Condition[]): Pick<MapLandmark, 'hiddenWhen'> => {
                const all = [...(isOpen ? [isOpen] : []), ...when];
                return all.length > 0 ? { hiddenWhen: { not: both(all) } } : {};
            };
            const pin = {
                id,
                label,
                world: spotOf(thing),
                /* a spot, drawn as who stands there by the pack's pin rules; a cannon is a way out */
                kind: what === 'cannon' ? ('exit' as const) : ('entry' as const),
                ...CATEGORY_OF[what],
                context,
                contextRevealWhen: told,
            };
            return namedWhen === undefined
                ? [{ ...pin, ...during() }]
                : [
                      { ...pin, ...during(namedWhen) },
                      { ...pin, id: unnamedId(id), label: 'Shop', ...during({ not: namedWhen }) },
                  ];
        },
    );
}

/* two who are one after the other on one spot stand side by side */
const ASIDE_PX = 24;

/** Where a boss was beaten. Until then the live mark alone says where he is, so nobody is named too soon or twice. */
export function bossPins({ map }: Part, things: readonly Thing[]): MapLandmark[] {
    return FIGHTS.filter(one => one.map === map).map(({ kind, past, isFrom }) => {
        const thing = things.find(one => one.kind === (isFrom ?? kind));
        guard(thing !== undefined, () => `boss ${kind} isn't on map ${map}`);
        const [x, y, z] = spotOf(thing);
        const beaten = within(past);
        return {
            id: `boss-${kind}`,
            label: need(FOE_NAMES[kind], `boss ${kind} has no name`),
            notes: foeKey(kind),
            world: [isFrom === undefined ? x : x + ASIDE_PX, y, z],
            kind: 'enemy',
            category: PIN_CATEGORIES.bosses,
            hiddenWhen: { not: beaten },
            revealWhen: beaten,
            collectedBy: beaten,
        };
    });
}

/* "Cave" for "Cave 2" */
const withoutNumber = (name: string): string => name.replace(/ \d+$/, '');
/**
 * What the spot of a step is called. Its mark is drawn at every spoiler level: somebody is called by how they look,
 * and where a fight waits the room stands for it.
 */
function goalName(goal: Goal | WayGoal, here: Part, thing: Thing | undefined): string {
    if (goal.called !== undefined) return goal.called;
    const who = thing && personName(thing.kind, eventOf(thing), () => false);
    const room = isWay(goal) ? need(partOf(goal.to), `map ${goal.to} is in no place`) : here;
    return who ?? withoutNumber(room.name);
}

/** Where a step of the story is done: drawn for Next alone. */
function goals(maps: Maps, here: Part, things: readonly Thing[]): MapLandmark[] {
    const { map, place } = here;
    const all = STEPS.flatMap(({ goal }) => (goal?.map === map ? [goal] : []));
    const byId = new Map(all.map(goal => [goalPin(goal), goal]));
    return [...byId].map(([id, goal]): MapLandmark => {
        const thing = isWay(goal) ? undefined : things.find(one => eventOf(one) === goal.event);
        const target = isWay(goal)
            ? waysOverTime(maps, map, walkedLayers(maps).get(map) ?? 0).find(({ to }) =>
                  to.includes(goal.to),
              )
            : thing;
        guard(target !== undefined, () => `nothing on map ${map} is ${id}`);
        return {
            id,
            label: goalName(goal, here, thing),
            /* a way's middle is counted from the corner of its field, and somebody stands in the middle of one */
            world: isWay(goal)
                ? toWorld(target.x * FIELD_PX, target.y * FIELD_PX)
                : toWorld((target.x + 0.5) * FIELD_PX, (target.y + 0.5) * FIELD_PX),
            kind: 'objective',
            goal: { locationId: place, pinId: id },
        };
    });
}

export function thingPins(maps: Maps, part: Part): MapLandmark[] {
    const things = maps.things(part.map);
    const pins = things.flatMap((thing): MapLandmark[] => {
        const event = eventOf(thing);
        if (thing.kind === CHEST) {
            const kind = event - ORB_CHESTS;
            return [
                kind >= 0 && kind < WEAPONS.length
                    ? orbChest(part, thing, kind)
                    : chest(maps, part, thing),
            ];
        }
        const mark = thing.kind === SEED ? SEALING.get(event) : undefined;
        return mark === undefined ? gifts(part, thing) : [seed(part, thing, mark)];
    });
    /* a seed is listed once for each way it looks */
    const once = pins.filter((pin, i) => pins.findIndex(p => p.id === pin.id) === i);
    return [
        ...once,
        ...lockPins(maps, part, walkedLayers(maps).get(part.map) ?? 0),
        ...stands(part, things),
        ...bossPins(part, things),
        ...goals(maps, part, things),
    ];
}
