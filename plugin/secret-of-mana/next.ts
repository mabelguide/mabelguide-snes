import { findNextStep, type GameState, type Walkthrough } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { CONDITIONS, GUIDE } from './guide.js';

/* Which step is next, said as a flag for the chat's hints and questions: the app's own answer for the same marks. */

export const nextFlag = (step: string): string => `next-${step}`;

const { chapters } = need(GUIDE.walkthrough, 'there is no walkthrough');
/* a step asks by the guide's name for when it is over. The app fills that in for itself; here it is done once. */
const WALKTHROUGH: Walkthrough = {
    chapters: chapters.map(chapter => ({
        ...chapter,
        steps: chapter.steps.map(step =>
            step.done && 'ref' in step.done
                ? {
                      ...step,
                      done: need(CONDITIONS[step.done.ref], `no condition ${step.done.ref}`),
                  }
                : step,
        ),
    })),
};

/** None once nothing is left. */
export function nextFlags(state: GameState): Record<string, boolean> {
    const next = findNextStep(WALKTHROUGH, state, { shared: new Map() });
    return next ? { [nextFlag(next.step.id)]: true } : {};
}
