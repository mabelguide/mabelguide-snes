import type { Condition } from '@mabelguide/sdk';
import { GAZETTEER, placeName } from './gazetteer.js';
import { within, type Stretch } from './marks.js';
import { reachedWhen } from './reached.js';
import { CHAPTERS, STEPS, type Chapter, type Step } from './steps.js';

/* Where the story has them been, as far as its steps tell. */

const ownEnd = ({ over }: Step): Condition[] => (over ? [within(over)] : []);
export const isOver = (id: Step['id']): Condition[] =>
    STEPS.filter(step => step.id === id).flatMap(ownEnd);
/** A step is behind them by its own mark, or by the one that shuts what was left of its chapter: none for the last. */
export const endsOf = ({ steps }: Chapter, step: Step): Condition[] =>
    [step, ...steps.slice(steps.indexOf(step) + 1).filter(s => s.isShut)].flatMap(ownEnd);

export function both(all: readonly Condition[]): Condition {
    const [only] = all;
    return only && all.length === 1 ? only : { all: [...all] };
}
/** They are in the place, or the story has led them there: by the end of this step, or by this mark. */
export const hasBeen = (place: string, since: Step['id'] | Stretch | null): Condition => ({
    any: [
        { at: place },
        ...(since === null ? [] : typeof since === 'string' ? isOver(since) : [within(since)]),
    ],
});

const NAMES = GAZETTEER.map(({ name }) => name).sort((a, b) => b.length - a.length);
/** Whether a title says the name, and not only as the beginning of a longer one. */
export function isNamedIn(title: string, name: string): boolean {
    const left = NAMES.filter(other => other.length > name.length).reduce(
        (text, other) => text.replaceAll(other, ''),
        title,
    );
    return left.includes(name);
}

/** The step's title is drawn at every spoiler level: it is the next one, or behind them. */
function isTitleDrawn(chapter: Chapter, step: Step): Condition {
    const end = (of: Chapter, one: Step): Condition => ({ any: endsOf(of, one) });
    const isBehind = CHAPTERS.slice(0, CHAPTERS.indexOf(chapter)).flatMap(one =>
        one.steps.slice(-1).map(last => end(one, last)),
    );
    const isNext = [
        ...isBehind,
        ...chapter.steps.slice(0, chapter.steps.indexOf(step)).map(one => end(chapter, one)),
    ];
    return { any: [...endsOf(chapter, step), { all: isNext }] };
}

/**
 * A line that is drawn by its own condition alone may name the place: they are there, the save says that they were,
 * a title they can read names it, or a step behind them was done there.
 */
export function mayName(place: string): Condition {
    const name = placeName(place) ?? place;
    const reached = reachedWhen(place);
    return {
        any: [
            { at: place },
            ...(reached ? [reached] : []),
            ...CHAPTERS.flatMap(chapter =>
                chapter.steps.flatMap(step =>
                    isNamedIn(step.title, name)
                        ? [isTitleDrawn(chapter, step)]
                        : step.place === place
                          ? endsOf(chapter, step)
                          : [],
                ),
            ),
        ],
    };
}
