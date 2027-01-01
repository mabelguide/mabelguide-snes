import type { GameState } from '@mabelguide/sdk';
import { STORY_SET, storyBytes } from './marks.js';
import { HEROES, SPELLS } from './names.js';
import { PEOPLE } from './people.js';
import { STEPS, type Step } from './steps.js';

/** Names a page may say though the pack tells of them only once they are known: what says one waits as long itself, which
 * `manual.test.ts` asks of every page at every moment. The girl and the sprite go by what they are. */
export const TOLD_NAMES: readonly string[] = [
    ...HEROES,
    ...PEOPLE.flatMap(({ name }) => name ?? []),
    ...SPELLS.map(({ label }) => label),
];

/* A state with only the story's marks in it. */

export type Marks = ReadonlyMap<number, number>;
export const NONE: Marks = new Map();

export const stateWith = (marks: Marks = NONE): GameState => ({
    phase: 'in_stage',
    locationId: 'potos',
    position: null,
    objectives: {},
    inventory: [],
    counters: {},
    flags: {},
    flagSets: { [STORY_SET]: storyBytes(mark => marks.get(mark) ?? 0) },
    provenance: { source: 'ram', asOf: 0 },
});

export interface Moment {
    readonly step: Step;
    /** the marks as the steps before it left them */
    readonly marks: Marks;
}

/** The marks with one step more behind them, at the least that ends it. */
export const after = (marks: Marks, { over }: Step): Marks =>
    over === null ? marks : new Map([...marks, [over.mark, over.least]]);

/** Each step as they come to it, with the one before it just done. */
export function moments(): Moment[] {
    let marks = NONE;
    return STEPS.map(step => {
        const moment = { step, marks };
        marks = after(marks, step);
        return moment;
    });
}
