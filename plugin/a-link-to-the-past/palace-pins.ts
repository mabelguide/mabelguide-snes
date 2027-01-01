import type { Condition, MapLandmark } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { BOSSES, isBeaten, metBoss, type Boss } from './bosses.js';
import { chestItem } from './chest-items.js';
import { toWorld } from './overworld-size.js';
import { cornerOf, floorName, type FloorRoom } from './palace-floors.js';
import {
    beingsOf,
    chestsOf,
    doorsOf,
    keysOf,
    stairsOf,
    type Door,
    type Key,
    type Spot,
} from './palace-things.js';
import { ROOM_PX, type Palace } from './palaces.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import {
    chestOpened,
    doorOpened,
    keyTaken,
    quarterSeen,
} from './room-flags.js';

/* The pins of a dungeon's room: what there is to find, to open and to fight in it. */

/** A pin, and where it is by the game's own count of its pixels. */
export interface PlacedPin extends Spot {
    readonly room: number;
    readonly pin: Omit<MapLandmark, 'world'>;
}

export const placedAt = ({ x, y, pin }: PlacedPin, by: Spot = { x: 0, y: 0 }): MapLandmark => ({
    ...pin,
    world: toWorld(x + by.x, y + by.y),
});

/** A quarter of a room, as the drawing names it. */
export const cellOf = (room: number, quarter: number): string => `r${room}-${quarter}`;
const quarterAt = ({ x, y }: Spot): number => (y < ROOM_PX / 2 ? 0 : 2) + (x < ROOM_PX / 2 ? 0 : 1);

const DOOR_WORDS: Record<Door['kind'], { label: string; context: string }> = {
    'small-key': { label: 'Locked door', context: 'Takes a small key, which is then used up.' },
    'big-key': { label: 'Big key door', context: 'Opens with this dungeon’s big key.' },
    bomb: { label: 'Weak wall', context: 'A bomb set beside it opens the way.' },
    dash: {
        label: 'Weak wall',
        context: 'A bomb opens it, or a run at it in the Pegasus boots.',
    },
};
const KEY_WORDS: Record<Key['from'], string> = {
    enemy: 'An enemy here carries it.',
    pot: 'It is under a pot.',
    floor: 'It lies in the room, once the room gives it up.',
    torch: 'It is up on the torch: run into the torch to knock it down.',
};

type Named = Pick<MapLandmark, 'label' | 'category' | 'context' | 'holds'>;

/** Everything of a room but its staircases, whose far ends are in other rooms. */
export function roomPins(
    machine: Machine,
    palace: Palace,
    { room, quarters }: FloorRoom,
): PlacedPin[] {
    const { left, top } = cornerOf(room);
    const placed = (spot: Spot, id: string, named: Named, done: Condition): PlacedPin => ({
        room,
        x: left + spot.x,
        y: top + spot.y,
        pin: {
            id: `${id}-${room}`,
            kind: 'poi',
            ...named,
            cell: cellOf(room, quarterAt(spot)),
            revealWhen: quarterSeen(room, quarterAt(spot)),
            collectedBy: done,
        },
    });
    /* a list says of some rooms more chests than they have: those are nowhere in the room */
    const chests = chestsOf(machine, room).filter(c => quarters[quarterAt(c)] && c.isThere);
    const fights = BOSSES.filter(b => b.palace === palace.number).flatMap(boss => {
        const fighters = beingsOf(machine, room, new Set([boss.kind]));
        return fighters.length > 0 ? [bossPin(boss, room, fighters)] : [];
    });
    return [
        ...chests.map(chest => {
            const item = chestItem(chest.holds);
            const named = {
                label: chest.isBig ? 'Big chest' : 'Chest',
                category: PIN_CATEGORIES.chests,
                ...(chest.isBig ? { context: 'Opens with this dungeon’s big key.' } : {}),
                ...(item ? { holds: `Holds ${item}.` } : {}),
            };
            return placed(chest, `chest${chest.number}`, named, chestOpened(room, chest.number));
        }),
        ...keysOf(machine, room).map((key, n) =>
            placed(
                key,
                `key${n}`,
                {
                    label: key.isBig ? 'Big key' : 'Small key',
                    category: PIN_CATEGORIES.keys,
                    context: KEY_WORDS[key.from],
                },
                keyTaken(room, n),
            ),
        ),
        ...doorsOf(machine).map(door =>
            placed(
                door,
                `door${door.number}`,
                { ...DOOR_WORDS[door.kind], category: PIN_CATEGORIES.doors },
                doorOpened(room, door.number),
            ),
        ),
        ...fights,
    ];
}

