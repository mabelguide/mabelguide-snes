import { FIRST_FIELD, MAPS } from './addresses.js';
import { AREA_NAMES } from './areas.js';
import { readField, sheetOf, type FieldMap } from './field.js';
import { roomId } from './places.js';
import type { Rom } from './rom.js';
import { isGround, roomAt, roomsOf, type Room, type Rooms, type Sheet } from './rooms.js';
import { placeName } from './text.js';
import { chestsOf, doorsOf, peopleOf, triggersOf, type Door } from './things.js';

/*
 * Every room of the cartridge that the game uses, what each is called and how they join. The game
 * names 73 places, `areas.ts` those it leaves out, and a room of a map that neither names takes the
 * name of the nearest place that has one.
 */

export interface RoomDoor extends Door {
    /** the room it leads to; null for a world, the way back and what isn't drawn */
    readonly into: Place | null;
}

export interface Place {
    readonly id: string;
    readonly map: number;
    readonly room: Room;
    readonly doors: RoomDoor[];
    /** the town, the cave, the castle it is part of; then what the room is, where the game says */
    names: readonly string[];
    /** the worlds one comes to it from, through any doors: where a way back out of it leads */
    readonly worlds: Set<number>;
}

export interface MapOnFile {
    readonly field: FieldMap;
    readonly rooms: Rooms;
    readonly places: readonly Place[];
}

/* names of shops, floors and houses: each is part of some town, which its doors lead to */
const PARTS_OF_A_PLACE: ReadonlySet<number> = new Set([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 27, 28, 30,
    33, 34, 64, 66, 67, 68, 70,
]);

/** The rooms one can stand in: people the game keeps out of sight stand on scraps of dark. */
function groundIn({ rooms, of, across }: Rooms, sheet: Sheet): ReadonlySet<Room> {
    const found = new Set<Room>();
    for (const [at, number] of of.entries()) {
        const room = rooms[number];
        if (!room || found.has(room)) continue;
        const tile = sheet.tile(at % across, Math.floor(at / across));
        if (isGround(sheet.kind(tile))) found.add(room);
    }
    return found;
}

export class Gazetteer {
    readonly maps = new Map<number, MapOnFile>();
    readonly places = new Map<string, Place>();

    constructor(private readonly rom: Rom) {
        const doors = new Map<number, Door[]>();
        /* the worlds' own doors too: they are where the names of towns are written */
        for (let map = 0; map < MAPS; map++) doors.set(map, doorsOf(rom, map));
        this.findRooms(doors);
        this.joinRooms(doors);
        this.nameRooms(doors);
    }

    /** The place a tile of a map is in. */
    placeAt(map: number, x: number, y: number): Place | null {
        const found = this.maps.get(map);
        const room = found && roomAt(found.rooms, x, y);
        return (room && this.places.get(roomId(map, room))) ?? null;
    }

    /* a room is used if anything of the game is in it: a door or the far side of one, a person, a
     * chest, a place that starts something */
    private findRooms(doors: ReadonlyMap<number, readonly Door[]>): void {
        const landings = new Map<number, Array<{ x: number; y: number }>>();
        for (const door of [...doors.values()].flat())
            if (door.to !== 'back')
                landings.set(door.to, [
                    ...(landings.get(door.to) ?? []),
                    { x: door.toX, y: door.toY },
                ]);
        const known = new Map<string, Rooms>();
        for (let map = FIRST_FIELD; map < MAPS; map++) {
            const field = readField(this.rom, map);
            if (field.layers[0].tiles.length === 0) continue;
            /* many maps share a sheet, whose rooms are then the same */
            const sheet = [field.sheet, field.tileKinds, field.across, field.down].join();
            const rooms = known.get(sheet) ?? roomsOf(sheetOf(this.rom, field));
            known.set(sheet, rooms);
            const hasGround = groundIn(rooms, sheetOf(this.rom, field));
            const used = new Set<Room>();
            for (const { x, y } of [
                ...(doors.get(map) ?? []),
                ...(landings.get(map) ?? []),
                ...chestsOf(this.rom, map),
                ...peopleOf(this.rom, map),
                ...triggersOf(this.rom, map),
            ]) {
                const room = roomAt(rooms, x, y);
                if (room && hasGround.has(room)) used.add(room);
            }
            const places = [...used].map((room): Place => {
                return {
                    id: roomId(map, room),
                    map,
                    room,
                    doors: [],
                    names: [],
                    worlds: new Set(),
                };
            });
            for (const place of places) this.places.set(place.id, place);
            this.maps.set(map, { field, rooms, places });
        }
    }

    private joinRooms(doors: ReadonlyMap<number, readonly Door[]>): void {
        for (const map of this.maps.keys())
            for (const door of doors.get(map) ?? [])
                this.placeAt(map, door.x, door.y)?.doors.push({
                    ...door,
                    into: door.to === 'back' ? null : this.placeAt(door.to, door.toX, door.toY),
                });
    }

    private nameRooms(doors: ReadonlyMap<number, readonly Door[]>): void {
        const nearest: Place[] = [];
        for (const place of this.places.values()) {
            const area = AREA_NAMES.get(place.map);
            const name = this.maps.get(place.map)?.field.name ?? 0;
            if (area === undefined && (name === 0 || PARTS_OF_A_PLACE.has(name))) continue;
            place.names = (area ?? placeName(this.rom, name)).split(', ');
            nearest.push(place);
        }
        const beside = new Map<Place, Place[]>();
        const join = (a: Place, b: Place): void => {
            beside.set(a, [...(beside.get(a) ?? []), b]);
        };
        for (const place of this.places.values())
            for (const { into } of place.doors)
                if (into) {
                    join(place, into);
                    join(into, place);
                }
        for (const place of nearest)
            for (const next of beside.get(place) ?? [])
                if (next.names.length === 0) {
                    next.names = place.names.slice(0, 1);
                    nearest.push(next);
                }
        for (const place of this.places.values()) {
            const name = this.maps.get(place.map)?.field.name ?? 0;
            if (!PARTS_OF_A_PLACE.has(name) || AREA_NAMES.has(place.map)) continue;
            const part = placeName(this.rom, name);
            /* a stable on its own is no part of anything */
            place.names = [...place.names.filter(n => n !== part), part];
        }
        this.findSky(doors, beside);
    }

    /* the way back leads to where he came in from last by a door that is remembered */
    private findSky(
        doors: ReadonlyMap<number, readonly Door[]>,
        beside: ReadonlyMap<Place, readonly Place[]>,
    ): void {
        for (let world = 0; world < FIRST_FIELD; world++) {
            const reached: Place[] = [];
            const reach = (place: Place | null): void => {
                if (!place || place.worlds.has(world)) return;
                place.worlds.add(world);
                reached.push(place);
            };
            for (const door of doors.get(world) ?? [])
                if (door.to !== 'back') reach(this.placeAt(door.to, door.toX, door.toY));
            for (const place of reached) for (const next of beside.get(place) ?? []) reach(next);
        }
    }
}
