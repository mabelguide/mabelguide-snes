import type { Condition, MapLandmark } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { SQUARE_PX } from './graphics.js';
import { besideOf, pixelOf, type Cell } from './ground.js';
import { CHESTS_SET, STORY_SET } from './game-id.js';
import { heldBy, LIKE_A_CHEST } from './held-by.js';
import { happened } from './marks.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import type { Part } from './part.js';
import { floorId, floorWith, RIDES, toWorld, type FloorPlan, type PlacePlan } from './places.js';
import { firstChestOf, floorsOf, roomOf, thingsOf, waysOf, type Spot, type Thing } from './rooms.js';
import { bossesIn, tipAt } from './boss-pins.js';
import { goalPin } from './guide.js';
import { STANDS } from './shops.js';
import { SIDES, sidePin } from './side-quests.js';
import { STEPS } from './steps.js';
import { thingNameOf } from './text.js';
import { hiddenThingOf, isHiddenChest, leadsOf, type HiddenThing, type Leads } from './scripts.js';

/* What a floor's map marks: the ways out of it, its chests, and where the game is saved. */

/* the event of the block one saves at */
const SAVES = 80;
interface Way extends Pick<Leads, 'to'> {
    /** its event may also bring him back to the same room: it counts the ways he took before */
    readonly depends?: boolean;
    readonly at: { readonly x: number; readonly y: number };
}

/** A floor and the ground of its room. */
export interface PlannedFloor {
    readonly plan: FloorPlan;
    readonly cells: readonly Cell[];
}

export interface PicturedFloor extends PlannedFloor {
    readonly part: Part;
}

/** A room's ways out: those of its own list, and the spots whose event takes him elsewhere. */
function exitsOf(rom: Cartridge, cells: readonly Cell[], room: number): Way[] {
    const cellAt = (at: Spot): Cell | undefined =>
        cells.find(({ column, row }) => column === at.x && row === at.y);
    /* a spot says from how low it can be set off, so the ground itself says how high it is: its
     * first floor from there on, a water's bed too. Over every floor, it is where the spot says */
    const onGround = (at: Spot): Way['at'] => {
        const floors = cellAt(at)?.floors ?? [];
        const level = floors.find(floor => floor >= at.level) ?? at.level;
        return pixelOf({ ...at, level });
    };
    /* a listed way level with the ground by it goes into what stands there: a door in a ledge,
     * up to two squares deep */
    const wayAt = (at: Spot): Way['at'] => {
        const near = besideOf(at.x, at.y).flatMap(side => [side, ...besideOf(side.x, side.y)]);
        const isLevel = near.some(side => {
            const cell = cellAt({ ...side, level: at.level });
            return cell?.kind === 'ground' && cell.floors.includes(at.level);
        });
        return isLevel ? pixelOf(at) : onGround(at);
    };
    const spots = floorsOf(rom, room).map(({ event, at }) => ({ at, leads: leadsOf(rom, event) }));
    const isHere = ({ to }: Leads): boolean => to.kind === 'room' && to.number === room;
    const dependsHere = spots.some(({ leads }) => leads.some(isHere) && !leads.every(isHere));
    return [
        ...waysOf(rom, room).map(({ to, at, squares, goesDown }) => {
            const first = wayAt(at);
            const along = ((squares - 1) * 16) / 2;
            return { to, at: { x: first.x + along, y: first.y + (goesDown ? along : -along) / 2 } };
        }),
        ...spots.flatMap(({ at, leads }): Way[] => {
            const [first] = leads;
            /* where no way of the room depends, one that only leads back to it starts it again: a race's end */
            if (first && leads.some(isHere))
                return dependsHere ? [{ to: first.to, at: onGround(at), depends: true }] : [];
            /* a scene of the story takes the place of a way to the world's map once */
            const toWorldOnly = leads.filter(({ to }) => to.kind === 'world');
            return (toWorldOnly.length > 0 ? toWorldOnly : leads).map(({ to }) => ({
                to,
                at: onGround(at),
            }));
        }),
        /* a pipe or the like that he goes into, or who takes him away. One the story brings later
         * isn't there yet, one off the floor waits for a scene, and a scene ends here again */
        ...thingsOf(rom, room)
            .filter(({ kind, isThere, at }) => kind === 'thing' && isThere && cellAt(at))
            .flatMap(({ event, at }) => {
                const leads = leadsOf(rom, event);
                return leads.some(isHere) ? [] : leads.map(({ to }) => ({ to, at: pixelOf(at) }));
            }),
    ];
}

