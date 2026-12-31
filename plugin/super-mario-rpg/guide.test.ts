import {
    createEvaluationContext,
    evaluate,
    layoutCounterIds,
    readNext,
    resolveNamedConditions,
    spoilerProblems,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import type { Mark } from './marks.js';
import { memberCounter, withHim } from './members.js';
import { pack } from './pack.js';
import { floorWith, PLACES } from './places.js';
import { FakeGame } from './running.fixtures.js';
import { SIDES, type Side } from './side-quests.js';
import { STEPS, type Step } from './steps.js';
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
const marksAt = (id: Step['id']): readonly Mark[] =>
    need(
        moments().find(m => m.step.id === id),
        id,
    ).marks;

const wordsOf = ({ title, where, needs = '', reward = '', detail }: Side): string =>
    [title, where, needs, reward, detail].join(' ');
/** which step is next when a side quest is first told */
const nextWhenTold = ({ from }: Side): number => STEPS.findIndex(s => s.id === from) + 1;

describe('the story', () => {
    it('SMRPG-19: each step is next once the one before it is done', () => {
        expect(drawn.map(s => s.id)).toEqual(STEPS.map(s => s.id));
        for (const { step, marks } of moments())
            expect(nextOf(stateWith(marks)), step.id).toBe(step.id);
    });

    it('SMRPG-19: any one of a step’s marks ends it, and nothing does the last', () => {
        for (const { step, marks } of moments()) {
            const done = drawn.find(s => s.id === step.id)?.done;
            if (step.over.length === 0) {
                expect([step.id, done]).toEqual(['step-forge', undefined]);
                continue;
            }
            expect(holds(done, stateWith(marks)), step.id).toBe('unmet');
            for (const mark of step.over)
                expect(holds(done, stateWith([...marks, mark])), `${step.id} ${mark}`).toBe('met');
        }
    });

    it('SMRPG-19: a step passed by is behind him once a later one is done', () => {
        /* in the same chapter, and chapters on */
        expect(nextOf(stateWith(['7055.2']))).toBe('step-river');
        expect(nextOf(stateWith(['7059.4']))).toBe('step-managers');
    });

    it('SMRPG-28: what the Chancellor marks all at once ends his own step alone', () => {
        const told: readonly Mark[] = ['7082.0', '7065.5', '7065.6', '7065.7', '706D.5'];
        expect(nextOf(stateWith([...marksAt('step-advice'), ...told]))).toBe('step-sewers');
    });

    it('SMRPG-19: no two steps end by the same mark', () => {
        const marks = STEPS.flatMap(s => s.over);
        expect(new Set(marks).size).toBe(marks.length);
    });

    it('SMRPG-19: says nothing where the marks aren’t read', () => {
        const { flagSets: _, ...unread } = stateWith();
        expect(drawn.filter(s => s.done && holds(s.done, unread) !== 'unknown')).toEqual([]);
    });

    it('SMRPG-20: a step is read out once he is past it, not before', () => {
        for (const { step, marks } of moments()) {
            const { revealWhen } = need(
                drawn.find(s => s.id === step.id),
                step.id,
            );
            const [mark] = step.over;
            const told = mark === undefined ? marks : [...marks, mark];
            expect(holds(revealWhen, stateWith(told.slice(0, -1))), step.id).toBe('unmet');
            expect(holds(revealWhen, stateWith(told)), step.id).toBe('met');
        }
    });

    it('SMRPG-20: is told in a few short words of our own', () => {
        const all = [
            ...drawn.map(({ id, title, text = '' }) => ({ id, title, text })),
            ...SIDES.map(({ id, title, detail }) => ({ id, title, text: detail })),
        ];
        for (const { id, title, text } of all) {
            expect(title.length, id).toBeLessThanOrEqual(52);
            expect(title, id).not.toMatch(/[.!?—'"]$/);
            expect(`${title} ${text}`, id).not.toMatch(/['"—]|--/);
            expect(text.split(/[.!?](?: |$)/).filter(Boolean).length, id).toBeLessThanOrEqual(6);
        }
    });

    /* whom or what he meets, and the first step that may say so: the one after he does */
    it.each<[RegExp, may: Step['id'] | null]>([
        [/\bMallow\b/, 'step-thief'],
        [/\bCroco\b/, 'step-siege'],
        [/\bMack\b|\bBelome\b|\bBowyer\b|\bPunchinello\b/, 'step-cart'],
        [/\bGeno\b/, 'step-mines'],
        [/\bToadstool\b/, 'step-hill'],
        [/\bBowser\b/, 'step-tower'],
        [/\bBooster\b(?! (?:Pass|Tower|Hill))/, 'step-tower'],
        [/\bYaridovich\b/, 'step-shed'],
        [/\bNimbus Land\b/, 'step-statue-maker'],
        [/\bprince\b|\bValentina\b|\bDodo\b|\bAxem/i, null],
        [/\bfactory\b/i, 'step-clerk'],
        [/\bSmithy\b|\bExor\b|\bCulex\b|\bJinx\b/, null],
    ])('SMRPG-20: gives nobody away: %s, before %s', (word, may) => {
        const at = drawn.findIndex(s => s.id === may);
        expect(may === null || at > 0).toBe(true);
        const early = drawn.slice(0, may === null ? undefined : at);
        expect(early.filter(s => word.test(`${s.title} ${s.text}`)).map(s => s.id)).toEqual([]);
        expect(
            SIDES.filter(s => word.test(wordsOf(s)) && (may === null || nextWhenTold(s) < at)).map(s => s.id),
        ).toEqual([]);
    });

    it('SMRPG-20, SMRPG-21: a side quest names no place the story hasn’t come to', () => {
        const early = SIDES.flatMap(side =>
            PLACES.flatMap(({ id, name }) => {
                const first = STEPS.findIndex(
                    s => floorWith(s.room)?.place.id === id || `${s.title} ${s.text}`.includes(name),
                );
                return wordsOf(side).includes(name) && first > nextWhenTold(side) ? [[side.id, name]] : [];
            }),
        );
        expect(early).toEqual([]);
    });

    it('SMRPG-20: nothing always drawn tells of what is kept back', () => {
        expect(spoilerProblems(catalogue, { allowedNames: TOLD_NAMES })).toEqual([]);
    });
});

describe('the side quests', () => {
    const mission = (id: string) =>
        need(
            catalogue.missions.find(m => m.id === `side-${id}`),
            id,
        );

    it('SMRPG-21: each is told once it can be done, and ticks by its own mark', () => {
        expect(catalogue.missions).toHaveLength(SIDES.length);
        for (const { id, from, done } of SIDES) {
            const before = stateWith(marksAt(from));
            const { revealWhen, done: ticks } = mission(id);
            expect(holds(revealWhen, before), id).toBe('unmet');
            const [mark] = need(
                STEPS.find(s => s.id === from),
                from,
            ).over;
            const open = [...marksAt(from), need(mark, 'its mark')];
            expect(holds(revealWhen, stateWith(open)), id).toBe('met');
            expect(holds(ticks, stateWith(open)), id).toBe('unmet');
            expect(holds(ticks, stateWith([...open, done])), id).toBe('met');
        }
        expect(new Set(SIDES.map(s => s.done)).size).toBe(SIDES.length);
    });

    it('SMRPG-21: says the place first, by its name on the Map', () => {
        for (const { id, where, room } of SIDES)
            expect(where.startsWith(need(floorWith(room), id).place.name), id).toBe(true);
    });

    it('SMRPG-22: one that can be missed for good says so once it is, and no other does', () => {
        const lost = SIDES.filter(s => s.lostWith !== undefined);
        expect(lost.map(s => s.id)).toEqual([
            'guest-room',
            'princess-room',
            'family-house',
            'inn-toad',
            'wish',
        ]);
        for (const { id } of SIDES)
            expect(mission(id).failed === undefined, id).toBe(!lost.some(s => s.id === id));
        /* the castle is freed */
        expect(holds(mission('guest-room').failed, stateWith(marksAt('step-siege')))).toBe('unmet');
        expect(holds(mission('guest-room').failed, stateWith(['7062.1']))).toBe('met');
        /* he was freed before his mother: she gave the present, and nothing marks it */
        expect(holds(mission('family-house').failed, stateWith(['7062.1']))).toBe('met');
        expect(holds(mission('family-house').failed, stateWith(['7062.1', '7082.6']))).toBe('unmet');
        /* the arrows stop */
        expect(holds(mission('inn-toad').failed, stateWith(marksAt('step-maze')))).toBe('unmet');
        expect(holds(mission('inn-toad').failed, stateWith(['7083.6']))).toBe('met');
    });

    it('SMRPG-22: the walkthrough says so too, while they can still be had', () => {
        const textOf = (id: string) => drawn.find(s => s.id === id)?.text;
        expect(textOf('step-siege')).toMatch(/before the throne room.*nobody gives later/);
        expect(textOf('step-rose-town')).toMatch(/only until the arrows stop/);
    });
});

describe('the special moves', () => {
    it('SMRPG-23: a member’s are there once he walks with him, and nobody is named before', () => {
        const moves = need(
            catalogue.reference?.find(s => s.id === 'special-moves'),
            'no moves',
        );
        const alone = stateWith();
        const joined = { ...alone, counters: { ...alone.counters, [withHim(3)]: 1 } };
        const seen = (state: GameState) =>
            moves.entries.filter(e => holds(e.revealWhen, state) === 'met').map(e => e.title);
        expect(seen(alone)).toEqual(['What Mario Can Do']);
        expect(seen(joined)).toEqual(['What Mario Can Do', 'What Geno Can Do']);
        const always = JSON.stringify([moves.title, moves.intro, catalogue.reference?.[0]]);
        expect(always).not.toMatch(/Toadstool|Bowser|Geno|Mallow/);
    });

    it('SMRPG-15: a member’s own list is drawn once he walks with him, by when they join', () => {
        const shown = (game: FakeGame) => {
            const state = need(game.look(), 'no state');
            return catalogue.inventoryLayouts.flatMap(l =>
                l.kind === 'counters' && l.id.startsWith('member-') && layoutCounterIds(l, state).length > 0
                    ? [l.title]
                    : [],
            );
        };
        const game = new FakeGame();
        game.look();
        expect(shown(game)).toEqual(['Mario']);
        game.party(0, 1, 4);
        for (const who of [1, 4]) game.member(who, { level: 3, hp: 5, maxHp: 9 });
        game.look();
        expect(shown(game)).toEqual(['Mario', 'Mallow', 'Toadstool']);
    });

    it('SMRPG-14: the strip says where he is and how he fares', () => {
        const alone = stateWith();
        const at = (hp: number) =>
            pack.ui?.statusStrip?.(
                {
                    ...alone,
                    counters: { [memberCounter(0, 'hp')]: hp, [memberCounter(0, 'maxHp')]: 40 },
                },
                undefined,
            );
        expect(at(40)).toMatchObject({ detail: 'Mario 40/40 HP', tone: 'normal' });
        expect(at(10)).toMatchObject({ detailShort: '10/40 HP', tone: 'warning' });
        expect(pack.ui?.statusStrip?.({ ...alone, locationId: 'menus' }, undefined)).toBeNull();
    });
});
