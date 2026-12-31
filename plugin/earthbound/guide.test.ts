import {
    createEvaluationContext,
    evaluate,
    readNext,
    resolveNamedConditions,
    spoilerProblems,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { pack } from './pack.js';
import { PEOPLE } from './save.js';
import { STEPS } from './steps.js';
import { moments, stateWith, TOLD_NAMES } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const walkthrough = need(catalogue.walkthrough, 'no story');
const drawn = walkthrough.chapters.flatMap(c => c.steps);
const holds = (condition: Condition | undefined, state: GameState): string =>
    evaluate(need(condition, 'no condition'), state, createEvaluationContext(catalogue, state));
const nextOf = (state: GameState): string | undefined => {
    const next = readNext(walkthrough, state, createEvaluationContext(catalogue, state));
    return next.kind === 'next' ? next.next.step.id : undefined;
};

describe('the story', () => {
    it('EB-40: each step is next once the one before it is done', () => {
        expect(drawn.map(s => s.id)).toEqual(STEPS.map(s => s.id));
        const all = moments();
        expect(all.length).toBeGreaterThan(50);
        for (const { step, marks } of all) expect(nextOf(stateWith(marks)), step.id).toBe(step.id);
    });

    it('EB-40: any one of a step’s marks ends it, and nothing does the last', () => {
        for (const { step, marks } of moments()) {
            const done = drawn.find(s => s.id === step.id)?.done;
            if (step.over.length === 0) {
                expect([step.id, done]).toEqual(['step-home', undefined]);
                continue;
            }
            expect(holds(done, stateWith(marks)), step.id).toBe('unmet');
            for (const mark of step.over)
                expect(holds(done, stateWith([...marks, mark])), `${step.id} ${mark}`).toBe('met');
        }
    });

    it('EB-40: a step passed by is behind him once a later one is done', () => {
        /* in the same chapter, and chapters on */
        expect(nextOf(stateWith([105]))).toBe('step-park');
        expect(nextOf(stateWith([153]))).toBe('step-lumine');
    });

    it('EB-40: the opening, whose scene has marks of its own, ends no step', () => {
        /* every mark a new game had set from its first scene to the way downstairs */
        for (const marks of [[11, 469], [11, 469, 477, 532, 749], [11, 476, 513, 517, 533, 749]])
            expect(nextOf(stateWith(marks))).toBe('step-hill');
    });

    it.each([
        ['step-hill', [530], 'step-brother'],
        ['step-hill', [30], 'step-brother'],
        ['step-tower', [756], 'step-submarine'],
        ['step-tower', [274], 'step-submarine'],
    ])('EB-40: %s stays done when the game puts another mark for its own: %j', (_, marks, next) => {
        expect(nextOf(stateWith(marks))).toBe(next);
    });

    it('EB-40: no two steps end by the same mark', () => {
        const marks = STEPS.flatMap(s => s.over);
        expect(marks.filter((mark, i) => marks.indexOf(mark) !== i)).toEqual([]);
    });

    it('EB-40: says nothing where the marks aren’t read', () => {
        const { flagSets: _, ...unread } = stateWith();
        const told = drawn.filter(s => s.done && holds(s.done, unread) !== 'unknown');
        expect(told.map(s => s.id)).toEqual([]);
    });

    it('EB-41: is told in a few short words of our own', () => {
        for (const { id, title, text = '' } of drawn) {
            expect(title.length, id).toBeLessThanOrEqual(52);
            expect(title, id).not.toMatch(/[.!?—'"]$/);
            expect(`${title} ${text}`, id).not.toMatch(/['"—]|--/);
            expect(text.split(/[.!?](?: |$)/).filter(Boolean).length, id).toBeLessThanOrEqual(6);
        }
    });

    it.each<[RegExp, before: string | null]>([
        [/\bGiygas\b|\bPokey\b|\bPorky\b|\bMonotoli\b|\bMani Mani\b/i, 'step-maid'],
        [/\bGiygas\b|\bPokey\b|\bdies?\b|\bdead\b|\brobots? of\b/i, null],
        [/\bprince\b/i, 'step-trial'],
        [/\bswamp\b/i, 'step-submarine'],
    ])('EB-41: gives nothing away: %s, before %s', (word, before) => {
        const at = drawn.findIndex(s => s.id === before);
        expect(before === null || at > 0).toBe(true);
        const early = drawn.slice(0, before === null ? undefined : at);
        expect(early.filter(s => word.test(`${s.title} ${s.text}`)).map(s => s.id)).toEqual([]);
    });

    it('EB-41: nothing always drawn tells of what is kept back, nor who can join', () => {
        expect(spoilerProblems(catalogue, { allowedNames: TOLD_NAMES })).toEqual([]);
        const names = new RegExp(`\\b(${PEOPLE.slice(1).join('|')})\\b`);
        const told = [walkthrough, catalogue.missions, catalogue.reference].map(p =>
            JSON.stringify(p),
        );
        expect(told.flatMap(text => names.exec(text)?.[0] ?? [])).toEqual([]);
    });
});

describe('the eight melodies', () => {
    const status = (id: number, marks: number[]): string =>
        holds(catalogue.missions[id - 1]?.done, stateWith(marks));

    it('EB-42: each ticks by its own mark, and has its own pin', () => {
        expect(catalogue.missions).toHaveLength(8);
        for (let i = 1; i <= 8; i++) {
            const ticked = [1, 2, 3, 4, 5, 6, 7, 8].filter(n => status(n, [181 + i]) === 'met');
            expect(ticked).toEqual([i]);
            expect(catalogue.missions[i - 1]?.pins?.[0]?.pinId).toBe(`sanctuary-${i}`);
        }
    });

    it('EB-42: none is told before the story has come near it', () => {
        const told = (marks: readonly number[]): string[] =>
            catalogue.missions
                .filter(m => holds(m.revealWhen, stateWith(marks)) === 'met')
                .map(m => m.id);
        expect(told([])).toEqual([]);
        const giant = need(moments().find(m => m.step.id === 'step-giant'), 'no such step');
        expect(told(giant.marks)).toEqual(['melody-1']);
        /* and one found early is told, with none before it */
        expect(told([189])).toEqual(['melody-8']);
    });
});
