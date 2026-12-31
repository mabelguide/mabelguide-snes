import type { Catalogue, CatalogueMission, Condition, Walkthrough } from '@mabelguide/sdk';
import { HOW_TO_PLAY } from './how-to.js';
import { happened } from './marks.js';
import { CHAPTERS, STEPS, type Step } from './steps.js';

/*
 * The steps as the app's pages, and what the save's marks say of them. A step is behind him too once
 * anything after it is, for a few can be passed by.
 */

/** the sdk takes a chain of names 16 deep at the most: a chapter's end stands for all after it */
const endName = (chapter: number): string => `past-chapter-${chapter + 1}`;
const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;

const marksOf = (steps: readonly Step[]): Condition[] =>
    steps.flatMap(({ over }) => over.map(happened));

export const CONDITIONS: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(({ steps }, chapter): Array<[string, Condition]> => {
        const isLast = chapter === CHAPTERS.length - 1;
        const later = isLast ? [] : [{ ref: endName(chapter) }];
        const rest = CHAPTERS.slice(chapter + 1).flatMap(c => c.steps);
        const end: Array<[string, Condition]> = isLast
            ? []
            : [[endName(chapter), { any: marksOf(rest) }]];
        return [
            ...end,
            ...steps
                .filter(({ over }) => over.length > 0)
                .map((step, i): [string, Condition] => [
                    overName(step),
                    { any: [...marksOf(steps.slice(i)), ...later] },
                ]),
        ];
    }),
);

const doneOf = (step: Step): Condition | undefined =>
    step.over.length === 0 ? undefined : { ref: overName(step) };
/** Holds once he has come to this step: the one before it is over. */
const reached = (step: Step): Condition | undefined => {
    const before = STEPS[STEPS.indexOf(step) - 1];
    return before && doneOf(before);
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
                const told = done ?? reached(step);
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
const FIRST_HEARD = 182;

/** The eight, each with where it is, and the mark from which it can be told of. */
const PLACES: ReadonlyArray<
    readonly [title: string, place: `place-${number}`, from: number, where: string]
> = [
    ['Giant Step', 'place-8', 80, 'Onett: through the shack in the north and up the cave'],
    ['Lilliput Steps', 'place-52', 13, 'Happy Happy Village: a cave at its edge'],
    ['Rainy Circle', 'place-105', 14, 'Winters: a cave south of the dungeon somebody is proud of'],
    ['Milky Well', 'place-53', 71, 'Saturn Valley: the cave beside it'],
    ['Magnet Hill', 'place-32', 687, 'Fourside: under the museum and through the sewers'],
    ['Pink Cloud', 'place-75', 186, 'Dalaam: the cave of the stone rabbits'],
    ['Lumine Hall', 'place-210', 153, 'Beyond the village of the shy, under the lifted stone'],
    ['Fire Spring', 'place-211', 220, 'The Lost Underworld: up the mountain of fire'],
];

const missions: CatalogueMission[] = PLACES.map(([title, place, from, where], i) => ({
    id: `melody-${i + 1}`,
    title: `The melody of ${title}`,
    group: 'side',
    section: SANCTUARIES,
    where,
    detail: 'Beat what guards it, then walk on into the light. The Sound Stone keeps the melody.',
    done: happened(FIRST_HEARD + i),
    revealWhen: { any: [happened(from), happened(FIRST_HEARD + i)] },
    pins: [{ locationId: place, pinId: `sanctuary-${i + 1}` }],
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
