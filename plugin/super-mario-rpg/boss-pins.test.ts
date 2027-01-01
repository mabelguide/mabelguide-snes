import {
    createEvaluationContext,
    evaluate,
    findPinIcon,
    isPinCollected,
    isPinHidden,
    resolveNamedConditions,
    type GameState,
    type PinRef,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { bossesIn, MARKED, nameOfFight, tipAt } from './boss-pins.js';
import { BOSS_FOES, BOSSES, leadOf } from './foe-places.js';
import { FOE_SPRITES } from './around.js';
import { OF_STEP, TAB_ICONS } from './looks.js';
import type { Mark } from './marks.js';
import { pack } from './pack.js';
import { SIDES } from './side-quests.js';
import { STEPS } from './steps.js';
import { MAY_SAY, moments, stateWith } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const rules = catalogue.pinRules;
const pins: PinRef[] = MARKED.flatMap(({ room }) => bossesIn([room])).map(({ pin }) => pin);
const pinOf = (id: string): PinRef => need(pins.find(pin => pin.id === `boss-${id}`), `no ${id}`);
const ruleOf = (id: string) => need(rules.find(r => r.match.ids?.includes(`boss-${id}`)), id);
const marksAt = (step: string): readonly Mark[] => need(moments().find(m => m.step.id === step), step).marks;
const fighting = (marks: readonly Mark[], against: number): GameState => {
    const state = stateWith(marks);
    return { ...state, counters: { ...state.counters, against } };
};
const isNamed = (id: string, state: GameState): boolean =>
    evaluate(need(ruleOf(id).revealWhen, id), state, createEvaluationContext(catalogue, state)) === 'met';
type Look = 'none' | 'unnamed' | 'named' | 'beaten';
const lookOf = (id: string, state: GameState): Look => {
    if (isPinHidden(pinOf(id), rules, state)) return 'none';
    if (isPinCollected(pinOf(id), rules, state)) return 'beaten';
    return isNamed(id, state) ? 'named' : 'unnamed';
};

describe('where the big fights are', () => {
    it('SMRPG-34: each has a mark, but the one that goes on straight from another', () => {
        expect(BOSSES.filter(b => !MARKED.includes(b)).map(({ id }) => id)).toEqual(['sword']);
        expect(new Set(BOSSES.map(({ id }) => id)).size).toBe(BOSSES.length);
        expect(pinOf('roof').label).toBe('Boomer and Exor');
        expect(pinOf('roof')).toMatchObject({ context: expect.stringMatching(/red and blue.*both its eyes/) });
        expect(pinOf('siege')).toMatchObject({ label: 'Mack', category: 'bosses', kind: 'poi' });
    });

    it('SMRPG-34: one whose spot is where Next ends is Next’s mark until he is met, with how he is beaten', () => {
        const at = marksAt('step-siege');
        expect(lookOf('siege', stateWith(at))).toBe('none');
        expect(lookOf('siege', fighting(at, 224))).toBe('named');
        expect(lookOf('siege', stateWith(marksAt('step-advice')))).toBe('beaten');
        /* another scene of the room is no fight’s */
        expect(tipAt({ room: 326 })).toEqual({});
    });

    it('SMRPG-34: Next’s card keeps how he is beaten back until the fight is on', () => {
        const isTold = (goal: { room: number; event?: number | undefined }, state: GameState): boolean => {
            const { context, contextRevealWhen } = tipAt(goal);
            expect(context).toMatch(/\.$/);
            const when = need(contextRevealWhen, `told at once: ${context}`);
            return evaluate(when, state, createEvaluationContext(catalogue, state)) === 'met';
        };
        const siege = { room: 326, event: 373 };
        expect(tipAt(siege).context).toMatch(/thunder/);
        const at = marksAt('step-siege');
        expect(isTold(siege, stateWith(at))).toBe(false);
        expect(isTold(siege, fighting(at, 224))).toBe(true);
        expect(isTold(siege, fighting(at, 246))).toBe(false);
        /* the second of two without a rest between is the same fight */
        expect(isTold({ room: 400, event: 2225 }, fighting(at, 233))).toBe(true);
        const withTip = [...STEPS, ...SIDES].filter(goal => tipAt(goal).context !== undefined);
        expect(withTip.length).toBeGreaterThan(20);
        for (const goal of withTip)
            for (const { marks } of moments())
                expect(isTold(goal, stateWith(marks)), goal.id).toBe(false);
    });

    it('SMRPG-34: one whose end the game keeps no mark of is marked only while he is fought', () => {
        for (const { marks } of moments()) expect(lookOf('chest-pipes', stateWith(marks))).toBe('none');
        expect(lookOf('chest-pipes', fighting(marksAt('step-beanstalk'), 134))).toBe('named');
        expect(MARKED.filter(({ over, mark }) => !over && !mark).map(({ id }) => id)).toEqual([
            'forge',
            'chest-pipes',
        ]);
    });

    it('SMRPG-34: one beside Next’s mark is there without a name from when he can come to it', () => {
        expect(lookOf('curtains', stateWith(marksAt('step-door')))).toBe('none');
        expect(lookOf('curtains', stateWith(marksAt('step-tower')))).toBe('unnamed');
        expect(lookOf('curtains', fighting(marksAt('step-tower'), 246))).toBe('named');
    });

    it('SMRPG-34: one the story never asks for is ticked by his own mark', () => {
        const at = marksAt('step-cliff');
        expect(lookOf('pupil', stateWith(marksAt('step-landlady')))).toBe('none');
        expect([lookOf('pupil', stateWith(at)), lookOf('teacher', stateWith(at))]).toEqual(['unnamed', 'none']);
        const next = stateWith([...at, '708A.2']);
        expect([lookOf('pupil', next), lookOf('teacher', next)]).toEqual(['beaten', 'unnamed']);
        expect(lookOf('teacher', stateWith([...at, '708A.2', '708A.5']))).toBe('beaten');
    });

    it('SMRPG-34: one who can be passed by isn’t marked once he was', () => {
        expect(lookOf('curtains', stateWith(marksAt('step-tower')))).toBe('unnamed');
        expect(lookOf('curtains', stateWith([...marksAt('step-tower'), '7053.4']))).toBe('beaten');
        expect(lookOf('curtains', stateWith(marksAt('step-hill')))).toBe('none');
        expect(lookOf('curtains', stateWith([...marksAt('step-hill'), '7053.4']))).toBe('beaten');
    });

    it('SMRPG-34: none is marked at the start, and none is named, pictured or ticked before he is met', () => {
        for (const { id } of MARKED) {
            expect(lookOf(id, stateWith()), id).toBe('none');
            expect(ruleOf(id).contextRevealWhen, id).toEqual(ruleOf(id).revealWhen);
        }
        for (const { step, marks } of moments())
            for (const boss of MARKED) {
                const at = STEPS.findIndex(({ id }) => id === (boss.over ?? boss.from));
                const isAhead = STEPS.indexOf(step) <= at;
                const look = lookOf(boss.id, stateWith(marks));
                if (isAhead) expect(['none', 'unnamed'], `${boss.id} at ${step.id}`).toContain(look);
                if (STEPS.indexOf(step) < at) expect(look, `${boss.id} at ${step.id}`).toBe('none');
            }
    });

    it('SMRPG-34: each is drawn as the one it is called after, or one of them', () => {
        for (const boss of MARKED) {
            const icon = need(findPinIcon(pinOf(boss.id), rules, stateWith()), boss.id);
            const foe = Number(icon.slice('look-'.length)) - FOE_SPRITES;
            expect(boss.foes, boss.id).toContain(foe);
            if (boss.drawnAs === undefined) expect(foe, boss.id).toBe(leadOf(boss));
        }
    });

    it('SMRPG-34: how he is beaten names nobody before he may be named', () => {
        for (const boss of BOSSES) {
            const at = STEPS.findIndex(({ id }) => id === (boss.over ?? boss.from ?? STEPS.at(-1)?.id));
            for (const [word, may] of MAY_SAY) {
                const first = may === null ? Infinity : STEPS.findIndex(({ id }) => id === may);
                if (at < first) expect(boss.tip, `${boss.id} ${word}`).not.toMatch(word);
            }
            expect(boss.tip, boss.id).not.toContain(nameOfFight(boss));
        }
    });
});

describe('the pictures of the pages', () => {
    const steps = need(catalogue.walkthrough, 'no story').chapters.flatMap(c => c.steps);

    it('SMRPG-35: each step has one, and none gives away whom its words call somebody', () => {
        expect(steps.filter(({ shows }) => shows?.length !== 1)).toEqual([]);
        const fought = steps.flatMap(({ id }) => {
            const foe = need(Object.entries(OF_STEP).find(([step]) => step === id), id)[1] - FOE_SPRITES;
            return BOSS_FOES.has(foe) ? [`${id} ${foe}`] : [];
        });
        /* a cook, the chief, the clock, the pink one, the furnace, the egg, the arms, the bird: the words have them all */
        expect(fought.sort()).toEqual([
            'step-chapel 142',
            'step-chief 74',
            'step-clock 197',
            'step-five 228',
            'step-forge 162',
            'step-nest 135',
            'step-password 209',
            'step-throne 137',
        ]);
    });

    it('SMRPG-35: each of the app’s pages has one of the game’s own', () => {
        expect(pack.theme?.tabIcons).toEqual(TAB_ICONS);
        expect(new Set(Object.values(TAB_ICONS)).size).toBe(5);
    });
});
