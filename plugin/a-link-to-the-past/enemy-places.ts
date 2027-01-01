import type { Machine } from '../console/machine.js';
import { ROM } from './addresses.js';
import { ENEMIES, findEnemy, isOneIn, type Enemy, type Where } from './enemy-list.js';
import { areasOf, thingsIn, type Area } from './overworld.js';
import { DARK } from './overworld-size.js';
import { cornerOf, floorsOf } from './palace-floors.js';
import { beingsOf, spawnersOf } from './palace-things.js';
import { PALACES, ROOM_PX, type Palace } from './palaces.js';

/* Where each enemy lives, from the cartridge's own lists for each area and each room. */

const ROOMS = 0x128;
const ENTRANCES = 0x85;
/* what drops from above has no place of its own in a list, but what drops it has */
const DROPS: ReadonlyMap<number, number> = new Map([
    [0x05, 0x85],
    [0x09, 0x90],
]);

export interface Room {
    readonly id: number;
    /** a way into the dungeon, or the cave, it is in: a room is loaded as come into by one */
    readonly entrance: number;
    readonly palace?: Palace;
}

export interface Home {
    readonly enemy: Enemy;
    readonly kind: number;
    readonly at: { readonly area: Area } | { readonly room: Room; readonly quarter: number };
    /** in the world's pixels, or the dungeon's */
    readonly x: number;
    readonly y: number;
}

const read16 = (machine: Machine, address: number): number =>
    machine.read(address) | (machine.read(address + 1) << 8);

/** Every room that one of the ways in leads to, or that a dungeon's own map shows. */
export function roomsOf(machine: Machine): Room[] {
    const leadsTo = new Map<number, number>();
    const firstOf = new Map<number, number>();
    for (let entrance = 0; entrance < ENTRANCES; entrance++) {
        const room = read16(machine, ROM.entranceRooms + entrance * 2);
        const palace = machine.read(ROM.entrancePalaces + entrance);
        if (!leadsTo.has(room)) leadsTo.set(room, entrance);
        if (!firstOf.has(palace)) firstOf.set(palace, entrance);
    }
    const palaceOf = new Map<number, Palace>();
    for (const palace of PALACES)
        for (const floor of floorsOf(machine, palace.number))
            for (const { room } of floor.sheets.flatMap(sheet => sheet.rooms))
                palaceOf.set(room, palace);
    return Array.from({ length: ROOMS }, (_, id) => id).flatMap((id): Room[] => {
        const palace = palaceOf.get(id);
        const entrance = leadsTo.get(id) ?? (palace && firstOf.get(palace.number));
        return entrance === undefined ? [] : [{ id, entrance, ...(palace ? { palace } : {}) }];
    });
}

/* one that another makes, and no list has, lives where that other does */
const madeBy = (kind: number, where: Where) =>
    ENEMIES.filter(e => e.look?.like === kind && isOneIn(e, where));
const KINDS: ReadonlySet<number> = new Set(
    ENEMIES.flatMap(e => [...e.kinds, ...(e.look?.like === undefined ? [] : [e.look.like])]),
);

/** Who lives where one of a kind is placed. */
function dwellers(kind: number, where: Where): Array<Pick<Home, 'enemy' | 'kind'>> {
    const enemy = findEnemy(kind, where);
    return [
        ...(enemy ? [{ enemy, kind }] : []),
        ...madeBy(kind, where).map(made => ({ enemy: made, kind: made.kinds[0] })),
    ];
}

function homesInRoom(machine: Machine, room: Room): Home[] {
    const { left, top } = cornerOf(room.id);
    const dropped = spawnersOf(machine, room.id).flatMap(({ kind, x, y }) => {
        const drops = DROPS.get(kind);
        return drops === undefined ? [] : [{ kind: drops, x, y }];
    });
    return [...beingsOf(machine, room.id, KINDS), ...dropped].flatMap(({ kind, x, y }) => {
        const quarter = (y < ROOM_PX / 2 ? 0 : 2) + (x < ROOM_PX / 2 ? 0 : 1);
        const spot = { at: { room, quarter }, x: left + x, y: top + y };
        return dwellers(kind, { room: room.id, isDark: false }).map(who => ({ ...who, ...spot }));
    });
}

/** Where each lives, in both worlds and under every roof. */
export function homesOf(rom: Uint8Array, machine: Machine): Home[] {
    const inOpen = ([0, DARK] as const)
        .flatMap(world => areasOf(rom, world))
        .flatMap(area =>
            thingsIn(machine, area).flatMap(({ kind, x, y }) =>
                dwellers(kind, { isDark: (area.index & DARK) !== 0 }).map(who => ({ ...who, at: { area }, x, y })),
            ),
        );
    return [...inOpen, ...roomsOf(machine).flatMap(room => homesInRoom(machine, room))];
}
