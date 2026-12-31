import type { MapLandmark } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { TILE_PX } from '../console/tiles.js';
import { chestItem } from './chest-items.js';
import { eachTile, loadArea, thingsIn, TILE_NUMBER, type Area } from './overworld.js';
import { toWorld } from './overworld-size.js';
import { cornerOf } from './palace-floors.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import type { PlacedPin } from './palace-pins.js';
import { beingsOf, type Spot } from './palace-things.js';
import { stepPin, STEPS, type Step } from './walkthrough.js';
import type { WorldDoor } from './world-doors.js';

/*
 * Where each step of the story sends him, found in the player's cartridge as the maps are built. The
 * Map draws the pin only while that step is next. A step the cartridge has no place for has no pin:
 * with the real one every step has (cartridge.test.ts).
 */

const goal = ({ id, title, place }: Step) => ({
    id: stepPin(id),
    label: title,
    kind: 'poi' as const,
    goal: { locationId: place, pinId: stepPin(id) },
});

/* tiles this close together are one path's end */
const ONE_PATH_PX = 64;

/* The middle of where a path leaves an area, by the tile it is made of there. The lowest group of them:
 * the area's trees may have the same tile again at the very top, where nobody can stand. */
function pathEndIn(rom: Uint8Array, area: Area, tile: number): Spot | undefined {
    const tiles: Spot[] = [];
    eachTile(loadArea(rom, area.index), area, (word, x, y) => {
        if ((word & TILE_NUMBER) === tile) tiles.push({ x: x + TILE_PX / 2, y: y + TILE_PX / 2 });
    });
    const lowest = tiles.reduce<Spot | undefined>((a, b) => (a && a.y > b.y ? a : b), undefined);
    if (!lowest) return undefined;
    const path = tiles.filter(t => Math.hypot(t.x - lowest.x, t.y - lowest.y) < ONE_PATH_PX);
    const middle = (of: (spot: Spot) => number) =>
        path.reduce((sum, spot) => sum + of(spot), 0) / path.length;
    return { x: middle(t => t.x), y: middle(t => t.y) };
}

interface Open {
    readonly rom: Uint8Array;
    readonly machine: Machine;
    readonly place: string;
    readonly areas: readonly Area[];
    /** the ways in from this world */
    readonly doors: readonly WorldDoor[];
}

function spotInOpen({ rom, machine, areas, doors }: Open, spot: Step['spot']): Spot | undefined {
    if (!spot) return undefined;
    if ('door' in spot) return doors.find(d => d.entrance === spot.door);
    if (!('area' in spot)) return undefined;
    const area = areas.find(a => a.index === spot.area);
    if (!area) return undefined;
    if ('tile' in spot) return pathEndIn(rom, area, spot.tile);
    return thingsIn(machine, area).find(t => t.kind === spot.thing);
}

/** The pins of the steps that send him somewhere in the open. */
export function stepPinsInOpen(open: Open): MapLandmark[] {
    return STEPS.filter(step => step.place === open.place).flatMap(step => {
        const at = spotInOpen(open, step.spot);
        return at ? [{ ...goal(step), world: toWorld(at.x, at.y) }] : [];
    });
}

function spotInRoom(machine: Machine, room: number, pins: readonly PlacedPin[], step: Step) {
    const { spot } = step;
    if (!spot) return undefined;
    if ('boss' in spot) return pins.find(p => p.pin.category === PIN_CATEGORIES.bosses);
    if ('holds' in spot) return pins.find(p => p.pin.holds === `Holds ${chestItem(spot.holds)}.`);
    if (!('room' in spot) || spot.room !== room) return undefined;
    const [being] = beingsOf(machine, room, new Set([spot.kind]));
    const { left, top } = cornerOf(room);
    return being && { x: left + being.x, y: top + being.y };
}

/** The pins of the steps that send him into this room, given the room's other pins. */
export function stepPinsInRoom(
    machine: Machine,
    { place, room }: { place: string; room: number },
    pins: readonly PlacedPin[],
): PlacedPin[] {
    return STEPS.filter(step => step.place === place).flatMap(step => {
        const at = spotInRoom(machine, room, pins, step);
        return at ? [{ room, x: at.x, y: at.y, pin: goal(step) }] : [];
    });
}
