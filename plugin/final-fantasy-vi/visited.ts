import type { Condition } from '@mabelguide/sdk';
import { MAPS } from './addresses.js';
import { happened, isOpened } from './flags.js';
import type { Gazetteer } from './gazetteer.js';
import type { Rom } from './rom.js';
import { chestsOf } from './things.js';

/*
 * What in the save says that he has been in a room, though this device never saw him there, as on the first evening
 * with Mabel in the middle of a game. Only a mark that nothing outside the room can set counts: a chest opened in it,
 * or one of the story's. A step that is over proves nothing by itself, for many end somewhere else.
 */

/* every mark of the story that is set in one room alone and never taken back: cartridge.test.ts asks each script of each map */
export const SET_IN: Readonly<Record<string, readonly number[]>> = {
    'map-7-7-1': [0x05d],
    'map-19-0-0': [0x128, 0x129, 0x12a, 0x130],
    'map-20-0-0': [0x01f, 0x076, 0x12d, 0x23a, 0x23b],
    'map-22-0-0': [0x046, 0x132, 0x139, 0x13e, 0x13f, 0x143, 0x144, 0x145, 0x147, 0x148],
    'map-23-0-0': [0x23e, 0x29f],
    'map-24-42-43': [0x0b6],
    'map-30-52-24': [0x021],
    'map-30-77-26': [0x0b8],
    'map-32-0-0': [0x29b],
    'map-35-0-0': [0x29e],
    'map-39-0-0': [0x12b, 0x131],
    'map-41-27-1': [0x12c, 0x135],
    'map-49-101-7': [0x2d8],
    'map-50-33-2': [0x003, 0x12e, 0x2e1],
    'map-55-0-0': [0x007, 0x108],
    'map-57-55-7': [0x005],
    'map-58-95-36': [0x2e4],
    'map-61-21-29': [0x26e],
    'map-69-51-46': [0x0ae],
    'map-70-0-0': [0x01e, 0x0b0],
    'map-73-0-0': [0x0b1],
    'map-78-68-30': [0x1d0],
    'map-83-16-2': [0x01c],
    'map-83-54-1': [0x01d, 0x1d1, 0x2e6],
    'map-84-4-43': [0x10d],
    'map-86-25-1': [0x107],
    'map-86-47-25': [0x01b],
    'map-86-47-44': [0x04c],
    'map-90-0-0': [0x123],
    'map-96-0-0': [0x00d, 0x00f],
    'map-97-0-0': [0x00e],
    'map-98-0-0': [0x10a],
    'map-108-0-0': [0x013, 0x015, 0x016],
    'map-109-3-6': [0x15b, 0x15d, 0x16a, 0x16b],
    'map-110-18-43': [0x15a],
    'map-110-40-35': [0x011, 0x012, 0x15c],
    'map-113-0-0': [0x019, 0x257],
    'map-114-0-0': [0x01a],
    'map-115-0-0': [0x169],
    'map-116-111-2': [0x022],
    'map-117-0-0': [0x02c, 0x02d, 0x02e, 0x02f, 0x030, 0x155],
    'map-119-0-0': [0x035, 0x036, 0x037, 0x171],
    'map-123-1-22': [0x031],
    'map-124-26-24': [0x032, 0x033],
    'map-126-19-1': [0x0da],
    'map-126-26-24': [0x194],
    'map-127-0-0': [0x2af],
    'map-140-0-0': [0x038],
    'map-141-0-0': [0x03b],
    'map-144-1-2': [0x1d6],
    'map-147-1-2': [0x19d],
    'map-150-27-44': [0x292],
    'map-154-39-37': [0x28f, 0x290, 0x2d7],
    'map-163-42-7': [0x284, 0x285, 0x286, 0x287, 0x288],
    'map-165-7-8': [0x280, 0x282, 0x283, 0x289, 0x293],
    'map-169-0-0': [0x2b0],
    'map-172-22-25': [0x0a8, 0x0aa],
    'map-179-35-1': [0x299, 0x29a],
    'map-180-33-50': [0x1d9],
    'map-181-0-0': [0x297],
    'map-187-0-0': [0x044],
    'map-191-7-5': [0x0ca],
    'map-196-52-46': [0x296, 0x29c, 0x29d],
    'map-200-7-7': [0x16c, 0x16d, 0x255, 0x25d],
    'map-207-69-32': [0x254, 0x259, 0x25a, 0x25b, 0x25c],
    'map-207-103-41': [0x258],
    'map-209-97-5': [0x10e, 0x156, 0x1da],
    'map-218-0-0': [0x06f, 0x070, 0x118],
    'map-219-32-33': [0x06e, 0x116, 0x117],
    'map-226-70-6': [0x053, 0x054],
    'map-236-0-0': [0x111],
    'map-237-44-26': [0x055, 0x059, 0x05a],
    'map-240-1-0': [0x06a, 0x06b, 0x2e9],
    'map-243-0-0': [0x138, 0x224, 0x22b, 0x22c],
    'map-244-0-0': [0x220, 0x222, 0x223],
    'map-249-18-26': [0x136],
    'map-250-7-7': [0x217, 0x218, 0x219, 0x238, 0x278],
    'map-250-47-7': [0x07c],
    'map-250-50-46': [0x226],
    'map-250-95-45': [0x21f],
    'map-250-109-45': [0x228],
    'map-250-112-8': [0x229, 0x22a],
    'map-251-70-7': [0x237],
    'map-252-33-46': [0x21b, 0x21c, 0x21d, 0x21e, 0x22d, 0x22e],
    'map-272-2-45': [0x069],
    'map-274-1-1': [0x068],
    'map-280-0-5': [0x18c],
    'map-281-8-45': [0x279],
    'map-283-49-4': [0x07e, 0x27a, 0x2ed],
    'map-291-3-3': [0x0bc],
    'map-297-0-0': [0x0cb],
    'map-299-73-30': [0x0c4],
    'map-299-89-4': [0x2b2],
    'map-300-57-29': [0x2b3],
    'map-301-0-3': [0x0cc, 0x0cd],
    'map-305-0-0': [0x27d],
    'map-311-109-7': [0x28b],
    'map-315-0-2': [0x2a5, 0x2d0, 0x2d6],
    'map-317-0-0': [0x189, 0x18b],
    'map-321-1-2': [0x17a],
    'map-332-0-0': [0x083, 0x084, 0x089],
    'map-341-0-0': [0x09b, 0x09d],
    'map-343-0-0': [0x08b, 0x08c, 0x2e7],
    'map-344-0-0': [0x19a, 0x19f],
    'map-351-39-36': [0x090],
    'map-353-36-4': [0x199],
    'map-354-5-25': [0x073],
    'map-355-57-1': [0x072],
    'map-365-3-1': [0x2dc],
    'map-366-3-2': [0x2da],
    'map-371-0-0': [0x096],
    'map-377-0-2': [0x07a, 0x07b, 0x172, 0x242],
    'map-384-0-0': [0x173, 0x174, 0x175],
    'map-391-0-0': [0x079],
    'map-394-0-0': [0x266],
    'map-397-83-32': [0x0b3],
    'map-405-16-1': [0x19b],
    'map-406-23-5': [0x0c8, 0x2de],
    'map-407-0-0': [0x2df],
    'map-410-22-8': [0x0bd],
};

/** The chests that are in one room and no other, by its id. The same one often stands in a room's two versions. */
export function chestsByRoom(rom: Rom, gazetteer: Gazetteer): ReadonlyMap<string, readonly number[]> {
    const roomsOf = new Map<number, Set<string | null>>();
    for (let map = 0; map < MAPS; map++)
        for (const { x, y, bit } of chestsOf(rom, map)) {
            const rooms = roomsOf.get(bit) ?? new Set();
            roomsOf.set(bit, rooms.add(gazetteer.placeAt(map, x, y)?.id ?? null));
        }
    const found = new Map<string, number[]>();
    for (const [bit, [room, another]] of roomsOf)
        if (room && another === undefined) found.set(room, [...(found.get(room) ?? []), bit]);
    return found;
}

/** None for a room nothing in the save tells of. */
export function visitedWhen(room: string, chests: readonly number[] = []): Condition | undefined {
    const signs = [...(SET_IN[room] ?? []).map(happened), ...chests.map(isOpened)];
    const [only] = signs;
    return signs.length > 1 ? { any: signs } : only;
}
