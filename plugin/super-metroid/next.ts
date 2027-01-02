import { findNextStep, type GameState } from '@mabelguide/sdk';
import { WALKTHROUGH } from './walkthrough.js';

/* Which step is next, said as a flag for the chat's hints (hint-graph.ts): the app's own answer for the same save. */

export const nextFlag = (step: string): string => `next-${step}`;

/** None once nothing is left. */
export function nextFlags(state: GameState): Record<string, boolean> {
    const next = findNextStep(WALKTHROUGH, state, { shared: new Map() });
    return next ? { [nextFlag(next.step.id)]: true } : {};
}
