import type { Machine } from '../console/machine.js';
import { ROM } from './addresses.js';
import type { Area } from './overworld.js';

/* The ways in from the open: doors and holes, from the cartridge's own lists. */

const DOORS = 129;
const HOLES = 19;
const BLOCK_PX = 16;
/* a hole's block is listed eight rows above where it is */
const HOLE_BLOCKS_OFF = 0x400;
const ENTRANCES = 0x85;

export interface Entrance {
    readonly room: number;
    /** the dungeon it is into, or 0xff for a house or a cave */
    readonly palace: number;
    /** where he comes in, by the game's own count: rooms lie as they are numbered */
    readonly x: number;
    readonly y: number;
}

export interface WorldDoor {
    readonly entrance: number;
    readonly into: Entrance;
    readonly isHole: boolean;
    /** in its world, in the game's pixels */
    readonly x: number;
    readonly y: number;
}

const read16 = (machine: Machine, address: number): number =>
    machine.read(address) | (machine.read(address + 1) << 8);

export const entranceOf = (machine: Machine, entrance: number): Entrance => ({
    room: read16(machine, ROM.entranceRooms + entrance * 2),
    palace: machine.read(ROM.entrancePalaces + entrance),
    x: read16(machine, ROM.entranceX + entrance * 2),
    y: read16(machine, ROM.entranceY + entrance * 2),
});

export const entrancesOf = (machine: Machine): Entrance[] =>
    Array.from({ length: ENTRANCES }, (_, i) => entranceOf(machine, i));

/** The doors and holes of these areas. */
export function worldDoorsOf(machine: Machine, areas: readonly Area[]): WorldDoor[] {
    const at = (
        index: number,
        lists: { areas: number; blocks: number; entrances: number; off: number },
    ): WorldDoor | null => {
        const area = areas.find(a => a.index === read16(machine, lists.areas + index * 2));
        if (!area) return null;
        const block = (read16(machine, lists.blocks + index * 2) + lists.off) & 0xffff;
        const entrance = machine.read(lists.entrances + index);
        return {
            entrance,
            into: entranceOf(machine, entrance),
            isHole: lists.off !== 0,
            x: area.left + (((block >> 1) & 0x3f) + 0.5) * BLOCK_PX,
            y: area.top + (((block >> 7) & 0x3f) + 0.5) * BLOCK_PX,
        };
    };
    const doors = Array.from({ length: DOORS }, (_, i) =>
        at(i, {
            areas: ROM.doorAreas,
            blocks: ROM.doorBlocks,
            entrances: ROM.doorEntrances,
            off: 0,
        }),
    );
    const holes = Array.from({ length: HOLES }, (_, i) =>
        at(i, {
            areas: ROM.holeAreas,
            blocks: ROM.holeBlocks,
            entrances: ROM.holeEntrances,
            off: HOLE_BLOCKS_OFF,
        }),
    );
    /* a wide hole is listed block by block */
    const isSame = (a: WorldDoor, b: WorldDoor) =>
        a.isHole && b.isHole && a.entrance === b.entrance;
    return [...doors, ...holes]
        .filter(door => door !== null)
        .filter((door, i, all) => all.findIndex(d => d === door || isSame(d, door)) === i);
}
