import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';
import { SET_IN, visitedWhen } from './visited.js';

const visitedAt = (marks: readonly number[]): string[] =>
    Object.keys(SET_IN).filter(room => {
        const when = visitedWhen(room);
        return when !== undefined && evaluate(when, stateWith({ marks })) === 'met';
    });

/* the room each step adds by its own mark, by hand; a step that isn't here adds none: its mark can be set elsewhere too */
const ADDS: Readonly<Record<string, readonly string[]>> = {
    /* deep in the mine, not in the streets he came through */
    'step-town': ['map-41-27-1'],
    'step-back-door': ['map-20-0-0'],
    'step-stand': ['map-50-33-2'],
    'step-mountain': ['map-96-0-0'],
    'step-hideout': ['map-110-40-35'],
    'step-raft': ['map-114-0-0'],
    'step-river-house': ['map-30-52-24'],
    'step-town-clothes': ['map-83-16-2'],
    'step-town-clock': ['map-84-4-43'],
    'step-town-tunnel': ['map-86-47-25'],
    'step-town-cave': ['map-70-0-0'],
    'step-east-chase': ['map-123-1-22'],
    'step-east-castle': ['map-124-26-24'],
    'step-east-escape': ['map-119-0-0'],
    'step-east-forest': ['map-140-0-0'],
    'step-east-train': ['map-141-0-0'],
    'step-east-current': ['map-187-0-0'],
    'step-cliffs': ['map-22-0-0'],
    'step-tower': ['map-226-70-6'],
    'step-letter': ['map-209-97-5'],
    'step-overture': ['map-237-44-26'],
    'step-aria': ['map-236-0-0'],
    'step-gambler': ['map-7-7-1'],
    'step-lab': ['map-272-2-45'],
    'step-cranes': ['map-240-1-0'],
    'step-return': ['map-218-0-0'],
    /* the base, and the gate he comes to on the way through this step */
    'step-gate': ['map-377-0-2', 'map-391-0-0'],
    'step-capital-again': ['map-250-47-7'],
    'step-fire': ['map-351-39-36'],
    'step-village-again': ['map-341-0-0'],
    'step-fish': ['map-397-83-32'],
    'step-cave-again': ['map-61-21-29'],
    'step-castle-west': ['map-191-7-5'],
    'step-tomb': ['map-301-0-3'],
    'step-three-ways': ['map-354-5-25', 'map-355-57-1'],
};

describe('where he has been, by the save alone', () => {
    it('FFVI-83: the whole list after each step, and nothing before the first', () => {
        expect(Object.keys(ADDS).filter(id => !STEPS.some(step => step.id === id))).toEqual([]);
        const due = new Set<string>();
        for (const { step, marks } of moments()) {
            expect(new Set(visitedAt(marks)), step.id).toEqual(new Set(due));
            for (const room of ADDS[step.id] ?? []) due.add(room);
        }
    });

    it('FFVI-83: a mark tells of one room, and who stands where tells of none', () => {
        const all = Object.entries(SET_IN).flatMap(([room, marks]) => marks.map(mark => ({ room, mark })));
        expect(all.length).toBeGreaterThan(200);
        for (const { room, mark } of all) expect(visitedAt([mark]), String(mark)).toEqual([room]);
        const others = Array.from({ length: 0x700 }, (_, mark) => mark).filter(m => !all.some(({ mark }) => mark === m));
        expect(visitedAt(others)).toEqual([]);
    });

    it('FFVI-83: a room with no mark of its own counts by its chests, and one with neither stays as this device saw it', () => {
        const byChest = visitedWhen('map-59-42-8', [9]);
        expect(byChest && evaluate(byChest, stateWith({ opened: [9] }))).toBe('met');
        expect(byChest && evaluate(byChest, stateWith({ opened: [8] }))).toBe('unmet');
        expect(visitedWhen('map-59-42-8')).toBeUndefined();
    });
});