/* ways the lists have between two spots of black: nobody can stand at either end */
const LEADS_NOWHERE: ReadonlyArray<readonly [from: number, to: number]> = [
    [329, 332],
    [332, 329],
];
/* dreams of a night at an inn: he wakes where he lay down */
const DREAMS: readonly number[] = [502, 503, 504];
const isDead = (from: number, { to }: Way): boolean =>
    to.kind === 'room' &&
    (DREAMS.includes(to.number) || LEADS_NOWHERE.some(([a, b]) => a === from && b === to.number));

/** Whether a way is within the room's edges: one that shares its sheet has some of the same list. */
function isWithin(rom: Cartridge, room: number, { at }: Way): boolean {
    const { left, top, right, bottom } = roomOf(rom, room);
    const [x, y] = [at.x / SQUARE_PX, at.y / SQUARE_PX];
    return x >= left && x <= right + 1 && y >= top && y <= bottom + 1;
}

/** A way to a room that is in no place. */
const UNSORTED = 'A way out';
const DEPENDS = 'Where this leads depends on the ways taken before';

const NEAR_PX = 48;
const isNear = (a: Way['at'], b: Way['at']): boolean =>
    Math.abs(a.x - b.x) <= NEAR_PX && Math.abs(a.y - b.y) <= NEAR_PX;

function wayPins(
    rom: Cartridge,
    place: PlacePlan,
    { plan: floor, cells }: PlannedFloor,
): MapLandmark[] {
    const pins: Array<{ readonly label: string; readonly opens: string | null; readonly at: Way['at'] }> = [];
    const exits = floor.rooms.flatMap(room => exitsOf(rom, cells, room).filter(way => !isDead(room, way) && isWithin(rom, room, way)));
    for (const { to, at, depends } of exits) {
        const there = to.kind === 'room' && !depends ? floorWith(to.number) : undefined;
        if (there?.floor === floor) continue;
        const isSamePlace = there?.place === place;
        const room = there ? `To ${isSamePlace ? there.floor.name : there.place.name}` : UNSORTED;
        const ride = to.kind === 'room' ? RIDES.find(({ rooms }) => rooms.includes(to.number)) : undefined;
        const known = to.kind === 'world' ? 'To the map of the world' : (ride?.way ?? room);
        const label = depends ? DEPENDS : known;
        /* the same way in another state of the room, or a spot beside it */
        const isSame = (pin: { readonly label: string }): boolean =>
            pin.label === label || label === UNSORTED;
        if (pins.some(pin => isSame(pin) && isNear(pin.at, at))) continue;
        pins.push({ label, at, opens: there && !isSamePlace ? there.place.id : null });
    }
    const first = (opens: string | null, i: number): boolean =>
        opens !== null && pins.findIndex(pin => pin.opens === opens) === i;
    return pins.map(({ label, at, opens }, i) => ({
        id: `way-${floorId(floor)}-${i + 1}`,
        label,
        world: toWorld(at.x, at.y),
        kind: 'exit',
        category: PIN_CATEGORIES.ways,
        ...(opens === null ? {} : { area: opens }),
        ...(opens !== null && first(opens, i) ? { opensPlace: opens } : {}),
    }));
}

const spotKey = ({ x, y, level }: Spot): string => `${x}:${y}:${level}`;

/** What ticks a chest: its own bit goes out as it is opened, at the first of several coins. */
function opened(rom: Cartridge, room: number, i: number): Condition {
    const before = thingsOf(rom, room).slice(0, i).filter(({ kind }) => kind === 'chest').length;
    const number = firstChestOf(rom, room) + before;
    return { not: { bit: { set: CHESTS_SET, index: number >> 3, mask: 1 << (number & 7) } } };
}

