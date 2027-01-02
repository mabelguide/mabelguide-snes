import type { Condition, MapLandmark } from '@mabelguide/sdk';
import { BOSSES, DOOR_ID_BYTES, DOOR_WAYS, ITEM_ID_BYTES, PLACED } from './addresses.js';
import { BLOCK_PX, doorsAt, SCREEN_BLOCKS, SCREEN_PX } from './blocks.js';
import { beenIn, bossBeaten, doorOpened, itemTaken, mapGiven } from './flags.js';
import { saidInRoom } from './foes.js';
import { IN_THE_GROUND, isAmmo, isTank } from './items.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { PLACES, toWorld } from './places.js';
import type { Rom } from './rom.js';
import { beingsIn, placedIn, type Level, type Placed, type Room } from './rooms.js';

/* The pins of a room: what there is to find, to open and to fight in it, where the room has it. */

/** A room, as its drawing names it. */
export const cellOf = (room: { readonly id: number }): string => `r${room.id.toString(16)}`;
/**
 * The room's pins, as a cell of their own that nothing is drawn in: the room's condition is a long
 * one, and is said once for them all.
 */
export const pinsCellOf = (room: { readonly id: number }): string => `p${room.id.toString(16)}`;
/** The one pin of a hidden item, which nothing tells of until she has it. */
const hiddenCellOf = (bit: number): string => `h${bit}`;

type Named = Pick<
    MapLandmark,
    | 'label'
    | 'category'
    | 'context'
    | 'contextRevealWhen'
    | 'holds'
    | 'collectedBy'
    | 'hiddenWhen'
    | 'opensPlace'
    | 'area'
    | 'tint'
> & { readonly kind?: 'exit' };

interface Found {
    readonly key: string;
    /** in pixels from the room's corner */
    readonly x: number;
    readonly y: number;
    readonly named: Named;
    /** nothing says it is there until this */
    readonly secretUntil?: { readonly cell: string; readonly when: Condition };
}

/** What an orb's card says of it. */
export const holdsLine = (item: string): string => `Holds: ${item}.`;

/* an item is in the open, in an orb, or in a block that looks like any other */
const HOLDERS = ['open', 'orb', 'hidden'] as const;

function itemIn({ id, x, y, value }: Placed): Found[] {
    const nth = (id - PLACED.firstItem) / ITEM_ID_BYTES;
    const kinds = IN_THE_GROUND.length;
    const holder = HOLDERS[Math.floor(nth / kinds)];
    const kind = nth % kinds;
    const item = IN_THE_GROUND[kind];
    if (nth < 0 || !Number.isInteger(nth) || !holder || item === undefined) return [];
    const collectedBy = itemTaken(value);
    const ofItsKind: Named = isTank(kind)
        ? { label: item, category: PIN_CATEGORIES.tanks, collectedBy }
        : isAmmo(kind)
          ? { label: item, category: PIN_CATEGORIES.ammo, collectedBy }
          : { label: item, category: PIN_CATEGORIES.items, collectedBy };
    /* an orb's own category would tell what is in it */
    const named: Named =
        holder === 'open'
            ? ofItsKind
            : holder === 'orb'
              ? {
                    label: 'Chozo orb',
                    context:
                        'Shoot the orb and it opens. There is no telling what is inside before that.',
                    holds: holdsLine(item),
                    category: PIN_CATEGORIES.items,
                    collectedBy,
                }
              : { ...ofItsKind, context: 'Inside a block that looks like the ones beside it.' };
    return [
        {
            key: `item${value}`,
            x: (x + 0.5) * BLOCK_PX,
            y: (y + 0.5) * BLOCK_PX,
            named,
            ...(holder === 'hidden'
                ? { secretUntil: { cell: hiddenCellOf(value), when: collectedBy } }
                : {}),
        },
    ];
}

const DOORS = [
    {
        first: PLACED.greyDoor,
        label: 'Grey door',
        tint: 'grey',
        context: 'No shot opens it: the room has to be done with first.',
    },
    {
        first: PLACED.yellowDoor,
        label: 'Yellow door',
        tint: 'yellow',
        context: 'A power bomb opens it.',
    },
    {
        first: PLACED.greenDoor,
        label: 'Green door',
        tint: 'green',
        context: 'A super missile opens it.',
    },
    {
        first: PLACED.redDoor,
        label: 'Red door',
        tint: 'red',
        context: 'A super missile opens it. So do missiles: five of them.',
    },
] as const;
const DOOR_BLOCKS = 4;
/* a door with no bit of its own is shut again each time */
const NO_BIT = 0x8000;
const DOOR_BIT = 0x3ff;

/* the ways a door faces, by its id: left, right, up, down */
function doorKind(id: number) {
    if (id === PLACED.torizoDoor) return { ...DOORS[0], isLying: false };
    for (const door of DOORS) {
        const way = (id - door.first) / DOOR_ID_BYTES;
        if (Number.isInteger(way) && way >= 0 && way < DOOR_WAYS)
            return { ...door, isLying: way >= 2 };
    }
    if (id === PLACED.eyeDoorLeft || id === PLACED.eyeDoorRight)
        return {
            label: 'Door with an eye',
            tint: 'purple' as const,
            context: 'Hit the eye while it is open: three missiles, or one super missile.',
            isLying: false,
        };
    return undefined;
}

