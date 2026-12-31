import type { MapLandmark } from '@mabelguide/sdk';
import { LAST_BOSS, LAST_BOSS_DOOR } from './bosses.js';
import { toWorld } from './overworld-size.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { roomSeen } from './room-flags.js';
import type { WorldDoor } from './world-doors.js';

/** The last fight is in a room no dungeon has: marked where he drops in. The save never says it is won. */
export const lastFightPin = (doors: readonly WorldDoor[]): MapLandmark[] =>
    doors
        .filter(d => d.entrance === LAST_BOSS_DOOR)
        .map(({ x, y, into }) => ({
            id: 'boss-last',
            label: LAST_BOSS,
            world: toWorld(x, y),
            kind: 'poi',
            category: PIN_CATEGORIES.bosses,
            revealWhen: roomSeen(into.room),
        }));
