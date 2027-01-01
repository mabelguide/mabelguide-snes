import type { Catalogue, Condition, Walkthrough } from '@mabelguide/sdk';
import { lookOfStep } from './looks.js';
import { anyOf } from './marks.js';
import { floorWith } from './places.js';
import { SIDE_QUESTS } from './side-quests.js';
import { CHAPTERS, STEPS, stepWith, type Step } from './steps.js';
import { need } from '../console/need.js';

/*
 * The steps as the app's pages, and what the story's marks say of them. A step is behind him too
 * once anything after it is: the game only goes one way, and a mark missed must not hold Next up.
 */

/** the sdk takes a chain of names 16 deep at the most: a chapter's end stands for all after it */
const endName = (chapter: number): string => `past-chapter-${chapter + 1}`;
const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;
export const goalPin = ({ id }: Step): string => `goal-${id.slice('step-'.length)}`;

const marksOf = (steps: readonly Step[]) => steps.flatMap(({ over }) => over);

export const CONDITIONS: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(({ steps }, chapter): Array<[string, Condition]> => {
        const rest = CHAPTERS.slice(chapter + 1).flatMap(c => c.steps);
        const later = rest.length === 0 ? [] : [{ ref: endName(chapter) }];
        return [
            ...(rest.length === 0
                ? []
                : [[endName(chapter), anyOf(marksOf(rest))] satisfies [string, Condition]]),
            ...steps
                .filter(({ over }) => over.length > 0)
                .map((step): [string, Condition] => {
                    const from = steps.slice(steps.indexOf(step));
                    return [overName(step), { any: [anyOf(marksOf(from)), ...later] }];
                }),
        ];
    }),
);

/** Holds once it is behind him; none for the last, which the game never saves. */
export const isOver = (step: Step): Condition | undefined =>
    step.over.length === 0 ? undefined : { ref: overName(step) };
/** Holds once he has come to this step: the one before it is over. */
export const reached = (step: Step): Condition | undefined => {
    const before = STEPS[STEPS.indexOf(step) - 1];
    return before && isOver(before);
};
/** While he is at this step: come to, and not behind him. */
export function onStep(id: Step['id']): Condition {
    const step = stepWith(id);
    const [begun, done] = [reached(step), isOver(step)];
    return { all: [...(begun ? [begun] : []), ...(done ? [{ not: done }] : [])] };
}
export const placeOfStep = ({ id, room }: Step): string =>
    need(floorWith(room), `${id}: its room is in no place`).place.id;

const walkthrough: Walkthrough = {
    chapters: CHAPTERS.map(({ id, title, steps }) => {
        const [first] = steps;
        const begun = first && reached(first);
        return {
            id,
            title,
            ...(begun ? { revealWhen: begun } : {}),
            steps: steps.map(step => {
                const done = isOver(step);
                /* what lies ahead is counted, not read out */
                const told = done ?? reached(step);
                return {
                    id: step.id,
                    title: step.title,
                    text: step.text,
                    locationId: placeOfStep(step),
                    pinId: goalPin(step),
                    shows: [{ icon: lookOfStep(step) }],
                    ...(done ? { done } : {}),
                    ...(told ? { revealWhen: told } : {}),
                };
            }),
        };
    }),
};

export const GUIDE: Pick<
    Catalogue,
    'conditions' | 'missions' | 'missionSections' | 'walkthrough'
> = {
    conditions: CONDITIONS,
    ...SIDE_QUESTS,
    walkthrough,
};