export function doorIn({ id, x, y, value }: Placed): Found[] {
    const door = doorKind(id);
    if (!door) return [];
    const { label, context, tint, isLying } = door;
    const long = (DOOR_BLOCKS / 2) * BLOCK_PX;
    /* opened for good it is a door like any other, in the game and here */
    const hiddenWhen = (value & NO_BIT) !== 0 ? undefined : doorOpened(value & DOOR_BIT);
    return [
        {
            key: `door${x}-${y}`,
            x: x * BLOCK_PX + (isLying ? long : BLOCK_PX / 2),
            y: y * BLOCK_PX + (isLying ? BLOCK_PX / 2 : long),
            named: {
                label,
                context,
                tint,
                category: PIN_CATEGORIES.doors,
                ...(hiddenWhen ? { hiddenWhen } : {}),
            },
        },
    ];
}

function stationIn({ id, x, y }: Placed, area: number): Found[] {
    const at = (named: Named): Found[] => [
        {
            key: `station${x}-${y}`,
            x: (x + 0.5) * BLOCK_PX,
            y: (y + 0.5) * BLOCK_PX,
            named,
        },
    ];
    switch (id) {
        case PLACED.saveStation:
            return at({
                label: 'Save station',
                context: 'Stand on it to save.',
                category: PIN_CATEGORIES.stations,
            });
        case PLACED.energyStation:
            return at({
                label: 'Energy refill',
                context: 'Fills your energy, as often as you like.',
                category: PIN_CATEGORIES.refills,
            });
        case PLACED.missileStation:
            return at({
                label: 'Missile refill',
                context: 'Fills your missiles, as often as you like.',
                category: PIN_CATEGORIES.refills,
            });
        case PLACED.mapStation:
            return at({
                label: 'Map station',
                context: 'Gives you the map of this area.',
                category: PIN_CATEGORIES.stations,
                collectedBy: mapGiven(area),
            });
        default:
            return [];
    }
}

/* a boss who comes in from outside the room is marked in its middle */
function bossesIn(rom: Rom, room: Room, seen: Condition): Found[] {
    const said = saidInRoom(room.id);
    const beings = room.states.flatMap(state => beingsIn(rom, state));
    const [width, height] = [room.width * SCREEN_PX, room.height * SCREEN_PX];
    return BOSSES.flatMap(({ being, name, mask }) => {
        const found = beings.find(b => b.id === being);
        if (!found) return [];
        const isInside = found.x < width && found.y < height;
        return [
            {
                key: `boss${mask}`,
                x: isInside ? found.x : width / 2,
                y: isInside ? found.y : height / 2,
                named: {
                    label: name,
                    category: PIN_CATEGORIES.bosses,
                    ...(said === undefined ? {} : { context: said, contextRevealWhen: seen }),
                    collectedBy: bossBeaten(room.area, mask),
                },
            },
        ];
    });
}

function waysIn(room: Room, level: Level, rooms: ReadonlyMap<number, Room>): Found[] {
    return doorsAt(level, room.width * SCREEN_BLOCKS).flatMap(({ number, x, y }) => {
        const door = room.doors[number];
        const to = door && rooms.get(door.to);
        const place = to && PLACES[to.area];
        if (!place || to.area === room.area) return [];
        return [
            {
                key: `way${number}`,
                x,
                y,
                named: {
                    label: door.isLift ? 'Lift' : 'Way out',
                    kind: 'exit',
                    category: PIN_CATEGORIES.ways,
                    area: place.id,
                    opensPlace: place.id,
                },
            },
        ];
    });
}

interface RoomPins {
    readonly rom: Rom;
    readonly room: Room;
    readonly level: Level;
    readonly rooms: ReadonlyMap<number, Room>;
    /** the room is drawn */
    readonly seen: Condition;
}

/** A room's pins, and the cells of those that wait for more than the room to be seen. */
export function pinsOf({ rom, room, level, rooms, seen }: RoomPins): {
    pins: MapLandmark[];
    secrets: Record<string, Condition>;
} {
    /* some rooms have an item in one state and not in another: one pin for each there is */
    const items = room.inPlay.flatMap(state => placedIn(rom, state)).flatMap(itemIn);
    const placed = placedIn(rom, room.state);
    const found = [
        ...items,
        ...placed.flatMap(doorIn),
        ...placed.flatMap(thing => stationIn(thing, room.area)),
        ...bossesIn(rom, room, seen),
        ...waysIn(room, level, rooms),
    ];
    /* the app shows a found pin even in a room it hides, so nothing is found before its room is drawn */
    const andSeen = (when: Condition): Condition => ({ all: [seen, when] });
    const once = new Map(found.map(f => [f.key, f]));
    const secrets: Record<string, Condition> = {};
    const pins = [...once.values()].map(({ key, x, y, named, secretUntil }): MapLandmark => {
        if (secretUntil) secrets[secretUntil.cell] = andSeen(secretUntil.when);
        return {
            id: `${key}-${cellOf(room)}`,
            world: toWorld(room.x * SCREEN_PX + x, room.y * SCREEN_PX + y),
            ...named,
            ...(named.collectedBy ? { collectedBy: andSeen(named.collectedBy) } : {}),
            kind: named.kind ?? 'poi',
            cell: secretUntil?.cell ?? pinsCellOf(room),
            /* it is in a cell shut until then, so there is no more to wait for */
            revealWhen: { flag: beenIn(room.area) },
        };
    });
    return { pins, secrets };
}
