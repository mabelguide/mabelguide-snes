import type { CollectibleEntry, CollectibleSet, Condition } from '@mabelguide/sdk';
import { exploredBit, ROM } from './addresses.js';
import { beenIn, mapGiven } from './flags.js';
import { LISTS_FILE } from './kinds.js';
import type { Rom } from './rom.js';

/*
 * The rooms of each area, ticked as she has been in them: what the Map's switch "Areas not explored" marks. No page opens
 * the list: the game names no room, and a row for each says nothing that the Map doesn't show better. The cartridge
 * keeps, for each area, which squares its map station shows: a room with none of them is one the game keeps to itself,
 * and so does Mabel. It is marked nowhere before she has been there.
 */

const ROOMS_ID = 'rooms';

/** A square of an area's map. */
interface Square {
    readonly column: number;
    readonly row: number;
}

/** Whether the area's map station shows any of these squares. */
export function isShownByStation(rom: Rom, area: number, squares: readonly Square[]): boolean {
    const shown = (ROM.stationMaps & 0xff0000) | rom.word(ROM.stationMaps + area * 2);
    return squares.some(({ column, row }) => {
        const { index, mask } = exploredBit(column, row);
        return (rom.byte(shown + index) & mask) !== 0;
    });
}

export interface ListedRoom {
    /** the room's cell of the Map */
    readonly cell: string;
    readonly seen: Condition;
    readonly isHidden: boolean;
    /** the game keeps a mark of her having been here, and of nowhere else with it */
    readonly isRecorded: boolean;
}

/** The rows of an area. The game names no room, and neither do they. */
export const roomRows = (
    place: string,
    area: number,
    rooms: readonly ListedRoom[],
): CollectibleEntry[] =>
    rooms
        .filter(room => room.isRecorded)
        .map(({ cell, seen, isHidden }) => ({
            id: `room-${cell}`,
            name: 'A room',
            locationId: place,
            mapCell: cell,
            collectedBy: seen,
            revealWhen: { any: [seen, mapGiven(area)] },
            when: isHidden ? seen : { flag: beenIn(area) },
        }));

export const ROOMS_LIST: CollectibleSet = {
    id: ROOMS_ID,
    title: 'Rooms',
    noun: 'room',
    rows: 'left',
    localSource: { file: LISTS_FILE, key: ROOMS_ID },
};
