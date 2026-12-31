import { createEvaluationContext, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { exploredBit } from './addresses.js';
import { howToBeat } from './foes.js';
import { ITEMS } from './items.js';
import { MANUAL, REFERENCE } from './manual.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const isMet = (condition: Condition | undefined, state: GameState) =>
    !condition ||
    evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
const section = (id: string) =>
    need(
        REFERENCE.find(r => r.id === id),
        `no ${id}`,
    );
const named = (id: string, options: FakeGameOptions = {}): string[] => {
    const state = need(new FakeGame(options).state(), 'no state');
    return section(id)
        .entries.filter(e => isMet(e.done ?? e.revealWhen, state))
        .map(e => e.id);
};

describe('the manual', () => {
    it('SMETROID-33: has a page for each of its parts', () => {
        expect(MANUAL.sections.map(s => s.title)).toEqual([
            'Story',
            'How to play',
            'Doors',
            'Moves',
            'Items',
            'Beams',
            'Bosses',
            'Enemies',
        ]);
    });

    it('SMETROID-33: says what each thing she can find is for, once', () => {
        const about = ['worn', 'beams'].flatMap(id => section(id).entries.map(e => e.item));
        expect([...about].sort()).toEqual(ITEMS.map(i => i.id).sort());
        expect(named('worn')).toEqual([]);
        expect(named('worn', { words: { 0x9a4: 0x0005 } })).toEqual([
            'about-varia-suit',
            'about-morph-ball',
        ]);
    });

    it('SMETROID-38: each thing she can find opens its own place on the Map', () => {
        const at = ['worn', 'beams'].flatMap(id => section(id).entries.map(e => e.pinId));
        expect(at.filter(pin => pin === undefined)).toEqual([]);
        expect(new Set(at).size).toBe(ITEMS.length);
    });

    it('SMETROID-34: a boss is told of once she has stood in its room, or has beaten it', () => {
        expect(named('bosses')).toEqual([]);
        expect(named('bosses', { room: 0x9804, at: [25, 6] })).toEqual(['boss-bomb-torizo']);
        /* the square of the ghost's room, on the map of the area she is in */
        const { index, mask } = exploredBit(19, 19);
        expect(named('bosses', { area: 3, room: 0xcc6f, bytes: { [0x7f7 + index]: mask } })).toEqual(
            ['boss-phantoon'],
        );
        /* each area's own bits, whatever else is known */
        const beaten: ReadonlyArray<readonly [number, number, string]> = [
            [0, 4, 'bomb-torizo'],
            [1, 2, 'spore-spawn'],
            [1, 1, 'kraid'],
            [2, 2, 'crocomire'],
            [3, 1, 'phantoon'],
            [4, 2, 'botwoon'],
            [4, 1, 'draygon'],
            [2, 4, 'golden-torizo'],
            [2, 1, 'ridley'],
            [5, 2, 'mother-brain'],
        ];
        for (const [area, bit, id] of beaten)
            expect(named('bosses', { bytes: { [0xd828 + area]: bit } }), id).toEqual([
                `boss-${id}`,
            ]);
        expect(beaten).toHaveLength(section('bosses').entries.length);
    });

    it('SMETROID-40: a boss’s mark says what the manual does of it, and on the station that nobody wins', () => {
        const rooms = [
            0x9804, 0x9dc7, 0xa59f, 0xa98d, 0xcd13, 0xd95e, 0xda60, 0xb283, 0xb32e, 0xdd58,
        ];
        const told = section('bosses').entries.map(e => e.summary);
        expect(rooms.map(howToBeat)).toEqual(told);
        expect(howToBeat(0xe0b5)).toMatch(/Nobody wins/);
        expect(howToBeat(0x91f8)).toBeUndefined();
    });

    it('SMETROID-34: an enemy is told of once she has been where it lives', () => {
        const crateria = named('enemies');
        expect(crateria).toEqual([
            'foe-skree',
            'foe-geemer',
            'foe-ripper',
            'foe-pirates',
            'foe-kihunter',
        ]);
        expect(named('enemies', { area: 5 })).toContain('foe-metroid');
    });

    it('SMETROID-35: the story goes no further than she has', () => {
        const events = (...all: number[]) => {
            const bytes: Record<number, number> = {};
            for (const e of all) bytes[0xd820 + (e >> 3)] = (bytes[0xd820 + (e >> 3)] ?? 0) | (1 << (e & 7));
            return { bytes };
        };
        expect(named('so-far', { area: 6 })).toEqual([]);
        expect(named('so-far')).toEqual(['taken']);
        expect(named('so-far', events(0))).toEqual(['taken', 'awake']);
        expect(named('so-far', events(0, 0x0b))).toEqual(['taken', 'awake', 'tube']);
        expect(named('so-far', events(0, 0x0a, 0x0b))).toEqual(['taken', 'awake', 'tube', 'four']);
        expect(named('so-far', events(0, 0x0a, 0x0b, 0x0e))).toHaveLength(
            section('so-far').entries.length,
        );
    });

    it('SMETROID-35: a move is told of once she can make it', () => {
        expect(named('tricks')).toEqual(['wall-jump']);
        expect(named('tricks', { words: { 0x9a4: 0x3000, 0x9d0: 10 } })).toHaveLength(
            section('tricks').entries.length,
        );
    });
});