function bossPin(boss: Boss, room: number, fighters: readonly Spot[]): PlacedPin {
    const { left, top } = cornerOf(room);
    const middle = (of: (spot: Spot) => number) =>
        fighters.reduce((sum, spot) => sum + of(spot), 0) / fighters.length;
    const spot = { x: middle(s => s.x), y: middle(s => s.y) };
    const beaten = isBeaten(boss, room);
    const met = metBoss(boss, room);
    return {
        room,
        x: left + spot.x,
        y: top + spot.y,
        pin: {
            id: `boss-${room}`,
            label: boss.name,
            kind: 'enemy',
            category: PIN_CATEGORIES.bosses,
            cell: cellOf(room, quarterAt(spot)),
            /* a mark with no name would still say which room is his */
            hiddenWhen: { not: met },
            revealWhen: met,
            ...(beaten ? { collectedBy: beaten } : {}),
        },
    };
}

/* the two sides of one door: each room has its own, this far apart at most */
const DOOR_DEPTH_PX = 80;

const either = (a?: Condition, b?: Condition): Condition | undefined =>
    a && b ? { any: [a, b] } : (a ?? b);

/* A door locked with the big key has a small key's lock drawn on the side nobody can try it from. */
const WALL = DOOR_WORDS.bomb.label;
const isSameDoor = (a: PlacedPin, b: PlacedPin): boolean =>
    a.room !== b.room &&
    (a.pin.label === WALL) === (b.pin.label === WALL) &&
    Math.hypot(a.x - b.x, a.y - b.y) < DOOR_DEPTH_PX;

function oneDoor(a: PlacedPin, b: PlacedPin): PlacedPin {
    const front = b.pin.label === DOOR_WORDS['big-key'].label ? b : a;
    const collectedBy = either(a.pin.collectedBy, b.pin.collectedBy);
    const revealWhen = either(a.pin.revealWhen, b.pin.revealWhen);
    return {
        ...front,
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        pin: {
            ...front.pin,
            ...(collectedBy ? { collectedBy } : {}),
            ...(revealWhen ? { revealWhen } : {}),
        },
    };
}

/** One pin for a door that both its rooms list, open once either says so. */
export function joinDoors(pins: readonly PlacedPin[]): PlacedPin[] {
    const isDoor = ({ pin }: PlacedPin) => pin.category === PIN_CATEGORIES.doors;
    const joined: PlacedPin[] = [];
    for (const side of pins) {
        const at = isDoor(side) ? joined.findIndex(p => isDoor(p) && isSameDoor(p, side)) : -1;
        const other = joined[at];
        if (other) joined[at] = oneDoor(other, side);
        else joined.push(side);
    }
    return joined;
}

const stairsId = (room: number, n: number): string => `stairs${n}-${room}`;

/** A room's staircases, by the floor each leads to. `floorOf` is undefined for a room off the map. */
export function stairPins(
    machine: Machine,
    room: number,
    floorOf: (room: number) => number | undefined,
): PlacedPin[] {
    const { left, top } = cornerOf(room);
    return stairsOf(machine).flatMap((stairs, n): PlacedPin[] => {
        const floor = floorOf(stairs.to);
        if (floor === undefined) return [];
        return [
            {
                room,
                x: left + stairs.x,
                y: top + stairs.y,
                pin: {
                    id: stairsId(room, n),
                    label: `Stairs ${stairs.goesUp ? 'up' : 'down'} to ${floorName(floor)}`,
                    kind: 'exit',
                    category: PIN_CATEGORIES.stairs,
                    cell: cellOf(room, quarterAt(stairs)),
                },
            },
        ];
    });
}
