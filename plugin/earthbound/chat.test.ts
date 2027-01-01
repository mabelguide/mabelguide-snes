import { filterHintGraph, HintGraphSchema, type GameState } from '@mabelguide/sdk';
import { createEvaluationContext, evaluate, findNextStep, resolveNamedConditions } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import hintsFile from '../registry/games/earthbound/hints.json';
import { ALL_GROUPS } from './evidence.js';
import { hintGraph } from './hint-graph.js';
import { HINTS } from './hints.js';
import { nextFlag } from './next.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';
import { FIGHTING } from './source.js';
import { STEPS } from './steps.js';
import { moments } from './story.fixtures.js';

/* What Chat knows, offers and hints at. */

const catalogue = resolveNamedConditions(pack.catalogue);
const stateOf = (set?: (game: FakeGame) => void): GameState => {
    const game = new FakeGame();
    set?.(game);
    return need(game.state(), 'no state');
};
const offered = (state: GameState): string[] => {
    const context = createEvaluationContext(catalogue, state);
    const holds = (c: Parameters<typeof evaluate>[0] | undefined) =>
        c === undefined || evaluate(c, state, context) === 'met';
    return catalogue.chips.filter(c => holds(c.when) && holds(c.revealWhen)).map(c => c.id);
};
const aFight = (foe: number) => (game: FakeGame) => {
    game.state();
    game.fighting(true);
    game.fighter(8, { foe, left: 120, full: 140 });
};

describe('what Chat knows', () => {
    it('EB-80: who is with him, how they are, what they wear and carry, and the money', () => {
        const told = need(pack.describeState, 'says nothing')(
            stateOf(game => {
                game.party(1, 3);
                game.person(1, { level: 5, hp: 40, maxHp: 50, pp: 9, maxPp: 12, things: [18, 88], worn: [1] });
                game.person(3, { level: 7, hp: 60, maxHp: 61, pp: 0, maxPp: 0, things: [90] });
            }),
        );
        expect(told).toContain('Ness: level 5, 40/50 HP, 9/12 PP; wears Tee ball bat; carries 2 of 14 things');
        expect(told).toContain('Jeff: level 7, 60/61 HP, 0/0 PP; carries 1 of 14 things');
        expect(told.join()).not.toMatch(/Paula|Poo|In the fight/);
        expect(told.join()).toMatch(/\$\d+ on hand,\$\d+ in the bank,0 of 177 presents opened/);
        expect(pack.describeState?.({ ...stateOf(), locationId: 'menus' })).toEqual([]);
    });

    it('EB-80: in a fight, who is before him, the HP left, and how one of the story’s is won', () => {
        const told = (foe: number) => pack.describeState?.(stateOf(aFight(foe))).filter(l => l.startsWith('In the fight'));
        expect(told(131)).toEqual([expect.stringMatching(/^In the fight: Frank, 120 of 140 HP left\. Eat to full first/)]);
        expect(told(55)).toEqual([expect.stringMatching(/, 120 of 140 HP left\.$/)]);
    });
});

