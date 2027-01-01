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

/**
 * What a mark passes through on the way, from that step on: no step ends at these values, and some are higher than
 * the one that will. The cartridge's own orders, by the number of the event.
 */
const PASSES: Readonly<Partial<Record<Step['id'], readonly (readonly [number, number])[]>>> = {
    'step-castle': [[0x90, 1]] /* 516: the seed of water is sealed */,
    'step-rope': [[0x90, 15]] /* 371: it is taken */,
    'step-upper': [[0x90, 1]] /* 1416: and back */,
    'step-desert': [[0x24, 8]] /* 1252: and one more at its end */,
    'step-stove': [[0x93, 14]] /* 718: so is the seed of fire */,
    'step-fire': [[0x93, 15]] /* 1597: and is not back yet */,
    'step-southtown': [[0x34, 14]] /* 1608: the first look at Northtown */,
    'step-invited': [[0x34, 0]] /* 1297: the invitation */,
    'step-thanks': [[0x24, 15]] /* 1330: the king comes to the rescue */,
};

/** Each step as they come to it, with the one before it just done and what the marks pass through by then. */
export function moments(): Moment[] {
    let marks = NONE;
    return STEPS.map(step => {
        marks = new Map([...marks, ...(PASSES[step.id] ?? [])]);
        const moment = { step, marks };
        marks = after(marks, step);
        return moment;
    });
}
