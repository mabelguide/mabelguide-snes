import { findNextStep, type Condition, type GameState, type Walkthrough } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { GUIDE } from './guide.js';

/* Which step is next, said as a flag for the chat's hints (hint-graph.ts): the app's own answer for the same marks. */

export const nextFlag = (step: string): string => `next-${step}`;

/* The steps ask by the guide's names for what has happened. The app fills those in for itself; each is filled in once
 * here, and shared, so a look reads it once. */
const filledIn = new Map<string, Condition>();
function named(name: string): Condition {
    const known = filledIn.get(name);
    if (known) return known;
    const condition = filled(need(GUIDE.conditions?.[name], `no condition ${name}`));
    filledIn.set(name, condition);
    return condition;
}
function filled(condition: Condition): Condition {
    if ('ref' in condition) return named(condition.ref);
    if ('all' in condition) return { all: condition.all.map(filled) };
    if ('any' in condition) return { any: condition.any.map(filled) };
    if ('not' in condition) return { not: filled(condition.not) };
    return condition;
}

const { chapters } = need(GUIDE.walkthrough, 'there is no walkthrough');
const WALKTHROUGH: Walkthrough = {
    chapters: chapters.map(chapter => ({
        ...chapter,
        steps: chapter.steps.map(step => (step.done ? { ...step, done: filled(step.done) } : step)),
    })),
};

/** None once nothing is left. */
export function nextFlags(state: GameState): Record<string, boolean> {
    const next = findNextStep(WALKTHROUGH, state, { shared: new Map() });
    return next ? { [nextFlag(next.step.id)]: true } : {};
}
