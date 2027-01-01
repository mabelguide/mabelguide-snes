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
                expect(
                    holds(done, stateWith([...marks, mark, ...(step.also ?? [])])),
                    `${step.id} ${mark}`,
                ).toBe('met');
        }
    });

    it('EB-40: a step passed by is behind him once a later one is done', () => {
        /* in the same chapter, and chapters on */
        expect(nextOf(stateWith([105]))).toBe('step-park');
        expect(nextOf(stateWith([153]))).toBe('step-lumine');
    });

    it('EB-43: a melody passed by stays to be heard, and is asked for while its chapter lasts', () => {
        const at = (id: string) =>
            need(
                moments().find(m => m.step.id === id),
                id,
            ).marks;
        const unheard = at('step-bus').filter(mark => mark !== 183);
        const lilliput = need(
            drawn.find(s => s.id === 'step-lilliput'),
            'no such step',
        );
        expect(holds(lilliput.done, stateWith(unheard))).toBe('unmet');
        expect(holds(lilliput.revealWhen, stateWith(unheard))).toBe('met');
        expect(nextOf(stateWith(unheard))).toBe('step-lilliput');
        /* alone in the training he can't go back to the snow for the one he flew past */
        const flown = at('step-trial').filter(mark => mark !== 184);
        expect(nextOf(stateWith(flown))).toBe('step-trial');
        /* and the story isn't held up by it for good */
        const melodies = [182, 183, 184, 185, 186, 187];
        for (const id of ['step-park', 'step-ghosts', 'step-mine', 'step-sphinx']) {
            const marks = at(id).filter(mark => !melodies.includes(mark));
            expect(nextOf(stateWith(marks))).toBe(id);
        }
    });

    it('EB-43: one heard before its turn ends no other step', () => {
        for (const id of ['step-lab', 'step-ghosts', 'step-belch', 'step-mine']) {
            const { marks } = need(
                moments().find(m => m.step.id === id),
                id,
            );
            expect(nextOf(stateWith([...marks, 184, 185, 189]))).toBe(id);
        }
    });

    it('EB-43: each of the eight has a step of its own, over by its mark alone', () => {
        const heard = STEPS.filter(s => s.pin?.startsWith('sanctuary-'));
        expect(heard.map(s => [s.pin, s.over]).sort()).toEqual(
            [1, 2, 3, 4, 5, 6, 7, 8].map(n => [`sanctuary-${n}`, [181 + n]]),
        );
    });

    it('EB-41: a step is read out once he is past it, not before', () => {
        for (const { step, marks } of moments()) {
            const { revealWhen } = need(
                drawn.find(s => s.id === step.id),
                step.id,
            );
            const [mark] = step.over;
            if (mark === undefined) {
                /* the last, which nothing ends: once he comes to it */
                expect(holds(revealWhen, stateWith(marks.slice(0, -1)))).toBe('unmet');
                expect(holds(revealWhen, stateWith(marks))).toBe('met');
                continue;
            }
            expect(holds(revealWhen, stateWith(marks)), step.id).toBe('unmet');
            expect(holds(revealWhen, stateWith([...marks, mark])), step.id).toBe('met');
        }
    });

    it('EB-44: what can be lost for good is said while it can still be had', () => {
        const textOf = (id: string) => drawn.find(s => s.id === id)?.text;
        /* those who leave it go with mark 126, which the step's own fight sets */
        expect(textOf('step-stones')).toMatch(/Sword of kings.*try for it first/);
        expect(textOf('step-mind')).toMatch(/presents.*buy.*before.*no way leads back/);
        /* the yes that mark 372 follows is the last he is asked, and the place beyond has no way out */
        expect(textOf('step-distorter')).toMatch(/Before you say yes to it, fill your bags/);
        expect(STEPS.find(s => s.id === 'step-distorter')?.over).toEqual([372]);
        expect(textOf('step-past')).not.toMatch(/bags/);
    });

    it('EB-45: each stop on the way to the last machine is a step with its own place and mark', () => {
        const from = STEPS.findIndex(s => s.id === 'step-mind') + 1;
        expect(STEPS.slice(from, from + 6).map(s => [s.place, s.pin, s.over])).toEqual([
            ['place-50', 'goal-728', [132]],
            ['place-8', 'goal-198', [79]],
            ['place-50', 'goal-728', [134]],
            ['place-50', 'goal-728', [332]],
            ['place-74', 'goal-1270', [372]],
            ['place-2', undefined, [73]],
        ]);
        /* the mark of setting down goes as the next is made */
        const before = need(
            moments().find(m => m.step.id === 'step-past'),
            'no such step',
        ).marks;
        expect(nextOf(stateWith(before.filter(mark => mark !== 332)))).toBe('step-past');
    });

    it('EB-46: the ruby is next until it is paid, though he has sailed', () => {
        const [sea, sands] = ['step-ruby', 'step-sphinx'].map(
            id =>
                need(
                    moments().find(m => m.step.id === id),
                    id,
                ).marks,
        );
        const [paid, read, copied, sailed] = [346, 148, 343, 217];
        const unpaid = need(sands, 'no marks').filter(mark => ![paid, read, copied].includes(mark));
        expect(unpaid).toContain(sailed);
        for (const marks of [unpaid, [...need(sea, 'no marks'), sailed]]) {
            expect(nextOf(stateWith(marks))).toBe('step-ruby');
            expect(nextOf(stateWith([...marks, paid]))).toBe('step-writing');
        }
    });

    it('EB-46: the old writing is next until it is read and its copy had, though he has sailed', () => {
        const at = (id: string) =>
            need(
                moments().find(m => m.step.id === id),
                id,
            ).marks;
        const [sea, sands] = [at('step-writing'), at('step-sphinx')];
        const [read, copied, sailed] = [148, 343, 217];
        const unread = sands.filter(mark => mark !== read && mark !== copied);
        expect(unread).toHaveLength(sands.length - 2);
        /* passed by altogether; his copy taken from the man there, who never asks; and read, with no room for the copy */
        for (const marks of [unread, [...unread, copied], [...unread, read]]) {
            expect(nextOf(stateWith(marks))).toBe('step-writing');
            const { revealWhen } = need(
                drawn.find(s => s.id === 'step-writing'),
                'no such step',
            );
            expect(holds(revealWhen, stateWith(marks))).toBe('met');
        }
        expect(nextOf(stateWith([...unread, read, copied]))).toBe('step-sphinx');
        /* nor does sailing hold him up once he has it, whatever melody is left (EB-43) */
        expect(nextOf(stateWith([...sea, read, copied, sailed]))).toBe('step-sphinx');
        /* with nowhere to put the copy the man gives none, and its mark stays off: so the words say to leave a place */
        expect(
            need(
                drawn.find(s => s.id === 'step-writing'),
                'no such step',
            ).text,
        ).toMatch(/[Ll]eave a free place/);
        /* and none of it matters once the Sphinx has let him by */
        for (const past of [342, 348])
            expect(nextOf(stateWith([...unread, past]))).not.toBe('step-writing');
    });

    it('EB-40: the opening, whose scene has marks of its own, ends no step', () => {
        /* every mark a new game had set from its first scene to the way downstairs */
        for (const marks of [
            [11, 469],
            [11, 469, 477, 532, 749],
            [11, 476, 513, 517, 533, 749],
        ])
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
        /* what waits for the save in the Manual is asked moment by moment in manual.test.ts */
        const always = catalogue.reference.map(s => s.entries.filter(e => !e.revealWhen));
        const told = [walkthrough, catalogue.missions, always].map(p => JSON.stringify(p));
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

    it('EB-94: a melody has two parts, and what guards it is done once it is heard', () => {
        for (const [i, { steps = [] }] of catalogue.missions.entries()) {
            const done = (marks: number[]): string[] =>
                steps.map(s => holds(s.done, stateWith(marks)));
            expect(steps.map(({ label }) => label)).toEqual(['Beat what guards it', 'Hear it']);
            const [beaten, heard] = [190 + i, 182 + i];
            expect([done([]), done([beaten]), done([heard])]).toEqual([
                ['unmet', 'unmet'],
                ['met', 'unmet'],
                ['met', 'met'],
            ]);
        }
    });

    it('EB-42: none is told before the story has come near it', () => {
        const told = (marks: readonly number[]): string[] =>
            catalogue.missions
                .filter(m => holds(m.revealWhen, stateWith(marks)) === 'met')
                .map(m => m.id);
        expect(told([])).toEqual([]);
        const giant = need(
            moments().find(m => m.step.id === 'step-giant'),
            'no such step',
        );
        expect(told(giant.marks)).toEqual(['melody-1']);
        /* each is told by the time its step is next */
        for (const { step, marks } of moments()) {
            const n = /^sanctuary-(\d)$/.exec(step.pin ?? '')?.[1];
            if (n !== undefined) expect(told(marks), step.id).toContain(`melody-${n}`);
        }
        /* the fifth stays told once the telephone, whose mark is 687, is answered */
        expect(told([343])).toEqual(['melody-5']);
        /* and one found early is told, with none before it */
        expect(told([189])).toEqual(['melody-8']);
    });
});
