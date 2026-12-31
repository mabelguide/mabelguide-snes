import type { GameState } from '@mabelguide/sdk';
import { PEOPLE } from './save.js';
import { STEPS, type Step } from './steps.js';
import { THING_NAMES } from './things.js';

/* A state with only the story's marks in it. */

/** Names a page may say though they are the pack's own things and people: neither tells the
 * story. That no page names who can join is a test of its own. */
export const TOLD_NAMES: readonly string[] = [...PEOPLE, ...THING_NAMES];

export const storyOf = (marks: readonly number[]): number[] => {
    const bytes = new Array<number>(128).fill(0);
    for (const mark of marks) {
        const at = (mark - 1) >> 3;
        bytes[at] = (bytes[at] ?? 0) | (1 << ((mark - 1) & 7));
    }
    return bytes;
};

export const stateWith = (marks: readonly number[] = []): GameState => ({
    phase: 'in_stage',
    locationId: 'place-8',
    position: null,
    objectives: {},
    inventory: [],
    counters: {},
    flags: { thingsRead: true },
    flagSets: { story: storyOf(marks) },
    provenance: { source: 'ram', asOf: 0 },
});

export interface Moment {
    readonly step: Step;
    /** one mark of each step before it, and what else it takes */
    readonly marks: readonly number[];
}

/** Each step as he comes to it, with the one before it just done. */
export function moments(): Moment[] {
    const marks: number[] = [];
    return STEPS.map(step => {
        const moment = { step, marks: [...marks] };
        marks.push(...step.over.slice(0, 1), ...(step.also ?? []));
        return moment;
    });
}
