import type { MapLandmark } from '@mabelguide/sdk';
import { SCREEN_PX } from './blocks.js';
import { toWorld } from './places.js';
import type { Room } from './rooms.js';
import { stepPin, STEPS, type Step } from './walkthrough.js';

/*
 * Where each step of the story sends her. The Map draws the pin only while that step is next, seen
 * or not: it says where to go. A step the cartridge has no place for has no pin: with the real one
 * every step has (cartridge.test.ts).
 */

type Placed = Pick<Room, 'id' | 'x' | 'y'>;

function spotOf(
    { spot }: Step,
    rooms: readonly Placed[],
    pins: readonly MapLandmark[],
): MapLandmark['world'] | undefined {
    if ('pin' in spot) return pins.find(p => p.id === spot.pin)?.world;
    const room = rooms.find(r => r.id === spot.room);
    return room && toWorld(room.x * SCREEN_PX + spot.x, room.y * SCREEN_PX + spot.y);
}

/** The pins of the steps that send her into this area, given its rooms and its other pins. */
export const stepPinsIn = (
    place: string,
    rooms: readonly Placed[],
    pins: readonly MapLandmark[],
): MapLandmark[] =>
    STEPS.filter(step => step.place === place).flatMap(step => {
        const world = spotOf(step, rooms, pins);
        return world
            ? [
                  {
                      id: stepPin(step.id),
                      label: step.title,
                      kind: 'poi' as const,
                      goal: { locationId: place, pinId: stepPin(step.id) },
                      world,
                  },
              ]
            : [];
    });
