import type { MapLandmark } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { BOSSES, LAST_BOSS, LAST_BOSS_DOOR, MASTERS, winning } from './bosses.js';
import { chestItem } from './chest-items.js';
import { thingsIn } from './overworld.js';
import { toWorld } from './overworld-size.js';
import { cornerOf } from './palace-floors.js';
import { pathEndIn } from './path-end.js';
import type { PlacedPin } from './palace-pins.js';
import { beingsOf, type Spot } from './palace-things.js';
import { stepPin, STEPS, type Step } from './walkthrough.js';
import type { Open as Ways } from './spot-pins.js';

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

const bossNamed = (name: string) => need(BOSSES.find(b => b.name === name), `no boss ${name}`);

interface Open extends Ways {
    readonly place: string;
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
        if (!at) return [];
        const isLast = step.spot !== undefined && 'door' in step.spot && step.spot.door === LAST_BOSS_DOOR;
        const words = isLast ? winning(bossNamed(LAST_BOSS)) : {};
        return [{ ...goal(step), ...words, world: toWorld(at.x, at.y) }];
    });
}

function spotInRoom(machine: Machine, room: number, pins: readonly PlacedPin[], step: Step) {
    const { spot } = step;
    if (!spot) return undefined;
    if ('boss' in spot) return pins.find(p => MASTERS.has(p.pin.label));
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
        if (!at) return [];
        const isFight = step.spot !== undefined && 'boss' in step.spot && 'pin' in at;
        const words = isFight ? winning(bossNamed(at.pin.label), at.pin.revealWhen) : {};
        return [{ room, x: at.x, y: at.y, pin: { ...goal(step), ...words } }];
    });
}
