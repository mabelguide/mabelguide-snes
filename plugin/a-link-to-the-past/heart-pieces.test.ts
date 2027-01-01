import { createEvaluationContext, evaluate, type Condition } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { FOUND_PIECES, HEART_PIECES, HEART_PIECE_ROWS, type Kept } from './heart-pieces.js';
import { ITEMS } from './items.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const stateOf = (options: FakeGameOptions) => need(new FakeGame(options).state(), 'no state');
const isMet = (condition: Condition | undefined, options: FakeGameOptions) => {
    const state = stateOf(options);
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(condition, 'no condition'), state, context) === 'met';
};
/* the save's own bits, by the public maps of it: written here apart from the pack's */
const taken = (kept: Kept): FakeGameOptions => {
    if ('area' in kept) return { areas: { [kept.area]: 0x40 } };
    if ('chest' in kept) return { rooms: { [kept.room]: 0x10 } };
    return { rooms: { [kept.room]: kept.onRight ? 0x200 : 0x400 } };
};

/* what the save has of its own cave, where the room is two: the part it lies in, or the wall he bombed */
const SEEN: Readonly<Record<string, number>> = { den: 4, tree: 1, rocks: 1, ridge: 1, graveyard: 0x8000 };
/* and where nothing of it is told from the cave beside it */
const UNTOLD = ['cliff-cave', 'balcony', 'chests'];

describe('the list of heart pieces', () => {
    it('ALTTP-70: has all 24, each ticked by its own bit of the save and no other', () => {
        expect(HEART_PIECES).toHaveLength(24);
        for (const { id, kept } of HEART_PIECES) {
            const ticked = HEART_PIECE_ROWS.filter(row => isMet(row.collectedBy, taken(kept)));
            expect(
                ticked.map(row => row.id),
                id,
            ).toEqual([id]);
            expect(stateOf(taken(kept)).counters?.[FOUND_PIECES], id).toBe(1);
        }
    });

    it('ALTTP-70: counts them in Items, out of 24', () => {
        const all: FakeGameOptions = {
            areas: Object.fromEntries(HEART_PIECES.flatMap(({ kept }) => ('area' in kept ? [[kept.area, 0x40]] : []))),
            rooms: Object.fromEntries(HEART_PIECES.flatMap(({ kept }) => ('room' in kept ? [[kept.room, 0x610]] : []))),
        };
        expect(stateOf(all).counters?.[FOUND_PIECES]).toBe(24);
        expect(stateOf({}).counters?.[FOUND_PIECES]).toBe(0);
        expect(pack.catalogue.counters.find(c => c.id === FOUND_PIECES)?.max).toBe(24);
        expect(pack.catalogue.collectibles[0]?.counter).toBe(FOUND_PIECES);
    });

    it('ALTTP-71: says where one is only once he is there, or has it', () => {
        for (const [i, { id, kept }] of HEART_PIECES.entries()) {
            const { revealWhen } = need(HEART_PIECE_ROWS[i], 'no row');
            expect(isMet(revealWhen, {}), id).toBe(false);
            expect(isMet(revealWhen, taken(kept)), id).toBe(true);
            const there = 'area' in kept ? { area: kept.area } : { rooms: { [kept.room]: SEEN[id] ?? 0xf } };
            expect(isMet(revealWhen, there), id).toBe(!UNTOLD.includes(id));
        }
    });

    it('ALTTP-71: the cave beside it, which is the other half of the same room, doesn’t name one', () => {
        for (const [id, ownBits] of Object.entries(SEEN)) {
            const { kept, row } = need(
                HEART_PIECES.map((piece, i) => ({ id: piece.id, kept: piece.kept, row: HEART_PIECE_ROWS[i] })).find(
                    p => p.id === id,
                ),
                id,
            );
            const room = 'room' in kept ? kept.room : -1;
            expect(isMet(row?.revealWhen, { rooms: { [room]: 0xf & ~ownBits } }), id).toBe(false);
        }
        for (const id of UNTOLD) {
            const i = HEART_PIECES.findIndex(p => p.id === id);
            const kept = need(HEART_PIECES[i], id).kept;
            const rooms = { ['room' in kept ? kept.room : -1]: 0xf };
            expect(isMet(HEART_PIECE_ROWS[i]?.revealWhen, { rooms }), id).toBe(false);
        }
    });

    it('ALTTP-22: the list has no row of the other world before he has been in it', () => {
        const rowsAt = (options: FakeGameOptions) =>
            HEART_PIECE_ROWS.filter(row => !row.when || isMet(row.when, options)).map(
                row => row.locationId,
            );
        expect(new Set(rowsAt({}))).toEqual(new Set(['light-world']));
        expect(rowsAt({})).toHaveLength(18);
        expect(rowsAt({ save: { 0x3c5: 3 } })).toHaveLength(24);
    });

    it('ALTTP-78: each row is named by its place, not by a number, and each apart from the others', () => {
        const names = HEART_PIECE_ROWS.map(row => row.name);
        expect(new Set(names).size).toBe(HEART_PIECES.length);
        expect(names.filter(name => /\d|heart piece/i.test(name))).toEqual([]);
    });

    it('ALTTP-71: no row names a thing he may not have met', () => {
        const names = ITEMS.map(item => item.label.toLowerCase());
        for (const { id, name, where, needItems } of HEART_PIECE_ROWS) {
            expect(needItems, id).toBeUndefined();
            expect(names.filter(thing => `${name} ${where}`.toLowerCase().includes(thing)), id).toEqual([]);
        }
    });
});