/* chests of a room with several states that one opening empties in all of them, and whose bit tells it:
 * its own, or that of the last state, whose event empties no other */
export const TICKED_BY: ReadonlyMap<string, readonly [room: number, thing: number]> = new Map([
    ['chest-17-4', [17, 4]],
    ['chest-53-0', [53, 0]],
    ['chest-53-1', [53, 1]],
    ['chest-98-1', [98, 1]],
    ['chest-114-0', [498, 0]],
    ['chest-114-1', [498, 1]],
]);

/** What is hidden and no chest to the game has a mark of the story for its own. */
function hiddenPin(rom: Cartridge, { found, gives }: HiddenThing): Pick<MapLandmark, 'label' | 'category' | 'holds' | 'collectedBy'> {
    const holds = typeof gives === 'number' ? thingNameOf(rom, gives) : gives;
    return {
        label: 'Hidden chest',
        category: PIN_CATEGORIES.hidden,
        ...(holds === null ? {} : { holds }),
        collectedBy: { bit: { set: STORY_SET, ...found } },
    };
}

function thingPins(rom: Cartridge, { rooms }: FloorPlan): MapLandmark[] {
    const seen = new Set<string>();
    /* a hidden one may hang where another did in an earlier state: that is a chest of its own */
    const chestKey = ({ at, event }: Thing): string =>
        `${spotKey(at)}${isHiddenChest(rom, event) ? ':hidden' : ''}`;
    const chests = rooms
        .flatMap(room => thingsOf(rom, room))
        .filter(({ kind }) => kind === 'chest')
        .map(chestKey);
    /* one that is there again in a later state has a bit for each, and which one goes out isn't known */
    const isOnce = (chest: Thing): boolean =>
        chests.filter(key => key === chestKey(chest)).length === 1;
    return rooms.flatMap(room =>
        thingsOf(rom, room).flatMap((thing, i): MapLandmark[] => {
            const isLikeOne = thing.kind === 'thing' && thing.event === LIKE_A_CHEST.event;
            const isSave = thing.kind === 'thing' && thing.event === SAVES;
            const hidden = thing.kind === 'thing' ? hiddenThingOf(rom, thing.event) : null;
            /* a room in another state has the same things again, and one spot may hold two after each other */
            const own = thing.kind === 'chest' ? chestKey(thing) : spotKey(thing.at);
            const key = hidden ? `${thing.event}` : own;
            if ((thing.kind !== 'chest' && !isSave && !hidden && !isLikeOne) || seen.has(key)) return [];
            seen.add(key);
            const { x, y } = pixelOf(thing.at);
            const world = toWorld(x, y);
            if (isSave)
                return [
                    {
                        id: `save-${room}-${i}`,
                        label: 'Save block',
                        world,
                        kind: 'poi',
                        category: PIN_CATEGORIES.saves,
                    },
                ];
            if (hidden) return [{ id: `hidden-${room}-${i}`, world, kind: 'poi', ...hiddenPin(rom, hidden) }];
            if (isLikeOne)
                return [
                    {
                        id: `chest-${room}-${i}`,
                        label: 'Treasure chest',
                        world,
                        kind: 'poi',
                        category: PIN_CATEGORIES.chests,
                        holds: thingNameOf(rom, LIKE_A_CHEST.thing),
                        collectedBy: happened(LIKE_A_CHEST.mark),
                    },
                ];
            const holds = heldBy(rom, thing);
            const id = `chest-${room}-${i}`;
            const ticks = TICKED_BY.get(id) ?? (isOnce(thing) ? [room, i] : undefined);
            const isHidden = isHiddenChest(rom, thing.event);
            return [
                {
                    id,
                    label: isHidden ? 'Hidden chest' : 'Treasure chest',
                    world,
                    kind: 'poi',
                    ...(isHidden
                        ? { category: PIN_CATEGORIES.hidden }
                        : { category: PIN_CATEGORIES.chests }),
                    ...(holds === undefined ? {} : { holds }),
                    ...(ticks ? { collectedBy: opened(rom, ticks[0], ticks[1]) } : {}),
                },
            ];
        }),
    );
}