describe('the questions Chat offers', () => {
    const rich = (game: FakeGame): void => game.person(1, { level: 5, hp: 40, maxHp: 50, pp: 9, maxPp: 12 });

    it('EB-81: each is there only while it fits', () => {
        const calm = offered(stateOf(rich));
        expect(calm).toContain('presents');
        expect(calm).not.toEqual(expect.arrayContaining(['heal']));
        for (const id of ['fight', 'bag-full', 'mend', 'melodies']) expect(calm).not.toContain(id);
        expect(offered(stateOf(aFight(55)))).toEqual(['fight']);
        const hurt = (game: FakeGame): void => game.person(1, { level: 5, hp: 12, maxHp: 50, pp: 9, maxPp: 12 });
        expect(offered(stateOf(hurt))).toContain('heal');
        /* a quarter of what each can have, and no one number */
        const ofMost = (hp: number, maxHp: number) =>
            offered(stateOf(game => game.person(1, { level: 5, hp, maxHp, pp: 9, maxPp: 12 }))).includes('heal');
        expect([ofMost(30, 30), ofMost(8, 30), ofMost(7, 30), ofMost(100, 600)]).toEqual([false, false, true, true]);
        const full = (game: FakeGame): void =>
            game.person(1, { level: 5, hp: 40, maxHp: 50, pp: 9, maxPp: 12, things: new Array<number>(14).fill(88) });
        expect(offered(stateOf(full))).toContain('bag-full');
        /* the melodies once one is heard, and no more once all are */
        expect(offered(stateOf(g => g.mark(182)))).toContain('melodies');
        expect(offered(stateOf(g => g.mark(182, 183, 184, 185, 186, 187, 188, 189)))).not.toContain('melodies');
        const state = stateOf(rich);
        const withMoney = (money: number, bank: number) => offered({ ...state, counters: { ...state.counters, money, bank } });
        expect(withMoney(500, 0)).toContain('better-gear');
        expect(withMoney(10, 900)).toContain('cash');
        expect(withMoney(10, 0)).not.toContain('cash');
        expect(offered({ ...state, locationId: 'menus' })).toEqual([]);
    });

    it('EB-81: what one mends waits for who can', () => {
        const broken = { ...stateOf(), inventory: ['thing_4'] };
        expect(offered(broken)).not.toContain('mend');
        const marks = need(moments().find(m => m.step.id === 'step-lab'), 'no such step').marks;
        const later = stateOf(g => g.mark(...marks));
        expect(offered({ ...later, inventory: ['thing_4'] })).toContain('mend');
        expect(offered({ ...later, inventory: ['thing_88'] })).not.toContain('mend');
    });
});

describe('the hints', () => {
    const graph = HintGraphSchema.parse(hintsFile);
    const answers = (state: GameState, tier: 1 | 2 | 3) =>
        filterHintGraph(graph, state, tier, { shuffled: false, objectives: new Map() });

    it('EB-82: the file is what the hints make, one for each step', async () => {
        await expect(`${JSON.stringify(hintGraph())}\n`).toMatchFileSnapshot('../registry/games/earthbound/hints.json');
        expect(Object.keys(HINTS)).toEqual(STEPS.map(s => s.id));
    });

    it('EB-82: each answers while Next is its step, and no other then, a part more at a time', () => {
        for (const { step, marks } of moments()) {
            const state = stateOf(g => g.mark(...marks));
            const walkthrough = need(catalogue.walkthrough, 'none');
            const next = findNextStep(walkthrough, state, createEvaluationContext(catalogue, state))?.step.id;
            /* what the reader says is next is what the app works out for itself */
            expect(Object.keys(state.flags).filter(f => f.startsWith('next-'))).toEqual([nextFlag(need(next, step.id))]);
            const [nudge, more] = need(HINTS[need(STEPS.find(s => s.id === next), step.id).id], step.id);
            expect(answers(state, 1).map(h => h.availableTiers)).toEqual([{ 1: nudge }]);
            expect(answers(state, 2).map(h => h.availableTiers)).toEqual([{ 1: nudge, 2: more }]);
            expect(answers(state, 3)[0]?.availableTiers[3]).toBe(STEPS.find(s => s.id === next)?.text);
        }
    });

    it('EB-82: what is next goes on with the story, in the midst of a game', () => {
        const game = new FakeGame();
        const nexts = () => Object.keys(need(game.state(), 'no state').flags).filter(f => f.startsWith('next-'));
        const before = nexts();
        game.mark(...need(STEPS[0], 'no steps').over);
        expect([before, nexts()]).toEqual([['next-step-hill'], ['next-step-brother']]);
    });

    it('EB-82: a hint names nobody he may not have met, and says more than the step’s own title', () => {
        for (const [id, parts] of Object.entries(HINTS))
            for (const part of parts) {
                expect(part, id).not.toMatch(/\b(?:Paula|Jeff|Poo|Giygas|Pokey|Porky|Buzz Buzz|Dr\. Andonuts)\b/);
                expect(part, id).not.toBe(STEPS.find(s => s.id === id)?.title);
            }
    });

    it('EB-82: none is said on evidence that isn’t shown', () => {
        const game = new FakeGame(new Set([...ALL_GROUPS].filter(g => g !== 'story' && g !== 'fighters')));
        const flags = Object.keys(game.state()?.flags ?? {});
        expect(flags.filter(f => f.startsWith('next-') || f === FIGHTING)).toEqual([]);
    });
});
