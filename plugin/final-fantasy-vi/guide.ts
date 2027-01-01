import type { Catalogue, Condition, ReferenceSection, Walkthrough } from '@mabelguide/sdk';
import { happened, isLed } from './flags.js';
import { manualWith, MANUAL_PAGES } from './manual.js';
import { SIDE_QUESTS } from './side-quests.js';
import { APART, CHAPTERS, type Chapter, type Fight, type Step } from './steps.js';
import { waysOver } from './step-marks.js';

/*
 * The guide's words as the app's pages, and what the save's marks say of them. The save keeps no one
 * count of the story, so a step is behind him too once anything after it is: some marks can be
 * passed by, and the game wipes a few.
 */

const nameOf = ({ id }: Chapter): string => id.slice('chapter-'.length);
/* of the three roads only one leads on at a time, and each is behind him by its own mark */
const MAIN = CHAPTERS.filter(({ road }) => road === undefined);
const TOGETHER = MAIN.find(({ id }) => id === 'chapter-together');

/* the last step of a chapter, or of any after it, is done; none for the last, which has no end */
const ended = (chapter: Chapter): Condition[] =>
    chapter.steps.slice(-1).some(({ over }) => over.length > 0)
        ? [{ ref: `ended-${nameOf(chapter)}` }]
        : [];
/** The chapter is behind him: it has ended, or some of the next is done already. */
const past = (chapter: Chapter): Condition[] =>
    ended(chapter).length > 0 ? [{ ref: `past-${nameOf(chapter)}` }] : [];

const CHAPTER_CONDITIONS: Record<string, Condition> = Object.fromEntries(
    MAIN.flatMap((chapter, i): Array<[string, Condition]> => {
        const next = MAIN[i + 1];
        if (!next) return [];
        const last = chapter.steps.slice(-1).flatMap(waysOver);
        return [
            [`ended-${nameOf(chapter)}`, { any: [...last, ...ended(next)] }],
            [
                `past-${nameOf(chapter)}`,
                { any: [...ended(chapter), ...next.steps.flatMap(waysOver)] },
            ],
        ];
    }),
);

const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;
/** The step is behind him; none for one the game never saves. Many ask, so it is written once. */
export const doneOf = (step: Step): Condition | undefined =>
    step.over.length === 0 ? undefined : { ref: overName(step) };
/* listed whole: the sdk takes a chain of 16 names at most, too few to go from step to step */
function waysPast(chapter: Chapter, step: Step): Condition {
    const rest = chapter.steps.slice(chapter.steps.indexOf(step)).flatMap(waysOver);
    const after = chapter.road ? TOGETHER : chapter;
    return { any: [...rest, ...(after ? past(after) : [])] };
}

export const CONDITIONS: Record<string, Condition> = {
    ...CHAPTER_CONDITIONS,
    ...Object.fromEntries(
        CHAPTERS.flatMap(chapter =>
            chapter.steps
                .filter(({ over }) => over.length > 0)
                .map(step => [overName(step), waysPast(chapter, step)] as const),
        ),
    ),
};

/* the road of whoever is being led, or one that is behind him */
const whenOf = ({ road }: Chapter): Condition | undefined =>
    road && {
        all: [
            happened(APART),
            {
                any: [happened(road.finished), ...road.people.map(isLed)],
            },
        ],
    };

/** Holds once he has come to this step: the one before it is over. */
export function reached(chapter: Chapter, step: Step): Condition | undefined {
    const before = chapter.steps[chapter.steps.indexOf(step) - 1];
    if (before) return doneOf(before);
    if (chapter.road) return whenOf(chapter);
    if (chapter.id === 'chapter-together') return happened(APART);
    const last = MAIN[MAIN.indexOf(chapter) - 1];
    return last && past(last)[0];
}

/** The name of: he is on this very step, come to it and not yet past it. */
export const onStep = (id: string): string => `on-${id.slice('step-'.length)}`;
const ON_STEP: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(chapter =>
        chapter.steps.map(step => {
            const [from, done] = [reached(chapter, step), doneOf(step)];
            return [
                onStep(step.id),
                { all: [...(from ? [from] : []), ...(done ? [{ not: done }] : [])] },
            ] as const;
        }),
    ),
);

/** When one of its fights is won: by the game's own mark for it, or once the step is over. */
export function wonOf(chapter: Chapter, step: Step, { won, gone }: Fight): Condition | undefined {
    const over = doneOf(step);
    const from = reached(chapter, step);
    const own: Condition[] = [];
    if (won !== undefined) own.push(happened(won));
    /* it is there from the start, so says nothing until he has come so far */
    if (gone !== undefined && from) own.push({ all: [from, { not: happened(gone) }] });
    return own.length === 0 ? over : { any: [...own, ...(over ? [over] : [])] };
}

/** The mark of the step's fight with this place among them. */
export const fightPin = ({ id }: Pick<Step, 'id'>, i: number): string =>
    `boss-${id.slice('step-'.length)}-${i + 1}`;

/** Which of the step's fights is at the very spot where it ends: one mark is enough for both. */
export function fightAt({
    place,
    spot,
    fights = [],
}: Pick<Step, 'place' | 'spot' | 'fights'>): number | undefined {
    if (!spot) return undefined;
    const i = fights.findIndex(
        f => f.place === place && f.spot?.[0] === spot[0] && f.spot[1] === spot[1],
    );
    return i < 0 ? undefined : i;
}

const pinOf = (step: Step): string | undefined => {
    const fight = fightAt(step);
    return step.pin ?? (fight === undefined ? step.spot && step.id : fightPin(step, fight));
};

const walkthrough: Walkthrough = {
    chapters: CHAPTERS.map(chapter => {
        const { id, title, steps } = chapter;
        const [first] = steps;
        const begun = first && reached(chapter, first);
        const when = whenOf(chapter);
        return {
            id,
            title,
            ...(begun ? { revealWhen: begun } : {}),
            ...(when ? { when } : {}),
            steps: steps.map(step => {
                const done = doneOf(step);
                /* what lies ahead is counted, not read out */
                const told = done ?? reached(chapter, step);
                const pinId = pinOf(step);
                return {
                    id: step.id,
                    title: step.title,
                    text: step.text,
                    locationId: step.place,
                    ...(pinId === undefined ? {} : { pinId }),
                    ...(done ? { done } : {}),
                    ...(told ? { revealWhen: told } : {}),
                };
            }),
        };
    }),
};

/** The story's fights, by the step they are in: who it is can tell, so a line names nobody. */
const fights: ReferenceSection = {
    id: 'story-fights',
    title: 'The Story’s Fights',
    intro: 'In the order you meet them, by what you are doing.',
    defaultOpen: false,
    entries: CHAPTERS.flatMap(chapter =>
        chapter.steps.flatMap(step => {
            if (!step.fights) return [];
            const revealWhen = reached(chapter, step);
            return [
                {
                    id: `fight-${step.id.slice('step-'.length)}`,
                    title: step.title,
                    summary: 'Who is there, and what to know.',
                    notes: step.fights.map(({ name, tip }) => `${name}. ${tip}`),
                    ...(revealWhen ? { revealWhen } : {}),
                },
            ];
        }),
    ),
};

export const GUIDE: Pick<
    Catalogue,
    'conditions' | 'missions' | 'missionSections' | 'walkthrough' | 'reference' | 'manual'
> = {
    conditions: { ...CONDITIONS, ...ON_STEP },
    ...SIDE_QUESTS,
    walkthrough,
    reference: [...MANUAL_PAGES, fights],
    manual: manualWith(fights.id),
};
