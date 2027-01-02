import {
    cellViewFor,
    cellWithheld,
    createEvaluationContext,
    evaluate,
    mapCellMarks,
    SPOILER_LEVELS,
    type CollectibleEntry,
    type Condition,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { CAVE, fakeCartridge, fileOf, FIRST } from './cartridge.fixtures.js';
import { superMetroidExtractor } from './extractor.js';
import { LISTS_ASSET } from './kinds.js';
import { rowsIn } from './lists.fixtures.js';
import { pack } from './pack.js';
import { roomRows, ROOMS_LIST, type ListedRoom } from './room-list.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

/* The first room is on the map its station gives; the cave beside it is not. */

const extractor = superMetroidExtractor();
const file = fileOf(fakeCartridge());
const key = need(ROOMS_LIST.localSource, 'no file').key;
const rows = need(rowsIn(extractor.buildAsset(LISTS_ASSET, [file]))[key], 'no rooms');
const layer = need(
    extractor.buildAsset('crateria', [file]).flatMap(o => (o.kind === 'location' ? (o.location.map?.layers ?? []) : []))[0],
    'no floor',
);
const cell = (room: number) => `r${room.toString(16)}`;

const HER_FIRST = { room: FIRST, at: [10, 4] } as const;
const HER_CAVE = { room: CAVE, at: [9, 4] } as const;
/* the station she starts from */
const BEFORE = { area: 6, room: 0xdf45, at: [2, 2] } as const;

const stateOf = (options: FakeGameOptions) => need(new FakeGame(options).state(), 'no state');
const isMet = (when: Condition | undefined, options: FakeGameOptions) => {
    const state = stateOf(options);
    return when !== undefined && evaluate(when, state, createEvaluationContext(pack.catalogue, state)) === 'met';
};
/** What the list counts: those in it, and those of them she has been in. */
const counted = (options: FakeGameOptions) => {
    const listed = rows.filter(row => isMet(row.when, options));
    return [listed.filter(row => isMet(row.collectedBy, options)).length, listed.length];
};

describe('the rooms', () => {
    it('SMETROID-59: each is ticked once she has been in it, and opens the Map on itself', () => {
        expect(rows.map(r => r.mapCell).sort()).toEqual([cell(FIRST), cell(CAVE)].sort());
        for (const { mapCell, collectedBy, locationId } of rows) {
            expect(collectedBy).toEqual(layer.exploredWhen?.[mapCell ?? '']);
            expect(locationId).toBe('crateria');
        }
        expect(counted(HER_FIRST)).toEqual([1, 1]);
    });

    it('SMETROID-59: one the map station keeps back is in no count before she finds it', () => {
        /* the station is no place to count rooms, and an area joins once she is there */
        expect(counted(BEFORE)).toEqual([0, 0]);
        const before = counted(HER_FIRST);
        const after = counted(HER_CAVE);
        expect([before, after]).toEqual([
            [1, 1],
            [1, 2],
        ]);
    });

    it.each(SPOILER_LEVELS.filter(level => level !== 'all'))(
        'SMETROID-60: nothing draws or marks it at "%s" before she finds it',
        level => {
            const view = cellViewFor(layer, stateOf(HER_FIRST), level);
            expect(cellWithheld(view, cell(CAVE))).toBe(true);
            const marks = mapCellMarks(
                rows.map((entry: CollectibleEntry) => ({
                    entry,
                    status: isMet(entry.when, HER_FIRST) ? ('missing' as const) : null,
                    view: 'shown' as const,
                })),
                level,
            );
            expect([...marks.left]).toEqual([cell(FIRST)]);
            expect(cellWithheld(cellViewFor(layer, stateOf(HER_CAVE), level), cell(CAVE))).toBe(false);
        },
    );

    it('SMETROID-59: an area’s rooms join once she is there, a hidden one once she has been in it, and one the game can’t tell never', () => {
        const at = (name: string, more: Partial<ListedRoom> = {}): ListedRoom => ({
            cell: name,
            seen: { flag: name },
            isHidden: false,
            isRecorded: true,
            ...more,
        });
        const made = roomRows('norfair', 2, [
            at('a'),
            at('e', { isHidden: true }),
            at('f', { isRecorded: false }),
        ]);
        expect(made.map(r => [r.id, r.when])).toEqual([
            ['room-a', { flag: 'been-in-2' }],
            ['room-e', { flag: 'e' }],
        ]);
        /* at the lowest level only what the station has shown is marked */
        expect(isMet(made[0]?.revealWhen, { area: 2 })).toBe(false);
        expect(isMet(made[0]?.revealWhen, { area: 2, bytes: { [0xd908 + 2]: 0xff } })).toBe(true);
    });
});
