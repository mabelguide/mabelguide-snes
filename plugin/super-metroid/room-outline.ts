import type { FloorplanLayer } from '@mabelguide/sdk';
import { rectangle, shapeOf, UNITS_A_TILE } from '../console/outline.js';
import { ROM } from './addresses.js';
import { BEHAVES, BLOCK_PX, blockAt, SCREEN_BLOCKS, type Block } from './blocks.js';
import { OUTLINE } from './colours.js';
import type { Rom } from './rom.js';
import type { Level, Room } from './rooms.js';

/*
 * The Map's Outline: what stands in her way and what doesn't, by how the game says each block behaves.
 * A block that breaks is drawn as solid, as the game draws it: the outline tells of no secret.
 */

type Kind = keyof typeof OUTLINE;

/** units of the drawing to a pixel of the game */
export const UNITS_A_PX = UNITS_A_TILE / BLOCK_PX;

const SOLID: ReadonlySet<number> = new Set([
    BEHAVES.solid,
    BEHAVES.crumble,
    BEHAVES.shot,
    BEHAVES.grapple,
    BEHAVES.bomb,
]);

function kindOf({ behaves }: Block): Kind {
    if (SOLID.has(behaves)) return 'solid';
    if (behaves === BEHAVES.spike) return 'spikes';
    return behaves === BEHAVES.door ? 'door' : 'air';
}

const SHAPE = 0x1f;
const TURN_X = 0x40;
const TURN_Y = 0x80;
const HALF = BLOCK_PX / 2;
/* the first five shapes are of quarters of a block: which of them are solid, the top two first */
const QUARTERS: ReadonlyArray<readonly number[]> = [
    [2, 3],
    [1, 3],
    [3],
    [1, 2, 3],
    [0, 1, 2, 3],
];

/** How far down a slope each of its 16 columns turns solid. */
function columnsOf(rom: Rom, shape: number): number[] {
    return Array.from(rom.part(ROM.slopes + shape * BLOCK_PX, BLOCK_PX), n =>
        Math.min(n & SHAPE, BLOCK_PX),
    );
}

type Point = readonly [x: number, y: number];

/* the slope's edge, as few points as say it */
function edgeOf(columns: readonly number[]): Point[] {
    const at = (x: number): number => columns[x] ?? 2 * (columns[x - 1] ?? 0) - (columns[x - 2] ?? 0);
    const all = Array.from({ length: BLOCK_PX + 1 }, (_, x): Point => {
        return [x, Math.max(0, Math.min(BLOCK_PX, at(x)))];
    });
    return all.filter(([x, y], i) => {
        const [before, after] = [all[i - 1], all[i + 1]];
        return !before || !after || y - before[1] !== after[1] - y || x === 0;
    });
}

/** The solid part of a slope, its corner at `left`, `top` in pixels. */
function slopePath(rom: Rom, more: number, left: number, top: number): string {
    const shape = more & SHAPE;
    const place = ([x, y]: Point): string => {
        const turnedX = (more & TURN_X) !== 0 ? BLOCK_PX - x : x;
        const turnedY = (more & TURN_Y) !== 0 ? BLOCK_PX - y : y;
        return `${(left + turnedX) * UNITS_A_PX} ${(top + turnedY) * UNITS_A_PX}`;
    };
    const path = (points: readonly Point[]): string => `M${points.map(place).join('L')}Z`;
    const quarters = QUARTERS[shape];
    if (quarters)
        return quarters
            .map(quarter => {
                const [x, y] = [(quarter & 1) * HALF, (quarter >> 1) * HALF];
                return path([
                    [x, y],
                    [x + HALF, y],
                    [x + HALF, y + HALF],
                    [x, y + HALF],
                ]);
            })
            .join('');
    return path([...edgeOf(columnsOf(rom, shape)), [BLOCK_PX, BLOCK_PX], [0, BLOCK_PX]]);
}

/** The outline as it is put together: each kind's shapes, with the room each is of. */
export class Outline {
    private readonly shapes = new Map<
        Kind | 'slope',
        { readonly paths: string[]; readonly cells: string[] }
    >();

    constructor(private readonly rom: Rom) {}

    private add(kind: Kind | 'slope', cell: string, path: string): void {
        if (path === '') return;
        const shape = this.shapes.get(kind) ?? { paths: [], cells: [] };
        shape.paths.push(path);
        shape.cells.push(cell);
        this.shapes.set(kind, shape);
    }

    /** `left` and `top` are the room's corner in the drawing, in screens. */
    addRoom(
        { room, level, used }: { room: Room; level: Level; used: readonly boolean[] },
        cell: string,
        [left, top]: readonly [number, number],
    ): void {
        const across = room.width * SCREEN_BLOCKS;
        const [x, y] = [left * SCREEN_BLOCKS, top * SCREEN_BLOCKS];
        const kinds: Array<Kind | 'none'> = [];
        const slopes: string[] = [];
        for (let i = 0; i < across * room.height * SCREEN_BLOCKS; i++) {
            const [column, row] = [i % across, Math.floor(i / across)];
            if (!used[(row >> 4) * room.width + (column >> 4)]) {
                kinds.push('none');
                continue;
            }
            const block = blockAt(level, across, i);
            kinds.push(kindOf(block));
            if (block.behaves === BEHAVES.slope)
                slopes.push(
                    slopePath(
                        this.rom,
                        block.more,
                        (x + column) * BLOCK_PX,
                        (y + row) * BLOCK_PX,
                    ),
                );
        }
        /* its screens first, whole: what else it has is drawn over them */
        used.forEach((is, screen) => {
            if (!is) return;
            const [sx, sy] = [screen % room.width, Math.floor(screen / room.width)];
            const [atX, atY] = [x + sx * SCREEN_BLOCKS, y + sy * SCREEN_BLOCKS];
            this.add('solid', cell, rectangle(atX, atY, SCREEN_BLOCKS, SCREEN_BLOCKS));
        });
        for (const kind of ['air', 'spikes', 'door'] as const)
            this.add(kind, cell, shapeOf({ kinds, across, left: x, top: y }, kind));
        this.add('slope', cell, slopes.join(''));
    }

    layers(): FloorplanLayer[] {
        return (['solid', 'air', 'slope', 'spikes', 'door'] as const).flatMap(kind => {
            const shape = this.shapes.get(kind);
            return shape ? [{ fill: OUTLINE[kind === 'slope' ? 'solid' : kind], ...shape }] : [];
        });
    }
}
