import type { GameState } from '@mabelguide/sdk';
import { placeOf, type Mark } from './marks.js';
import { MEMBERS } from './members.js';
import { STEPS, type Step } from './steps.js';
import { THING_NAMES } from './things.js';

/* A state with only the story's marks in it. */

/** Names a page may say though they are the pack's own things: that no page names a member or an
 * enemy too soon is a test of its own. */
export const TOLD_NAMES: readonly string[] = [...MEMBERS, ...THING_NAMES.values()];

const STORY_BYTES = 0x60;
export const storyOf = (marks: readonly Mark[]): number[] => {
    const bytes = new Array<number>(STORY_BYTES).fill(0);
    for (const mark of marks) {
        const { index, mask } = placeOf(mark);
        bytes[index] = (bytes[index] ?? 0) | mask;
    }
    return bytes;
};

export const stateWith = (marks: readonly Mark[] = []): GameState => ({
    phase: 'in_stage',
    locationId: 'elsewhere',
    position: null,
    objectives: {},
    inventory: [],
    counters: { member0_with: 1 },
    flags: { fighting: false },
    flagSets: { story: storyOf(marks) },
    provenance: { source: 'ram', asOf: 0 },
});

export interface Moment {
    readonly step: Step;
    /** one mark of each step before it */
    readonly marks: readonly Mark[];
}

/** Each step as he comes to it, with the one before it just done. */
export function moments(): Moment[] {
    const marks: Mark[] = [];
    return STEPS.map(step => {
        const moment = { step, marks: [...marks] };
        marks.push(...step.over.slice(0, 1));
        return moment;
    });
}
