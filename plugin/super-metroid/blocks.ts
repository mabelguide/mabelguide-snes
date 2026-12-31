import type { Level, Room } from './rooms.js';

/* How a room's blocks behave, and which of its screens there is anything to walk in. */

export const BLOCK_PX = 16;
export const SCREEN_BLOCKS = 16;
export const SCREEN_PX = BLOCK_PX * SCREEN_BLOCKS;

/** The top four bits of a block's word. */
export const BEHAVES = {
    slope: 0x1,
    spikeAir: 0x2,
    copyAcross: 0x5,
    solid: 0x8,
    door: 0x9,
    spike: 0xa,
    crumble: 0xb,
    shot: 0xc,
    copyDown: 0xd,
    grapple: 0xe,
    bomb: 0xf,
} as const;

/* no copy leads to a copy of a copy of... for longer than this */
const MOST_COPIES = 32;

export interface Block {
    readonly behaves: number;
    readonly more: number;
}

const signed = (byte: number): number => (byte << 24) >> 24;

/** What a block does: a copy does as the block it names, so many blocks along or down. */
export function blockAt(level: Level, across: number, index: number): Block {
    let at = index;
    for (let turn = 0; turn < MOST_COPIES; turn++) {
        const behaves = (level.blocks[at] ?? 0) >> 12;
        const more = level.more[at] ?? 0;
        if (behaves !== BEHAVES.copyAcross && behaves !== BEHAVES.copyDown)
            return { behaves, more };
        const by = signed(more);
        if (by === 0) break;
        at += behaves === BEHAVES.copyAcross ? by : by * across;
    }
    return { behaves: BEHAVES.solid, more: 0 };
}

const DOOR_NUMBER = 0x7f;

/** How many doors the room's blocks name. */
export function doorsNamed({ blocks, more }: Level): number {
    let most = -1;
    blocks.forEach((word, i) => {
        if (word >> 12 === BEHAVES.door) most = Math.max(most, (more[i] ?? 0) & DOOR_NUMBER);
    });
    return most + 1;
}

/** Where each door of the room is: its number, and the middle of its blocks, in pixels. */
export function doorsAt({ blocks, more }: Level, across: number) {
    const found = new Map<number, number[]>();
    blocks.forEach((word, i) => {
        if (word >> 12 !== BEHAVES.door) return;
        const number = (more[i] ?? 0) & DOOR_NUMBER;
        found.set(number, [...(found.get(number) ?? []), i]);
    });
    const down = blocks.length / across;
    const isEdge = (i: number): boolean => {
        const [x, y] = [i % across, Math.floor(i / across)];
        return x === 0 || x === across - 1 || y === 0 || y === down - 1;
    };
    const middle = (all: readonly number[]) =>
        (all.reduce((sum, n) => sum + n, 0) / all.length + 0.5) * BLOCK_PX;
    return [...found].map(([number, named]) => {
        /* some rooms name a door again in their midst, where no way out is: the one at the edge is it */
        const atEdge = named.filter(isEdge);
        const all = atEdge.length > 0 ? atEdge : named;
        return {
            number,
            x: middle(all.map(i => i % across)),
            y: middle(all.map(i => Math.floor(i / across))),
        };
    });
}

/* fewer blocks of a screen than this, got into from the next one, are its edge and not a place */
const FEWEST_BLOCKS = 6;

/**
 * The screens of a room she can be in: those got into from its doors, through whatever breaks.
 * A room is a rectangle to the game, and the corners it doesn't use lie over other rooms.
 */
export function usedScreens(room: Room, level: Level): boolean[] {
    const across = room.width * SCREEN_BLOCKS;
    const count = across * room.height * SCREEN_BLOCKS;
    const seen = new Uint8Array(count);
    const next: number[] = [];
    const reach = (index: number): void => {
        if (seen[index] || blockAt(level, across, index).behaves === BEHAVES.solid) return;
        seen[index] = 1;
        next.push(index);
    };
    for (let i = 0; i < count; i++) if ((level.blocks[i] ?? 0) >> 12 === BEHAVES.door) reach(i);
    const got = new Uint16Array(room.width * room.height);
    for (let at = next.pop(); at !== undefined; at = next.pop()) {
        const [x, y] = [at % across, Math.floor(at / across)];
        const screen = (y >> 4) * room.width + (x >> 4);
        got[screen] = (got[screen] ?? 0) + 1;
        if (x > 0) reach(at - 1);
        if (x < across - 1) reach(at + 1);
        if (at >= across) reach(at - across);
        if (at + across < count) reach(at + across);
    }
    return Array.from(got, n => n >= FEWEST_BLOCKS);
}
