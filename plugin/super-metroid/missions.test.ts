import { createEvaluationContext, evaluate, layoutCounterIds, layoutSlotViews, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES } from './foes.js';
import { GEAR, ITEM_LAYOUTS, offCounter } from './items.js';
import { MISSION_SECTIONS, MISSIONS, OPTIONAL_BOSSES } from './missions.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';
import { WALKTHROUGH } from './walkthrough.js';

const stateOf = (options: FakeGameOptions): GameState =>
    need(new FakeGame(options).state(), 'no state');
const mission = (id: string) => need(MISSIONS.find(m => m.id === id), `no ${id}`);
const isDone = (id: string, options: FakeGameOptions) =>
    evaluate(mission(id).done, stateOf(options)) === 'met';
const isTold = (id: string, options: FakeGameOptions) =>
    evaluate(need(mission(id).revealWhen, 'always told'), stateOf(options)) === 'met';

describe('what she can leave out', () => {
    /* each area's own byte of who is beaten, and the bit in it */
    it.each([
        ['spore-spawn', 1, 2],
        ['crocomire', 2, 2],
        ['botwoon', 4, 2],
        ['golden-torizo', 2, 4],
    ])('SMETROID-51: %s ticks from the save, and is named once met', (id, area, bit) => {
        const fight = `fight-${id}`;
        const { room, name } = need(BOSSES.find(b => b.id === id), id);
        expect(mission(fight).title).toBe(name);
        const others = Object.fromEntries(
            [0, 1, 2, 3, 4, 5].map(n => [0xd828 + n, n === area ? 0xff & ~bit : 0xff]),
        );
        expect(isDone(fight, { bytes: others })).toBe(false);
        expect(isDone(fight, { bytes: { [0xd828 + area]: bit } })).toBe(true);
        expect(isTold(fight, { bytes: others })).toBe(false);
        expect(isTold(fight, { area: room.area, room: room.id })).toBe(true);
    });

    it('SMETROID-51: those four are all, and the heading waits for the first of them', () => {
        expect(OPTIONAL_BOSSES.map(id => `fight-${id}`)).toEqual(
            MISSIONS.filter(m => m.id.startsWith('fight-')).map(m => m.id),
        );
        const heading = need(MISSION_SECTIONS[0]?.revealWhen, 'always there');
        expect(evaluate(heading, stateOf({}))).not.toBe('met');
        expect(evaluate(heading, stateOf({ bytes: { [0xd82a]: 2 } }))).toBe('met');
    });
});

/* everything the ending counts, as a save with all of it has it */
const ALL = {
    0x9a4: 0xf32f,
    0x9a8: 0x100f,
    0x9c4: 1499,
    0x9c8: 230,
    0x9cc: 50,
    0x9d0: 50,
    0x9d4: 400,
};

describe('what the game counts of itself', () => {
    it('SMETROID-53: how much she has found is counted as the ending counts it', () => {
        const percent = (words: Record<number, number>) =>
            stateOf({ words }).counters?.['itemPercent'];
        expect(percent({})).toBe(0);
        expect(percent(ALL)).toBe(100);
        /* one of each kind less is one less */
        for (const [at, less] of [
            [0x9c4, 1399],
            [0x9c8, 225],
            [0x9cc, 45],
            [0x9d0, 45],
            [0x9d4, 300],
            [0x9a4, 0xf32e],
            [0x9a8, 0x100e],
        ] as const)
            expect([at, percent({ ...ALL, [at]: less })]).toEqual([at, 99]);
        expect(isDone('find-everything', { words: ALL })).toBe(true);
        expect(isDone('find-everything', { words: { ...ALL, 0x9d4: 300 } })).toBe(false);
        expect(isTold('find-everything', { area: 6, room: 0xdf45 })).toBe(false);
    });

    it('SMETROID-53: her friends are spoken of on the way out, and away once the game says so', () => {
        const running = { bytes: { [0xd821]: 0x40 } };
        expect(isTold('friends', {})).toBe(false);
        expect(isTold('friends', running)).toBe(true);
        expect(isDone('friends', running)).toBe(false);
        expect(isDone('friends', { bytes: { [0xd821]: 0xc0 } })).toBe(true);
    });
});

describe('what of it is switched on', () => {
    /* the grids' slots and the row's cards, as the app picks them */
    const shown = (options: FakeGameOptions) => {
        const state = stateOf(options);
        return Object.fromEntries(
            ITEM_LAYOUTS.map(layout => [
                layout.id,
                layout.kind === 'slotGrid'
                    ? layoutSlotViews(layout, state, createEvaluationContext(pack.catalogue, state)).map(slot => slot.id)
                    : layoutCounterIds(layout, state),
            ]),
        );
    };

    it('SMETROID-56: each thing she has is said to be off when it is, and only then', () => {
        for (const [i, { id, bit }] of GEAR.entries()) {
            const [has, on] = i >= GEAR.length - 5 ? [0x9a8, 0x9a6] : [0x9a4, 0x9a2];
            const worn = shown({ words: { [has]: bit, [on]: bit } });
            const off = shown({ words: { [has]: bit, [on]: 0xffff & ~bit } });
            /* it stays in its own grid either way, where its page and place are */
            expect([id, Object.values(worn).flat()]).toEqual([id, [id]]);
            expect([id, Object.values(off).flat(), off['off']]).toEqual([
                id,
                [id, offCounter(id)],
                [offCounter(id)],
            ]);
        }
    });

    it('SMETROID-56: the last fight’s beam switches the others itself, which isn’t said to be her doing', () => {
        const words = { 0x9a4: 0x0005, 0x9a2: 0x0001, 0x9a8: 0x100f, 0x9a6: 0x1009 };
        const row = (more: Record<number, number>) => shown({ words: { ...words, ...more } })['off'];
        expect(row({})).toEqual(['off_morph_ball', 'off_ice_beam', 'off_spazer']);
        /* the word the game sets with it, before the escape has begun */
        expect(row({ 0xa76: 0xe695 })).toEqual(['off_morph_ball']);
        const told = pack.describeState?.(stateOf({ words: { ...words, 0xa76: 0xe695 } }));
        expect(told).toContain('Switched off: Morph Ball');
    });

    it('SMETROID-56: with nothing off the row is empty, not a “not seen yet”', () => {
        const row = need(ITEM_LAYOUTS.find(l => l.id === 'off'), 'no row');
        expect(evaluate(need(row.revealWhen, 'kept back'), stateOf({}))).toBe('met');
        expect(shown({})['off']).toEqual([]);
    });

    it('SMETROID-56: the questions are told what is off', () => {
        const words = { 0x9a4: 0x0005, 0x9a2: 0x0005, 0x9a8: 0x100f, 0x9a6: 0x100b };
        expect(pack.describeState?.(stateOf({ words }))).toContain('Switched off: Spazer');
        const all = { ...words, 0x9a6: 0x100f };
        expect(pack.describeState?.(stateOf({ words: all })).join()).not.toContain('Switched off');
    });
});

it('SMETROID-54: every step has a picture but the two that are about a place', () => {
    const steps = WALKTHROUGH.chapters.flatMap(c => c.steps);
    expect(steps.filter(s => !s.shows).map(s => s.id)).toEqual(['tube', 'statues']);
    /* a step that comes before her first shot names no one she will meet later */
    expect(steps[0]?.shows).toEqual([{ icon: 'who_hatchling' }]);
});
