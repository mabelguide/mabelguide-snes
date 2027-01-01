import { Drawings } from './drawings.js';
import { Behaviours } from './ground.js';
import { need } from '../console/need.js';
import { ALIKE, AREAS, LIES, PARTS, SEEDS } from './names.js';
import { doorsOf, peopleOf, switchesOf, type Door, type Person } from './people.js';
import { placeId } from './places.js';
import { roomsOf, type Room } from './rooms.js';
import { shopsOf } from './scripts.js';
import { BLOCK_PX } from './sheet.js';
import { World } from './world.js';

/* Every room of the cartridge with what is in it and what it is called. */

/** A room as a floor of the place it is in. */
export interface Floor {
    /** its own, and the app's place it is a floor of */
    readonly id: string;
    readonly place: string;
    readonly room: Room;
    /** the town or cave, and what the room is there: none for the place itself */
    readonly area: string;
    readonly part: string | null;
    /** where it is, then what, then where in that: a number of ours only where nothing tells it from another */
    readonly name: string;
    readonly doors: readonly Door[];
    readonly people: readonly Person[];
}

/* light as the game has it once a story's night is over, and everything else as it first is */
const LIGHTS_ON: ReadonlySet<number> = new Set([287, 288, 422, 517]);
/* a room as small as this that nothing leads to and nobody is in is a scrap of the sheet */
const SCRAP = { across: 4, down: 3 } as const;

const keysOf = ({ paint, number }: Room): [string, string] => [`${paint}/${number}`, `${paint}`];

function named(names: ReadonlyMap<string, string>, room: Room): string | undefined {
    const [own, all] = keysOf(room);
    return names.get(own) ?? names.get(all);
}

/** The town each room is part of: its own, or the nearest by way of doors. */
function areasOf(rooms: readonly Room[], ways: ReadonlyMap<Room, readonly Room[]>) {
    const areas = new Map<Room, string>();
    for (const room of rooms) {
        const area = named(AREAS, room) ?? named(SEEDS, room);
        if (area !== undefined) areas.set(room, area);
    }
    /* a map keeps its order and is read as it grows: nearer rooms come first */
    for (const [room, area] of areas)
        for (const next of ways.get(room) ?? []) if (!areas.has(next)) areas.set(next, area);
    return areas;
}

/** The rooms as one comes to them from the first town: a house's hall before its other rooms. */
function inOrder(rooms: readonly Room[], ways: ReadonlyMap<Room, readonly Room[]>): Room[] {
    const areas = [...new Set(AREAS.values())];
    const rank = (room: Room): number => areas.indexOf(named(AREAS, room) ?? '');
    const starts = rooms.filter(room => rank(room) >= 0).sort((a, b) => rank(a) - rank(b));
    const seen = new Set<Room>();
    for (const start of [...starts, ...rooms]) {
        if (seen.has(start)) continue;
        const queue = [start];
        for (const room of queue) {
            if (seen.has(room)) continue;
            seen.add(room);
            for (const next of ways.get(room) ?? []) queue.push(next);
        }
    }
    return [...seen];
}

export class Gazetteer {
    readonly world: World;
    readonly drawings: Drawings;
    readonly ground: Behaviours;
    readonly floors: readonly Floor[];
    /** which shop a keeper has, by where their script begins */
    readonly shops: ReadonlyMap<number, number>;
    /** what is stepped on to open a way */
    readonly switches: ReadonlyArray<{ readonly x: number; readonly y: number }>;
    private readonly byRoom: ReadonlyMap<Room | null, Floor>;
    private readonly roomAt: (x: number, y: number) => Room | null;

    constructor(bytes: Uint8Array) {
        this.world = new World(bytes);
        const { rom } = this.world;
        this.drawings = new Drawings(rom, mark => LIGHTS_ON.has(mark));
        this.ground = new Behaviours(rom, this.world, this.drawings);
        const rooms = roomsOf(
            this.world,
            [new Drawings(rom, () => false), new Drawings(rom, () => true)],
            (x, y) => this.ground.canWalk(x, y),
        );
        this.roomAt = (x, y) => rooms.at(Math.floor(x / BLOCK_PX), Math.floor(y / BLOCK_PX));
        const people = peopleOf(rom);
        this.shops = shopsOf(
            rom,
            people.map(p => p.script),
        );
        this.switches = switchesOf(rom);
        this.floors = this.floorsOf(rooms.all, doorsOf(rom), people);
        this.byRoom = new Map(this.floors.map(floor => [floor.room, floor]));
    }

    /** The floor a spot of the sheet is on, in pixels. */
    at(x: number, y: number): Floor | undefined {
        return this.byRoom.get(this.roomAt(x, y));
    }

    private floorsOf(
        rooms: readonly Room[],
        doors: readonly Door[],
        people: readonly Person[],
    ): Floor[] {
        const ways = new Map<Room, Room[]>(rooms.map(room => [room, []]));
        const doorsIn = new Map<Room, Door[]>(rooms.map(room => [room, []]));
        const peopleIn = new Map<Room, Person[]>(rooms.map(room => [room, []]));
        for (const person of people) {
            const room = this.roomAt(person.x, person.y);
            if (room) peopleIn.get(room)?.push(person);
        }
        for (const door of doors) {
            const [from, to] = [this.roomAt(door.x, door.y), this.roomAt(door.toX, door.toY)];
            if (from) doorsIn.get(from)?.push(door);
            if (!from || !to || from === to) continue;
            ways.get(from)?.push(to);
            ways.get(to)?.push(from);
        }
        const areas = areasOf(rooms, ways);
        const isScrap = (room: Room): boolean =>
            room.across <= SCRAP.across &&
            room.down <= SCRAP.down &&
            ways.get(room)?.length === 0 &&
            peopleIn.get(room)?.length === 0;
        const taken = new Map<string, number>();
        return inOrder(rooms, ways)
            .filter(room => !isScrap(room))
            .map(room => {
                const [key] = keysOf(room);
                const area = need(areas.get(room), `no town for room ${key}: names.ts`);
                const isArea = named(AREAS, room) !== undefined;
                const part = isArea ? null : need(named(PARTS, room), `no name for room ${key}`);
                const lies = named(LIES, room);
                const name = [area, part, lies].filter(word => word != null).join(', ');
                const count = (taken.get(name) ?? 0) + 1;
                taken.set(name, count);
                const isAlone = count === 1 || (part !== null && ALIKE.has(part));
                return {
                    id: `room-${room.paint}-${room.number}`,
                    place: placeId(room.paint),
                    room,
                    area,
                    part,
                    name: isAlone ? name : `${name} ${count}`,
                    doors: doorsIn.get(room) ?? [],
                    people: peopleIn.get(room) ?? [],
                };
            });
    }
}
