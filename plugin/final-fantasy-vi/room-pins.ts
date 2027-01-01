import { extent, guard, guardNotNull, type MapLandmark } from '@mabelguide/sdk';
import { FIRST_FIELD } from './addresses.js';
import { isOpened } from './flags.js';
import { TILE_PX, tileAt } from './field.js';
import type { MapOnFile, Place, RoomDoor } from './gazetteer.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { toWorld, WORLD_IDS } from './places.js';
import type { Rom } from './rom.js';
import { itemName } from './text.js';
import { roomAt } from './rooms.js';
import { STEP_WAYS, storyPinsIn } from './story-pins.js';
import { allMarked, chestsOf, shopsOf, talkersOf, triggersOf } from './things.js';

/* What a room's map marks: the ways out of it, its chests, its shops and where one can save. */

/** A place's name as a page says it: where, then what it is there. */
export function fullName({ id, names }: Pick<Place, 'id' | 'names'>): string {
    guard(names.length > 0, () => `${id} has no name: areas.ts names what the game doesn't`);
    return names.join(', ');
}

const CLOSED_CHEST = 0x13;

const middleOf = (x: number, y: number, across = 1, down = 1): [number, number, number] =>
    toWorld((x + across / 2) * TILE_PX, (y + down / 2) * TILE_PX);

interface WayOut extends Pick<MapLandmark, 'label' | 'area' | 'opensPlace' | 'backTo'> {
    /** what the ways out that are one are alike in */
    readonly key: string;
}

/** Where a door leads, in words, and what of it waits until he has been there. */
function wayOutOf(here: Place, { to, into }: RoomDoor): WayOut {
    if (into === here) return { key: 'here', label: 'To another part of this place' };
    if (into) {
        const [town, ...part] = into.names;
        const isSameTown = town !== undefined && town === here.names[0];
        const label =
            fullName(into) === fullName(here)
                ? `To another part of ${fullName(into)}`
                : `To ${isSameTown && part.length > 0 ? part.join(', ') : fullName(into)}`;
        return { key: into.id, label, area: into.id, opensPlace: into.id };
    }
    /* only the running game knows which of two he came in from */
    const [world, other] = to === 'back' ? here.worlds : [to];
    if (world === undefined)
        return { key: 'back', label: 'Back the way you came', backTo: 'came-from' };
    if (world >= FIRST_FIELD) return { key: `map${world}`, label: 'A way out' };
    const id = other === undefined ? WORLD_IDS[world] : undefined;
    return {
        key: `world${world}`,
        label: 'To the World Map',
        ...(id === undefined ? {} : { area: id, opensPlace: id }),
    };
}

/* doors side by side that lead to one place are one door to him */
const isBeside = (a: RoomDoor, b: RoomDoor): boolean =>
    a.x <= b.x + b.across && b.x <= a.x + a.across && a.y <= b.y + b.down && b.y <= a.y + a.down;

function exitPins(place: Place): MapLandmark[] {
    const groups: Array<{
        readonly key: string;
        readonly way: WayOut;
        readonly doors: RoomDoor[];
    }> = [];
    for (const door of place.doors) {
        const way = wayOutOf(place, door);
        const group = groups.find(g => g.key === way.key && g.doors.some(d => isBeside(d, door)));
        if (group) group.doors.push(door);
        else groups.push({ key: way.key, way, doors: [door] });
    }
    return groups.map(({ way: { key: _key, ...way }, doors }, i) => {
        const id = `way-${place.id}-${i + 1}`;
        return {
            id,
            ...way,
            world: middleOfDoors(doors),
            kind: 'exit',
            category: PIN_CATEGORIES.ways,
            ...(STEP_WAYS.has(id)
                ? { goal: { locationId: place.id, pinId: id, always: true } }
                : {}),
        };
    });
}

/* a doorway is this many tiles deep at the most: what is more goes round a place */
const DEEPEST = 3;

/** The middle of a doorway; of an edge that goes round a corner, of its longest side. */
function middleOfDoors(doors: readonly RoomDoor[]): [number, number, number] {
    const across = extent(
        doors.flatMap(d => [d.x, d.x + d.across]),
        'doors',
    );
    const down = extent(
        doors.flatMap(d => [d.y, d.y + d.down]),
        'doors',
    );
    const [width, height] = [across.max - across.min, down.max - down.min];
    if (Math.min(width, height) <= DEEPEST) return middleOf(across.min, down.min, width, height);
    /* of two as long, the lower one: that is the front of most places */
    const [longest] = [...doors].sort((a, b) => b.across * b.down - a.across * a.down || b.y - a.y);
    guardNotNull(longest, 'a way out with no door');
    return middleOf(longest.x, longest.y, longest.across, longest.down);
}

export function pinsOf(rom: Rom, { field, rooms }: MapOnFile, place: Place): MapLandmark[] {
    const isHere = ({ x, y }: { x: number; y: number }): boolean =>
        roomAt(rooms, x, y) === place.room;
    const { map } = place;
    const story = storyPinsIn(place.id);
    const isTold = ({ x, y }: { x: number; y: number }): boolean =>
        story.some(({ spot }) => spot[0] === x && spot[1] === y);
    return [
        ...story.map(({ spot: [x, y], pin }): MapLandmark => ({ ...pin, world: middleOf(x, y) })),
        ...talkersOf(rom, map)
            .filter(who => isHere(who) && !isTold(who))
            .map(({ x, y, number, hereWhen }): MapLandmark => ({
                id: `person-${map}-${number}`,
                label: 'Somebody to talk to',
                world: middleOf(x, y),
                kind: 'npc',
                category: PIN_CATEGORIES.people,
                hiddenWhen: { not: hereWhen },
            })),
        ...exitPins(place),
        ...chestsOf(rom, map)
            .filter(isHere)
            .map(({ x, y, bit, holds }): MapLandmark => {
                const isChest = tileAt(field.layers[0], x, y) === CLOSED_CHEST;
                return {
                    id: `chest-${map}-${bit}`,
                    label: isChest ? 'Chest' : 'Something hidden',
                    world: middleOf(x, y),
                    kind: 'poi',
                    category: PIN_CATEGORIES.chests,
                    collectedBy: isOpened(bit),
                    holds,
                };
            }),
        ...shopsOf(rom, map)
            .filter(isHere)
            .map(({ x, y, number, kind, sells, marks }): MapLandmark => ({
                id: `shop-${map}-${number}`,
                label: kind,
                world: middleOf(x, y),
                kind: 'npc',
                category: PIN_CATEGORIES.shops,
                context: `Sells ${sells.map(item => itemName(rom, item)).join(', ')}.`,
                hiddenWhen: { not: allMarked(marks) },
            })),
        ...triggersOf(rom, map)
            .filter(t => t.isSavePoint && isHere(t))
            .map(({ x, y }): MapLandmark => ({
                id: `save-${map}-${x}-${y}`,
                label: 'Save point',
                world: middleOf(x, y),
                kind: 'poi',
                category: PIN_CATEGORIES.saves,
            })),
    ];
}
