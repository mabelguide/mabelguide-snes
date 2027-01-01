import { describe, expect, it } from 'vitest';
import { holesOf, roomsOf } from './rooms.js';

/** `#` is drawn, and a dot is the tile the dark is filled with. */
const sheet = (rows: readonly string[]) =>
    roomsOf({
        tileKinds: 0,
        across: rows[0]?.length ?? 0,
        down: rows.length,
        tile: (x, y) => (rows[y]?.[x] === '#' ? 2 : 1),
        kind: () => [0, 0x0f],
    });

describe('a room with the dark’s tile in the middle of it', () => {
    it('FFVI-02: has it as a hole of its own, and nothing else is one', () => {
        const rooms = sheet([
            '.........',
            '.####.##.',
            '.#.##.##.',
            '.##.#.##.',
            '.####.##.',
            '.........',
        ]);
        expect(rooms.rooms).toHaveLength(2);
        const holes = [...holesOf(rooms)].flatMap((room, i) =>
            room < 0 ? [] : [[i % 9, Math.floor(i / 9), room]],
        );
        expect(holes).toEqual([
            [2, 2, 0],
            [3, 3, 0],
        ]);
    });

    it('FFVI-02: what reaches the edge of the sheet, or another room, is no hole', () => {
        expect([...holesOf(sheet(['#.#', '#.#', '###']))].every(n => n === -1)).toBe(true);
        /* a room within a room, with the dark between them */
        const inside = sheet(['#####', '#...#', '#.#.#', '#...#', '#####']);
        expect(inside.rooms).toHaveLength(2);
        expect([...holesOf(inside)].every(n => n === -1)).toBe(true);
    });
});
