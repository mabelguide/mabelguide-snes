import type { Condition, MapLandmark } from '@mabelguide/sdk';
import { AREA_ITEM_TAKEN } from './addresses.js';
import type { Cave, Treasure } from './caves.js';
import { AREAS_SET } from './flags.js';
import type { HeartPiece } from './overworld.js';
import { toWorld } from './overworld-size.js';
import { anyRoom } from './story.js';
import { findPalace } from './palaces.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { chestOpened, heartTaken, roomSeen } from './room-flags.js';
import type { WorldDoor } from './world-doors.js';

/* The pins of a world: what lies in the open, the dungeons' doors, and what is behind the others. */

export const heartPin = ({ area, x, y }: HeartPiece): MapLandmark => ({
    /* no area has two */
    id: `heart_piece_${area}`,
    label: 'Heart piece',
    world: toWorld(x, y),
    kind: 'poi',
    category: PIN_CATEGORIES.heart_pieces,
    collectedBy: { bit: { set: AREAS_SET, index: area, mask: AREA_ITEM_TAKEN } },
});

/** The dungeon a door leads into, by name once he has been inside any of its ways in; none for a house
 * or a cave. */
export function dungeonDoorPin(
    door: WorldDoor,
    n: number,
    doors: readonly WorldDoor[],
): MapLandmark[] {
    const palace = findPalace(door.into.palace);
    if (!palace) return [];
    return [
        {
            id: `dungeon_door_${door.entrance}_${n}`,
            label: palace.name,
            world: toWorld(door.x, door.y),
            kind: 'exit',
            category: PIN_CATEGORIES.ways,
            area: palace.id,
            opensPlace: palace.id,
            revealWhen: anyRoom(
                doors.filter(d => d.into.palace === palace.number).map(d => d.into.room),
            ),
            ...(door.isHole ? { context: 'A hole to drop into.' } : {}),
        },
    ];
}

const isTaken = ({ room, what }: Treasure): Condition =>
    'chest' in what ? chestOpened(room, what.chest) : heartTaken(room, what.heartOnRight);

const NUMBERS = ['no', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const count = (n: number, one: string): string[] =>
    n === 0 ? [] : [`${NUMBERS[n] ?? n} ${one}${n === 1 ? '' : 's'}`];

/** What is behind a door, found once all of it is taken. */
export function cavePin({ door, treasures }: Cave): MapLandmark {
    const chests = treasures.filter(t => 'chest' in t.what).length;
    const parts = [...count(chests, 'chest'), ...count(treasures.length - chests, 'heart piece')];
    return {
        id: `indoors_${door.entrance}`,
        label: `Inside: ${parts.join(' and ')}`,
        world: toWorld(door.x, door.y),
        kind: 'poi',
        category: PIN_CATEGORIES.indoors,
        collectedBy: { all: treasures.map(isTaken) },
        revealWhen: { any: [...new Set(treasures.map(t => t.room))].map(roomSeen) },
        ...(door.isHole ? { context: 'The way in is a hole to drop into.' } : {}),
    };
}