/** Who sells something, and where one can sleep. That each is in his room is `cartridge.test.ts`'s to say. */
function standPins(rom: Cartridge, { rooms }: FloorPlan): MapLandmark[] {
    return STANDS.filter(({ room }) => rooms.includes(room)).flatMap(
        ({ id, room, event, label, isInn, context, isOpen }): MapLandmark[] => {
            const spot = goalSpot(rom, { room, event });
            if (!spot) return [];
            const pin = {
                id,
                label,
                world: toWorld(spot.x, spot.y),
                kind: 'npc',
                context,
                ...(isOpen ? { hiddenWhen: { not: isOpen } } : {}),
            } as const;
            return [
                isInn
                    ? { ...pin, category: PIN_CATEGORIES.inns }
                    : { ...pin, category: PIN_CATEGORIES.shops },
            ];
        },
    );
}

interface Goal {
    readonly pin: string;
    readonly room: number;
    readonly event?: number | undefined;
}
const GOALS: readonly Goal[] = [
    ...STEPS.map(step => ({ pin: goalPin(step), room: step.room, event: step.event })),
    ...SIDES.map(side => ({ pin: sidePin(side), room: side.room, event: side.event })),
];

/** The floor nearest the middle of a room, for what is all over it; none where nobody walks. */
function middleOf(cells: readonly Cell[]): Way['at'] | undefined {
    const ground = cells.filter(({ kind }) => kind === 'ground');
    const mean = (of: (cell: Cell) => number): number =>
        ground.reduce((sum, cell) => sum + of(cell), 0) / ground.length;
    const [x, y] = [mean(cell => cell.x), mean(cell => cell.y)];
    const far = (cell: Cell): number => Math.hypot(cell.x - x, cell.y - y);
    const [nearest] = [...ground].sort((a, b) => far(a) - far(b));
    return nearest;
}

/** Where the one a goal's event belongs to stands, or the spot that sets it off. */
export function goalSpot(rom: Cartridge, { room, event }: Pick<Goal, 'room' | 'event'>): Way['at'] | undefined {
    if (event === undefined) return undefined;
    const spot =
        thingsOf(rom, room).find(t => t.event === event) ??
        floorsOf(rom, room).find(floor => floor.event === event);
    return spot && pixelOf(spot.at);
}

/** Where a step or a side quest is done, drawn for Next or Show on map alone, and where a big fight is. Rooms share a sheet,
 *  and who only comes in once a scene begins waits beside the picture, so what is off it doesn't count. */
export function storyPins(rom: Cartridge, place: PlacePlan, { plan, cells, part }: PicturedFloor): MapLandmark[] {
    const isOnPicture = ({ x, y }: Way['at']): boolean =>
        x >= part.left &&
        x < part.left + part.width &&
        y >= part.top &&
        y < part.top + part.height;
    const worldOf = (at: Pick<Goal, 'room' | 'event'>): MapLandmark['world'] => {
        const spot = goalSpot(rom, at);
        const { x, y } =
            spot && isOnPicture(spot)
                ? spot
                : (middleOf(cells.filter(isOnPicture)) ?? {
                      x: part.left + part.width / 2,
                      y: part.top + part.height / 2,
                  });
        return toWorld(x, y);
    };
    const goals = GOALS.filter(({ room }) => plan.rooms.includes(room)).map((goal): MapLandmark => ({
        id: goal.pin,
        label: 'Here',
        world: worldOf(goal),
        kind: 'objective',
        goal: { locationId: place.id, pinId: goal.pin },
        ...tipAt(goal),
    }));
    const bosses = bossesIn(plan.rooms).map(({ room, event, pin }) => ({ ...pin, world: worldOf({ room, event }) }));
    return [...goals, ...bosses];
}

export const pinsOf = (
    rom: Cartridge,
    place: PlacePlan,
    floor: PlannedFloor,
): MapLandmark[] => [
    ...wayPins(rom, place, floor),
    ...thingPins(rom, floor.plan),
    ...standPins(rom, floor.plan),
];
