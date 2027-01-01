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
import { partOf, placeName } from './gazetteer.js';
import { INNS, KEEPERS } from './keepers.js';
import { atLeast, SEED_MARKS, storyBytes, within } from './marks.js';
import { pack } from './pack.js';
import { STEPS } from './steps.js';
import { after, moments, stateWith, TOLD_NAMES, type Marks } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const walkthrough = need(catalogue.walkthrough, 'no story');
const drawn = walkthrough.chapters.flatMap(c => c.steps);
const holds = (condition: Condition | undefined, state: GameState): string =>
    evaluate(need(condition, 'no condition'), state, createEvaluationContext(catalogue, state));
const nextOf = (marks: Marks): string | undefined => {
    const state = stateWith(marks);
    const next = readNext(walkthrough, state, createEvaluationContext(catalogue, state));
    return next.kind === 'next' ? next.next.step.id : undefined;
};
const at = (id: string): Marks => need(moments().find(m => m.step.id === id)?.marks, id);
const step = (id: string) =>
    need(
        STEPS.find(s => s.id === id),
        id,
    );
/** what leads into the castle that shuts for good */
const CASTLE = ['number', 'southtown', 'halls', 'news', 'invited', 'cellars'].map(
    id => `step-${id}`,
);
const drawnStep = (id: string) =>
    need(
        drawn.find(s => s.id === id),
        id,
    );

const nameAt = (map: number): string => {
    const { place } = need(partOf(map), `map ${map}`);
    return need(placeName(place), place);
};

