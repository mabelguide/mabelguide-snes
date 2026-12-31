import { describe, expect, it } from 'vitest';
import type { Cell } from './ground.js';
import { paintRoom, SQUARE_PX, SQUARES, type Graphics, type Painted } from './graphics.js';
import { partOf } from './part.js';
import type { Room } from './rooms.js';

/* The pictures are painted and cut out a stretch at a time, for speed: here beside the slow way. */

const RGBA = 4;
const SHEET = SQUARES * SQUARE_PX;
const HALF = 0x40;
const [FIRST, SECOND] = [1, 2];

const room = (math: number): Room => ({
    number: 0,
    graphics: 0,
    name: 0,
    left: 0,
    top: 0,
    right: 1,
    bottom: 0,
    shifts: [],
    screens: { main: FIRST, sub: SECOND, math },
});

function layerWith(pixels: Readonly<Record<number, number>>): Uint8Array {
    const layer = new Uint8Array(SHEET * SHEET);
    for (const [at, colour] of Object.entries(pixels)) layer[Number(at)] = colour;
    return layer;
}

describe('a room’s picture', () => {
    /* red as strong as it goes, a weaker red, green */
    const colours = [0, 31, 11, 31 << 5];
    const graphics: Graphics = {
        layers: [
            layerWith({ 0: 1, 1: 1, 2: 1 }),
            layerWith({ 1: 2, 2: 3 }),
            layerWith({}),
        ],
        colours,
        isThirdInFront: false,
        ground: 0,
        grounds: 0,
    };
    const reds = (math: number): number[][] => {
        const { pixels } = paintRoom(graphics, room(math));
        return [0, 1, 2].map(i => [...pixels.subarray(i * RGBA, i * RGBA + 2)]);
    };

    it('SMRPG-02: one colour is mixed with each that lies under it, and stays itself over nothing', () => {
        /* half of 31 and 11 is 21, half of 31 alone 15: numbers of the console, 31 the most */
        expect(reds(FIRST | HALF)).toEqual([
            [255, 0],
            [173, 0],
            [123, 123],
        ]);
        expect(reds(0)).toEqual([
            [255, 0],
            [255, 0],
            [255, 0],
        ]);
    });
});

describe('what hangs together', () => {
    const [width, height] = [2 * SQUARE_PX, SQUARE_PX];
    /** a scatter of drawn pixels, the same for the same seed */
    function scatter(seed: number): Painted {
        let n = seed;
        const next = (): number => (n = (n * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
        const drawn = Uint8Array.from({ length: width * height }, () => (next() < 0.62 ? 1 : 0));
        const pixels = Uint8Array.from({ length: drawn.length * RGBA }, (_, i) =>
            i % RGBA === 3 ? 255 : 1 + (i % 250),
        );
        return { width, height, pixels, drawn };
    }
    function slowly({ drawn }: Painted, from: number): Set<number> {
        const mine = new Set<number>();
        const visit = [from];
        for (let i = visit.pop(); i !== undefined; i = visit.pop()) {
            if (mine.has(i) || !drawn[i]) continue;
            mine.add(i);
            const x = i % width;
            if (x > 0) visit.push(i - 1);
            if (x < width - 1) visit.push(i + 1);
            visit.push(i - width, i + width);
        }
        return mine;
    }

    it('SMRPG-02: is all of his room and none of the next, whatever its shape', () => {
        let compared = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const painted = scatter(seed);
            const from = painted.drawn.indexOf(1, width * 7 + 13);
            const mine = slowly(painted, from);
            const cell: Cell = {
                column: 0,
                row: 0,
                x: from % width,
                y: Math.floor(from / width),
                kind: 'ground',
                floors: [0],
                bed: 0,
            };
            const part = partOf(painted, room(0), [cell], []);
            const xs = [...mine].map(i => i % width);
            const ys = [...mine].map(i => Math.floor(i / width));
            const [left, top] = [Math.min(...xs), Math.min(...ys)];
            expect([part.left, part.top, part.width, part.height]).toEqual([
                left,
                top,
                Math.max(...xs) - left + 1,
                Math.max(...ys) - top + 1,
            ]);
            const expected = Array.from({ length: part.width * part.height }, (_, i) => {
                const at = (top + Math.floor(i / part.width)) * width + left + (i % part.width);
                return mine.has(at) ? [...painted.pixels.subarray(at * RGBA, (at + 1) * RGBA)] : [0, 0, 0, 255];
            }).flat();
            expect([...part.pixels]).toEqual(expected);
            if (mine.size > width) compared++;
        }
        expect(compared).toBeGreaterThan(20);
    });
});
