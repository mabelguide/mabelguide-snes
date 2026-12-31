/*! Derived from verdite-project/super-mario-rpg-disasm (MIT, Copyright (c) 2026 the tales-of-phantasia-disasm contributors) */
import type { Cartridge } from '../console/rom.js';
import { need } from '../console/need.js';
import { ROM } from './addresses.js';
import type { Graphics, GraphicsStore } from './graphics.js';
import type { Spot } from './rooms.js';

/*
 * The ground under a room's picture: diamonds 32 pixels wide and 16 high, every other row half a
 * diamond to the right, each with the height it stands at.
 */

export const CELL_WIDE = 32;
export const CELL_HIGH = 16;
const LEVEL_PX = 8;
const HALF = 16;
/* two rows together: the straight one has a diamond more */
const PAIR = 65;
const STRAIGHT = 33;
const ROWS = 129;
const RECORD_BYTES = 6;

export type GroundKind = 'wall' | 'ground' | 'water';

export interface Cell {
    readonly column: number;
    readonly row: number;
    /** its middle on the whole sheet, in pixels, as high as it stands */
    readonly x: number;
    readonly y: number;
    readonly kind: GroundKind;
    /** how high one can stand on it, the lowest first: under a bridge and on it, or in a doorway */
    readonly floors: readonly number[];
    /** how high what lies under it is: water's own height is its surface */
    readonly bed: number;
}

/** Where a square's middle is on the whole sheet, in pixels. */
export const pixelOf = ({ x, y, level }: Spot): { x: number; y: number } => ({
    x: x * CELL_WIDE + (y & 1) * HALF,
    y: y * (CELL_HIGH / 2) - level * LEVEL_PX,
});

/** The four squares that share a side with one: every other row is half a square to the right. */
export const besideOf = (column: number, row: number): Array<{ x: number; y: number }> =>
    [(row & 1) - 1, row & 1].flatMap(side => [-1, 1].map(down => ({ x: column + side, y: row + down })));

interface Record {
    /** how high it is seen from above */
    readonly level: number;
    readonly kind: GroundKind;
    readonly floors: readonly number[];
    readonly bed: number;
}

function readRecord(rom: Cartridge, at: number): Record {
    const low = rom.word(at);
    const isWater = (rom.byte(at + 4) & 0x80) !== 0;
    const [height, gap, thick] = [low & 15, (low >> 8) & 15, rom.byte(at + 2) & 15];
    const bed = height * 2;
    if (low & 0x80) return { level: (height + gap) * 2, kind: 'wall', floors: [bed], bed };
    /* the upper of two floors: the one seen from above */
    const steps = thick === 0 ? height : height + gap + thick;
    if (isWater) return { level: (height + (rom.byte(at + 4) & 15)) * 2, kind: 'water', floors: [bed], bed };
    const level = steps * 2 + ((low >> 6) & 1);
    return { level, kind: 'ground', floors: thick === 0 ? [level] : [bed, level], bed };
}

/** Every cell of a room's sheet, a row at a time: a room's own ones are among them. */
function cellsOf(rom: Cartridge, store: GraphicsStore, graphics: Graphics): Cell[] {
    const cells = store.block('ground', graphics.ground);
    const records = need(ROM.grounds[graphics.grounds], 'a list of grounds');
    return Array.from({ length: ROWS }, (_, row) =>
        Array.from({ length: STRAIGHT - (row & 1) }, (__, column): Cell => {
            const at = ((row >> 1) * PAIR + (row & 1) * STRAIGHT + column) * 2;
            const n = ((cells[at] ?? 0) | ((cells[at + 1] ?? 0) << 8)) & 0x3ff;
            const { level, kind, floors, bed } = readRecord(rom, records + n * RECORD_BYTES);
            return { column, row, kind, floors, bed, ...pixelOf({ x: column, y: row, level }) };
        }),
    ).flat();
}

const keyOf = (column: number, row: number): number => row * PAIR + column;

/**
 * Where one can get to in a room, from where one comes in: the sheet goes on past a room's walls,
 * and nothing says which part of it is the room. The walls that stop one come with it. Those
 * further up the screen come first, so what stands in front is drawn over what is behind. With no
 * ground to come up on, the surface is above the room: its water is where the bed is.
 */
export function groundOf(
    rom: Cartridge,
    store: GraphicsStore,
    graphics: Graphics,
    from: readonly Spot[],
): Cell[] {
    const all = new Map(cellsOf(rom, store, graphics).map(cell => [keyOf(cell.column, cell.row), cell]));
    const reached = new Set<number>();
    const next = from.map(({ x, y }) => keyOf(x, y));
    for (let key = next.pop(); key !== undefined; key = next.pop()) {
        const cell = all.get(key);
        if (!cell || reached.has(key)) continue;
        reached.add(key);
        if (cell.kind === 'wall') continue;
        const { column, row } = cell;
        /* spread-ok: a cell has a few beside it */
        next.push(...besideOf(column, row).map(({ x, y }) => keyOf(x, y)));
    }
    const mine = [...all].filter(([key]) => reached.has(key)).map(([, cell]) => cell);
    if (mine.some(({ kind }) => kind === 'ground')) return mine;
    return mine.map(cell =>
        cell.kind === 'water'
            ? { ...cell, ...pixelOf({ x: cell.column, y: cell.row, level: cell.bed }) }
            : cell,
    );
}
