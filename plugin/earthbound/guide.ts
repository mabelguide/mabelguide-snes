import type { Catalogue, CatalogueMission, Condition, Walkthrough } from '@mabelguide/sdk';
import { HOW_TO_PLAY } from './how-to.js';
import { happened } from './marks.js';
import { isHeard, isTold, MELODIES } from './melodies.js';
import { CHAPTERS, STEPS, type Step } from './steps.js';

/*
 * The steps as the app's pages, and what the save's marks say of them. A step is behind him too once
 * anything after it is, for a few can be passed by. A melody isn't: all eight are needed, so its step
 * is done by its own mark alone. Some can be heard long before their turn, so none says that the
 * steps before it are over.
 */

/** the sdk takes a chain of names 16 deep at the most: a chapter's end stands for all after it */
const endName = (chapter: number): string => `past-chapter-${chapter + 1}`;
const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;

const isMelody = ({ pin }: Step): boolean => pin?.startsWith('sanctuary-') ?? false;

const marksOf = (steps: readonly Step[]): Condition[] =>
    steps.flatMap(({ over }) => over.map(happened));
const laterMarks = (steps: readonly Step[]): Condition[] =>
    marksOf(steps.filter(step => !isMelody(step)));

export const CONDITIONS: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(({ steps }, chapter): Array<[string, Condition]> => {
        const isLast = chapter === CHAPTERS.length - 1;
        const later = isLast ? [] : [{ ref: endName(chapter) }];
        const rest = CHAPTERS.slice(chapter + 1).flatMap(c => c.steps);
        const end: Array<[string, Condition]> = isLast
            ? []
            : [[endName(chapter), { any: laterMarks(rest) }]];
        return [
            ...end,
            ...steps
                .filter(({ over }) => over.length > 0)
                .map((step, i): [string, Condition] => [
                    overName(step),
                    { any: [...marksOf([step]), ...laterMarks(steps.slice(i + 1)), ...later] },
                ]),
        ];
    }),
);

/** Holds once it is behind him, done or passed by. */
const isOver = (step: Step): Condition | undefined =>
    step.over.length === 0 ? undefined : { ref: overName(step) };
const doneOf = (step: Step): Condition | undefined =>
    isMelody(step) ? { any: marksOf([step]) } : isOver(step);
/** Holds once he has come to this step: the one before it is over. */
const reached = (step: Step): Condition | undefined => {
    const before = STEPS[STEPS.indexOf(step) - 1];
    return before && isOver(before);
};

const walkthrough: Walkthrough = {
    chapters: CHAPTERS.map(({ id, title, steps }) => {
        const [first] = steps;
        const begun = first && reached(first);
        return {
            id,
            title,
            ...(begun ? { revealWhen: begun } : {}),
            steps: steps.map(step => {
                const done = doneOf(step);
                /* what lies ahead is counted, not read out */
                const told = isOver(step) ?? reached(step);
                return {
                    id: step.id,
                    title: step.title,
                    text: step.text,
                    locationId: step.place,
                    ...(step.pin === undefined ? {} : { pinId: step.pin }),
                    ...(done ? { done } : {}),
                    ...(told ? { revealWhen: told } : {}),
                };
            }),
        };
    }),
};

const SANCTUARIES = 'Your Sanctuary';

const missions: CatalogueMission[] = MELODIES.map((melody, i) => ({
    id: `melody-${i + 1}`,
    title: `The melody of ${melody.title}`,
    group: 'side',
    section: SANCTUARIES,
    where: melody.where,
    detail: 'Beat what guards it, then walk on into the light. The Sound Stone keeps the melody.',
    done: isHeard(i),
    revealWhen: isTold(melody, i),
    pins: [{ locationId: melody.place, pinId: `sanctuary-${i + 1}` }],
}));

export const GUIDE: Pick<
    Catalogue,
    'conditions' | 'missions' | 'missionSections' | 'walkthrough' | 'reference'
> = {
    conditions: CONDITIONS,
    missions,
    missionSections: [
        { section: SANCTUARIES, note: 'The story needs all of these, in any order.' },
    ],
    walkthrough,
    reference: [HOW_TO_PLAY],
};
