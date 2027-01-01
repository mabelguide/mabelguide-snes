import type { Condition } from '@mabelguide/sdk';
import { within } from './marks.js';
import { STEPS, type Step } from './steps.js';

/* Where the story has them been, as far as its steps tell. */

export const isOver = (id: Step['id']): Condition[] =>
    STEPS.filter(step => step.id === id).flatMap(({ over }) => (over ? [within(over)] : []));

export function both(all: readonly Condition[]): Condition {
    const [only] = all;
    return only && all.length === 1 ? only : { all: [...all] };
}
/** They are in the place, or the story has led them there by the end of this step. */
export const hasBeen = (place: string, since: Step['id'] | null): Condition => ({
    any: [{ at: place }, ...(since === null ? [] : isOver(since))],
});