describe('a mark of the save', () => {
    it.each([0, 1, 7, 8, 15])('MANA-40: at %i holds for that and all below it', value => {
        const state = stateWith(new Map([[0x10, value]]));
        const met = Array.from({ length: 15 }, (_, i) => i + 1).filter(
            least => evaluate(atLeast(0x10, least), state) === 'met',
        );
        expect(met).toEqual(Array.from({ length: value }, (_, i) => i + 1));
        /* and no other mark's */
        expect(evaluate(atLeast(0x11, 1), state)).toBe('unmet');
    });

    it('MANA-40: can be asked for a stretch, both ends in it', () => {
        const met = (least: number, most: number) =>
            Array.from({ length: 16 }, (_, value) => value).filter(value => {
                const state = stateWith(new Map([[0x93, value]]));
                return evaluate(within({ mark: 0x93, least, most }), state) === 'met';
            });
        expect(met(1, 2)).toEqual([1, 2]);
        expect(met(0, 1)).toEqual([0, 1]);
        expect(met(14, 15)).toEqual([14, 15]);
    });

    it('MANA-40: one that isn’t sent can’t be asked about', () => {
        expect(() => atLeast(0x09, 1)).toThrow(/isn't sent/);
        expect(() => atLeast(0x10, 16)).toThrow(/never 16/);
        expect(storyBytes(() => 0).every((byte, i) => byte === (i % 2 === 0 ? 1 : 0))).toBe(true);
    });
});

describe('the story', () => {
    it('MANA-41: each step is next once the one before it is done', () => {
        expect(drawn.map(s => s.id)).toEqual(STEPS.map(s => s.id));
        const all = moments();
        expect(all.length).toBeGreaterThan(45);
        for (const { step, marks } of all) expect(nextOf(marks), step.id).toBe(step.id);
    });

    it('MANA-41: its own mark ends it, and nothing the game saves ends the last', () => {
        for (const { step, marks } of moments()) {
            const { done } = drawnStep(step.id);
            if (step.over === null) {
                expect([step.id, done]).toEqual(['step-fortress', undefined]);
                continue;
            }
            expect(holds(done, stateWith(marks)), step.id).toBe('unmet');
            expect(holds(done, stateWith(after(marks, step))), step.id).toBe('met');
        }
    });

    it('MANA-41: an end one can have early says nothing of the steps in front of it', () => {
        /* asked of every end, for nearly all can be had with some step before them still to do */
        const isDone = (id: string, marks: Marks) =>
            holds(drawnStep(id).done, stateWith(marks)) === 'met';
        const lastOf = (id: string) =>
            need(
                walkthrough.chapters
                    .find(c => c.steps.some(s => s.id === id))
                    ?.steps.filter(s => s.done)
                    .at(-1),
                id,
            );
        let asked = 0;
        for (const [i, had] of STEPS.entries()) {
            if (had.over === null) continue;
            for (const { step, marks } of moments().slice(0, i)) {
                const early = after(marks, had);
                expect(isDone(had.id, early)).toBe(true);
                /* one mark can count for several steps, and the app takes a chapter to be behind
                 * them with its last (below) */
                const isShut = CASTLE.includes(step.id) && had.id === 'step-throne';
                const isPassed = step.over?.mark === had.over.mark || isShut;
                expect(isDone(step.id, early), `${had.id} at ${step.id}`).toBe(isPassed);
                if (isPassed || isDone(lastOf(step.id).id, early)) continue;
                expect(nextOf(early), `${had.id} at ${step.id}`).toBe(step.id);
                asked++;
            }
        }
        expect(asked).toBeGreaterThan(900);
    });

    it('MANA-41: a chapter ends with a step one can’t have before what the story needs of it', () => {
        /* found by walking every map with each step's own mark held off (README.md) */
        expect(walkthrough.chapters.map(c => c.steps.at(-1)?.id)).toEqual([
            'step-palace',
            'step-falls',
            'step-return',
            'step-cave',
            'step-fire',
            'step-thanks',
            'step-sage',
            'step-round',
            'step-fortress',
        ]);
        /* the lady of the castle can be met before the queen, and that says nothing of the queen */
        expect(nextOf(after(at('step-castle'), step('step-witch')))).toBe('step-castle');
        expect(nextOf(after(at('step-navel'), step('step-witch')))).toBe('step-navel');
    });

    it('MANA-41: the steps that led into a place that has shut are behind them', () => {
        expect(STEPS.filter(s => s.isShut).map(s => s.id)).toEqual(['step-throne']);
        for (const id of CASTLE) {
            const marks = after(at(id), step('step-throne'));
            expect(nextOf(marks), id).toBe('step-thanks');
        }
        /* and nothing before them is */
        const early = after(at('step-fire'), step('step-throne'));
        expect(nextOf(early)).toBe('step-fire');
    });

    it('MANA-42: with the wings, what can be done in any order waits for its own mark', () => {
        const free = STEPS.filter(s => s.isFree);
        expect(free.map(s => s.id)).toHaveLength(6);
        const start = at('step-dark');
        for (const step of free) {
            const marks = after(start, step);
            const done = free.filter(s => holds(drawnStep(s.id).done, stateWith(marks)) === 'met');
            expect(done.map(s => s.id)).toEqual([step.id]);
            expect(nextOf(marks)).toBe(step.id === 'step-dark' ? 'step-gold' : 'step-dark');
            /* and all are told from the start, for any can be the next */
            expect(holds(drawnStep(step.id).revealWhen, stateWith(start))).toBe('met');
        }
        /* once all are done, the sage is next */
        expect(nextOf(free.reduce(after, start))).toBe('step-sage');
    });

    it('MANA-42: a seed that is stolen again is not one that is home', () => {
        const fire = drawnStep('step-fire').done;
        const told = [0, 1, 2, 0xe, 0xf].map(v => holds(fire, stateWith(new Map([[0x93, v]]))));
        expect(told).toEqual(['unmet', 'met', 'met', 'unmet', 'unmet']);
    });

    it('MANA-41: the scene that sets every seed back near the end takes no tick with it', () => {
        /* the marks as that scene's orders leave them, in the last temple */
        const marks = new Map([
            ...at('step-gates'),
            ...SEED_MARKS.map(m => [m, 1] as const),
            [0x46, 8],
        ]);
        const done = drawn.filter(s => s.done && holds(s.done, stateWith(marks)) === 'met');
        expect(done.map(s => s.id)).toEqual(STEPS.filter(s => s.over).map(s => s.id));
        expect(nextOf(marks)).toBe('step-fortress');
    });

    it('MANA-42: the king is home once his mark has come down again', () => {
        const marks = at('step-thanks');
        expect(nextOf(new Map([...marks, [0x24, 15]]))).toBe('step-thanks');
        expect(nextOf(new Map([...marks, [0x24, 10]]))).toBe('step-dark');
    });

    it('MANA-43: a step is read out once they come to it, not before', () => {
        for (const [i, { step }] of moments().entries()) {
            const { revealWhen } = drawnStep(step.id);
            const earlier = moments()[i - 1];
            if (!earlier || step.isFree || earlier.step.isFree) continue;
            expect(holds(revealWhen, stateWith(earlier.marks)), step.id).toBe('unmet');
        }
    });

    it('MANA-44: what can be lost for good is said while it can still be had', () => {
        const textOf = (id: string) => drawnStep(id).text ?? '';
        const [guest, throne] = [textOf('step-invited'), textOf('step-throne')];
        for (const text of [guest, throne]) expect(text).toMatch(/^Nobody gets back into this/);
        expect(guest).toMatch(/but for one chest in the cellars/);
        expect(throne).toMatch(/1000 GP in Cellars 1.*front hall.*two with weapon orbs in Room 1/);
        /* its step ends only once they have left */
        expect(STEPS.find(s => s.id === 'step-throne')?.over).toMatchObject({ mark: 0x35 });
        expect(textOf('step-moogles')).toMatch(/Two chests.*open them now/);
        expect(textOf('step-rope')).toMatch(/open the six chests in the treasury.*now\./);
        expect(textOf('step-matango')).toMatch(/chest.*open it now/);
        expect(textOf('step-elder')).toMatch(/Before you leave the village, open the chest/);
    });

    it('MANA-47: coming to Northtown before the invitation ends no step at the castle', () => {
        const EARLY = 14;
        for (const id of ['step-invited', 'step-cellars']) {
            const { done } = drawnStep(id);
            const at = (value: number) => holds(done, stateWith(new Map([[0x34, value]])));
            expect([at(0), at(EARLY), at(4)], id).toEqual(['unmet', 'unmet', 'met']);
        }
    });

    it('MANA-41: says nothing where the marks aren’t read', () => {
        const unread = { ...stateWith(), flagSets: {} };
        const told = drawn.filter(s => s.done && holds(s.done, unread) !== 'unknown');
        expect(told.map(s => s.id)).toEqual([]);
    });

    it('MANA-43: is told in a few short words of our own', () => {
        for (const { id, title, text = '' } of drawn) {
            expect(title.length, id).toBeLessThanOrEqual(52);
            expect(title, id).not.toMatch(/[.!?—'"]$/);
            expect(`${title} ${text}`, id).not.toMatch(/['"—]|--/);
            expect(text.split(/[.!?](?: |$)/).filter(Boolean).length, id).toBeLessThanOrEqual(6);
        }
    });

    it('MANA-80: a step that says to save says where, and somebody there does save', () => {
        const saves = [
            ...INNS.map(({ map }) => `inn in ${nameAt(map)}`),
            ...KEEPERS.filter(keeper => keeper.saves).map(({ map }) => `cat in the ${nameAt(map)}`),
        ];
        const says = STEPS.filter(({ text }) => /\bsave/i.test(text));
        const where = says.map(({ id, text }) => [
            id,
            saves.filter(one => text.toLowerCase().includes(one.toLowerCase())),
        ]);
        expect(where).toEqual([
            ['step-return', ['inn in Pandora']],
            ['step-ice', ['cat in the Frosty Forest']],
            ['step-invited', ['inn in Northtown']],
            /* it is offered on the way: `cartridge.test.ts` */
            ['step-gates', []],
        ]);
    });

    it('MANA-43: names nobody of the story, and tells no end of it', () => {
        const pages = [walkthrough, catalogue.missions, catalogue.missionSections];
        const told = JSON.stringify(pages);
        const names =
            /\b(Randi|Primm|Purim|Popoi|Luka|Jema|Dyluck|Thanatos|Geshtar|Fanha|Sheex|Vandole|Phanna|Krissie|Elinee|Joch|Truffle|Flammie|Watts|Undine|Gnome|Sylphid|Salamando|Lumina|Shade|Luna|Dryad|dragon|dies?|dead)\b/i;
        expect(names.exec(told)?.[0]).toBeUndefined();
        expect(spoilerProblems(catalogue, { allowedNames: TOLD_NAMES })).toEqual([]);
    });
});

describe('beside the story', () => {
    const told = (marks: Marks): string[] =>
        catalogue.missions
            .filter(m => holds(m.revealWhen, stateWith(marks)) === 'met')
            .map(m => m.id);
    const done = (marks: Marks): string[] =>
        catalogue.missions.filter(m => holds(m.done, stateWith(marks)) === 'met').map(m => m.id);

    it('MANA-45: each seed ticks by its own mark, and only while it is at rest', () => {
        for (const [i, mark] of SEED_MARKS.slice(0, 7).entries()) {
            const sealedId = [1, 2, 3, 4, 6, 5, 7].map(n => `seed-${n}`)[i];
            expect(done(new Map([[mark, 1]]))).toEqual([sealedId]);
            expect(done(new Map([[mark, 0xf]]))).toEqual([]);
        }
        /* nothing can be done to the eighth, so it isn't asked for */
        expect(done(new Map([[0x97, 1]]))).toEqual([]);
    });

    it('MANA-45: none is told before the story has come near it, and each once its step is next', () => {
        expect(told(new Map())).toEqual([]);
        for (const { step, marks } of moments()) {
            const mission = catalogue.missions.find(m => m.pins?.[0]?.pinId === step.pin);
            if (step.pin?.startsWith('seed-') && mission)
                expect(told(marks), step.id).toContain(mission.id);
        }
        expect(told(new Map([[0x96, 1]]))).toEqual(['seed-7']);
    });

    it('MANA-46: a favour goes on by what was given, and by what came of it', () => {
        const [tail, belt] = need(
            catalogue.missions.find(m => m.id === 'favour-tail')?.steps,
            'no steps',
        );
        const status = (value: number) =>
            [tail, belt].map(s => holds(s?.done, stateWith(new Map([[0x29, value]]))));
        expect([0, 1, 2].map(status)).toEqual([
            ['unmet', 'unmet'],
            ['met', 'unmet'],
            ['met', 'met'],
        ]);
        expect(done(new Map([[0x5c, 1]]))).toEqual(['favour-mallet']);
    });
});
