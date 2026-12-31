import { guard, type Condition, type MapLandmark } from '@mabelguide/sdk';
import { givenBy } from './events.js';
import type { Part } from './gazetteer.js';
import { DWARF_ELDER, giftPin, ISLANDER, KAKKARA_KING } from './guide.js';
import type { Maps, Thing } from './maps.js';
import { atLeast, ORB_MARKS, SEED_MARKS, within } from './marks.js';
import { WEAPONS } from './names.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { toWorld } from './places.js';
import { sealed, STEPS, type Goal } from './steps.js';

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
    return {
        id: `chest-${map}-${eventOf(thing)}`,
        label: 'Chest',
        world: spotOf(thing),
        kind: 'poi',
        category: PIN_CATEGORIES.chests,
        collectedBy: atLeast(thing.flag, thing.most + 1),
        ...(thing.least > 0 ? { hiddenWhen: { not: atLeast(thing.flag, thing.least) } } : {}),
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

const GIFTS: readonly (Goal & { over: Condition; from?: Condition })[] = [
    { ...ISLANDER, over: atLeast(0x29, 1) },
    { ...KAKKARA_KING, over: atLeast(0x29, 2), from: atLeast(0x29, 1) },
    { ...DWARF_ELDER, over: atLeast(0x5c, 1), from: atLeast(0x1e, 5) },
];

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

/** Where a step of the story is done: drawn for Next alone. */
function goals({ map, place }: Part, things: readonly Thing[]): MapLandmark[] {
    const events = new Set(STEPS.flatMap(({ goal }) => (goal?.map === map ? [goal.event] : [])));
    return [...events].flatMap((event): MapLandmark[] => {
        const thing = things.find(t => eventOf(t) === event);
        guard(thing !== undefined, () => `nothing on map ${map} sets off event ${event}`);
        const id = `goal-${map}-${event}`;
        const goal = { locationId: place, pinId: id };
        return [{ id, label: 'Here', world: spotOf(thing), kind: 'objective', goal }];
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
    return [...once, ...goals(part, things)];
}
