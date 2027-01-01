import {
    guardNotNull,
    type Catalogue,
    type CatalogueMission,
    type Condition,
    type Walkthrough,
} from '@mabelguide/sdk';
import { happened } from './marks.js';
import { isHeard, isUnguarded, isTold, MELODIES } from './melodies.js';
import { pictureOf } from './goals.js';
import { CHAPTERS, STEPS, type Step } from './steps.js';

/*
 * The steps as the app's pages, and what the save's marks say of them. A step is behind him too once
 * anything after it is, for a few can be passed by. A melody isn't: all eight are needed, so its step
 * is done by its own mark alone. Some can be heard long before their turn, so none says that the
 * steps before it are over. The last step of a chapter waits for one that a later chapter needs.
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
const stepBy = (id: string): Step => {
    const step = STEPS.find(s => s.id === id);
    guardNotNull(step, `no step ${id}`);
    return step;
};
/** Holds once a step is behind him: for what is told only afterwards. */
export const isPast = (id: Step['id']): Condition => ({ ref: overName(stepBy(id)) });
/** The same for a mark on the Map, which can't use the catalogue's names for conditions. */
export const isPastByMarks = (id: Step['id']): Condition => {
    const step = stepBy(id);
    return { any: [...marksOf([step]), ...laterMarks(STEPS.slice(STEPS.indexOf(step) + 1))] };
};
/**
 * The marks of steps that the game's own scripts take back: cartridge.test.ts holds the list. Every
 * other one is there for good, and alone says whether it happened.
 */
export const TAKEN_BACK: ReadonlySet<number> = new Set([
    22, 71, 74, 107, 108, 124, 300, 309, 332, 372, 530, 756,
]);
/**
 * A mark was made once, whether or not the save still has it. Where one that is taken back ends a
 * step, any step after it tells as much.
 */
export function everHappened(mark: number): Condition {
    if (!TAKEN_BACK.has(mark)) return happened(mark);
    const at = STEPS.findIndex(({ over }) => over.includes(mark));
    if (at < 0) return happened(mark);
    return { any: [happened(mark), ...laterMarks(STEPS.slice(at + 1))] };
}
/** All of its own marks, or anything past its chapter. */
const neededDone = (step: Step): Condition => {
    const chapter = CHAPTERS.findIndex(c => c.steps.includes(step));
    const own: Condition = { all: [{ any: marksOf([step]) }, ...(step.also ?? []).map(happened)] };
    return { any: [own, { ref: endName(chapter) }] };
};
const WAITED = new Set<string>(STEPS.flatMap(step => step.waitsFor ?? []));
const doneOf = (step: Step): Condition | undefined => {
    if (isMelody(step)) return { any: marksOf([step]) };
    if (WAITED.has(step.id)) return neededDone(step);
    const over = isOver(step);
    if (!over || !step.waitsFor) return over;
    return { all: [over, ...step.waitsFor.map(id => neededDone(stepBy(id)))] };
};
/** Holds once he has come to this step: the one before it is over. */
const reached = (step: Step): Condition | undefined => {
    const before = STEPS[STEPS.indexOf(step) - 1];
    return before && isOver(before);
};

/** The same by a step's id: for what is told from then on. */
export const isReached = (id: Step['id']): Condition => {
    const since = reached(stepBy(id));
    guardNotNull(since, `${id} is the first step`);
    return since;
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
                    shows: [{ icon: pictureOf(step) }],
                    ...(step.pin === undefined ? {} : { pinId: step.pin }),
                    ...(step.needs ? { needs: step.needs.map(thing => `thing_${thing}`) } : {}),
                    ...(done ? { done } : {}),
                    ...(told ? { revealWhen: told } : {}),
                };
            }),
        };
    }),
};

/* under Side Quests, for the app draws no main missions beside a walkthrough: the heading says they are none */
const SANCTUARIES = 'The Eight Melodies';

const missions: CatalogueMission[] = MELODIES.map((melody, i) => ({
    id: `melody-${i + 1}`,
    title: `The melody of ${melody.title}`,
    group: 'side',
    section: SANCTUARIES,
    where: melody.where,
    detail: 'Walk on into the light and stand still. The Sound Stone keeps the melody.',
    done: isHeard(i),
    steps: [
        { id: `melody-${i + 1}-guard`, label: 'Beat what guards it', done: isUnguarded(i) },
        { id: `melody-${i + 1}-heard`, label: 'Hear it', done: isHeard(i) },
    ],
    revealWhen: isTold(melody, i),
    pins: [{ locationId: melody.place, pinId: `sanctuary-${i + 1}` }],
}));

export const GUIDE: Pick<Catalogue, 'conditions' | 'missions' | 'missionSections' | 'walkthrough'> =
    {
        conditions: CONDITIONS,
        missions,
        missionSections: [
            {
                section: SANCTUARIES,
                note: 'Part of the main story. They are kept here too, so you can see which are still to hear: some can be heard early, and one can be passed by.',
            },
        ],
        walkthrough,
    };
