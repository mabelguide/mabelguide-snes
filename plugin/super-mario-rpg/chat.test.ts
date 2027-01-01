import {
    createEvaluationContext,
    evaluate,
    filterHintGraph,
    findNextStep,
    HintGraphSchema,
    resolveNamedConditions,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import hintsFile from '../registry/games/super-mario-rpg/hints.json';
import { BOSSES, leadOf } from './foe-places.js';
import { placeOfStep } from './guide.js';
import { hintGraph } from './hint-graph.js';
import { HINTS } from './hints.js';
import { placeOf, type Mark } from './marks.js';
import { nextFlag } from './next.js';
import { pack } from './pack.js';
import { floorWith, PLACES } from './places.js';
import { FakeGame } from './running.fixtures.js';
import { STANDS } from './shops.js';
import { STEPS, stepWith, type Step } from './steps.js';
import { MAY_SAY, moments, savesWhereNone, stateWith } from './story.fixtures.js';

/* What Chat knows, offers and hints at. */

const catalogue = resolveNamedConditions(pack.catalogue);
const describeState = need(pack.describeState, 'says nothing');
const stateOf = (set?: (game: FakeGame) => void): GameState => {
    const game = new FakeGame();
    set?.(game);
    return need(game.look(), 'no state');
};
/* the story's bytes lie in one piece */
const STORY_AT = 0x403040;
const mark = (game: FakeGame, marks: readonly Mark[]): void => {
    const bytes = new Map<number, number>();
    for (const { index, mask } of marks.map(placeOf)) bytes.set(index, (bytes.get(index) ?? 0) | mask);
    for (const [index, byte] of bytes) game.put(STORY_AT + index, byte);
};
const marksAt = (id: Step['id']): readonly Mark[] =>
    need(
        moments().find(m => m.step.id === id),
        id,
    ).marks;

const offered = (state: GameState): string[] => {
    const context = createEvaluationContext(catalogue, state);
    const holds = (c: Condition | undefined) => c === undefined || evaluate(c, state, context) === 'met';
    return catalogue.chips.filter(c => holds(c.when) && holds(c.revealWhen)).map(c => c.id);
};
const walkingAt = (id: Step['id'], more: Record<string, number> = {}, locationId = placeOfStep(stepWith(id))): GameState => {
    const state = stateWith(marksAt(id));
    return { ...state, locationId, counters: { ...state.counters, ...more } };
};
const against = (foe: number) => (game: FakeGame) => {
    game.foe(0, foe, 12, 20);
    game.fight();
};

describe('what Chat knows', () => {
    it('SMRPG-46: who is with him, how they are and what they wear, and the FP they share', () => {
        const told = describeState(
            stateOf(game => {
                game.party(0, 4);
                game.member(0, { level: 5, hp: 30, maxHp: 41, worn: [5, 255, 255] });
                game.member(4, { level: 4, hp: 20, maxHp: 22 });
            }),
        );
        expect(told).toContainEqual(expect.stringMatching(/^Mario: level 5; 30\/41 HP; wears \w+/));
        expect(told).toContain('Mallow: level 4; 20/22 HP');
        expect(told.join()).toMatch(/\d+\/\d+ FP, shared by all/);
        expect(told.join()).not.toMatch(/Geno|Bowser|Toadstool|In the fight/);
        expect(describeState({ ...stateOf(), locationId: 'menus' })).toEqual([]);
    });

    it('SMRPG-46: in a fight, who is before him and the HP left, and how one of the story’s is won', () => {
        const lines = (foe: number) => describeState(stateOf(against(foe))).filter(l => /fight/.test(l));
        expect(lines(6)).toEqual([expect.stringMatching(/^In the fight: .+, 12 of 20 HP left$/)]);
        for (const boss of BOSSES) {
            const [who, how] = lines(leadOf(boss));
            expect(who, boss.id).toMatch(/12 of 20 HP left$/);
            expect(how, boss.id).toContain(boss.tip);
        }
    });
});

describe('the questions Chat offers', () => {
    it('SMRPG-46: in a fight only the fight is asked about, and a big one has its own', () => {
        expect(offered(stateOf(against(6)))).toEqual(['fight', 'presses']);
        const lead = leadOf(need(BOSSES[0], 'nobody'));
        expect(offered(stateOf(against(lead)))).toEqual(['boss', 'presses']);
        expect(offered({ ...walkingAt('step-maze'), locationId: 'menus' })).toEqual([]);
    });

    it('SMRPG-46: a step where players get stuck has a question of its own, in its place and at no other step', () => {
        const own = STEPS.flatMap(step =>
            PLACES.flatMap(place =>
                offered(walkingAt(step.id, {}, place.id))
                    .filter(id => id.startsWith('at-'))
                    .map(id => [step.id, place.id, id]),
            ),
        );
        expect(own).toEqual([
            ['step-maze', 'forest-maze', 'at-maze'],
            ['step-tower', 'booster-tower', 'at-tower'],
            ['step-chapel', 'marrymore', 'at-chapel'],
            ['step-password', 'sunken-ship', 'at-password'],
            ['step-doors', 'bowsers-keep-inside', 'at-doors'],
        ]);
    });

    it('SMRPG-46: what can be lost is asked about only while something can, and where it is', () => {
        const where = (id: Step['id']) =>
            PLACES.filter(place => offered(walkingAt(id, {}, place.id)).includes('missed')).map(({ id: place }) => place);
        expect(where('step-keep')).toEqual([]);
        expect(where('step-siege')).toEqual(['mushroom-kingdom']);
        expect(where('step-rose-town')).toEqual(['rose-town']);
        /* the wish can be read from before the star until the queen has fallen, and only on the hill */
        for (const id of ['step-star-hill', 'step-true-elder', 'step-throne'] as const) expect(where(id)).toEqual(['star-hill']);
        expect(where('step-volcano')).toEqual([]);
        expect(offered(walkingAt('step-true-elder', {}, 'seaside-town'))).not.toContain('missed');
    });

    it('SMRPG-46: what goes by FP, Frog Coins and the level waits for them', () => {
        const fp = (left: number, most: number) =>
            offered(walkingAt('step-maze', { fp: left, maxFp: most })).includes('fp');
        expect([fp(4, 20), fp(5, 20), fp(0, 5)]).toEqual([true, false, false]);
        const coins = (id: Step['id'], frogCoins: number) =>
            offered(walkingAt(id, { frogCoins })).includes('frog-coins');
        expect([coins('step-maze', 5), coins('step-maze', 4), coins('step-siege', 9)]).toEqual([true, false, false]);
        expect(offered(walkingAt('step-maze'))).not.toContain('bonus');
        expect(offered(stateOf())).toContain('bonus');
    });

    it('SMRPG-46: what is worth buying is asked where somebody sells, while they do', () => {
        const at = (room: number, marks: readonly Mark[], coins = 100) => {
            const state = stateWith(marks);
            const locationId = need(floorWith(room), `${room}`).place.id;
            return offered({ ...state, locationId, counters: { ...state.counters, coins } }).includes('buy');
        };
        const always = need(
            STANDS.find(s => !s.isInn && !s.isOpen),
            'every shop waits',
        );
        expect(at(always.room, [])).toBe(true);
        expect(at(always.room, [], 3)).toBe(false);
        expect(at(16, [])).toBe(false);
    });

    it.each(MAY_SAY)('SMRPG-46: none says %s', word => {
        expect(catalogue.chips.map(c => `${c.label} ${c.prompt}`).join()).not.toMatch(word);
    });
});

describe('the hints', () => {
    const graph = HintGraphSchema.parse(hintsFile);
    const answers = (state: GameState, tier: 1 | 2 | 3) =>
        filterHintGraph(graph, state, tier, { shuffled: false, objectives: new Map() });

    it('SMRPG-47: the file is what the hints make, one for each step', async () => {
        await expect(`${JSON.stringify(hintGraph())}\n`).toMatchFileSnapshot(
            '../registry/games/super-mario-rpg/hints.json',
        );
        expect(Object.keys(HINTS)).toEqual(STEPS.map(s => s.id));
    });

    it('SMRPG-47: each answers while Next is its step, and no other then, a part more at a time', () => {
        for (const { step, marks } of moments()) {
            const state = stateOf(g => mark(g, marks));
            const walkthrough = need(catalogue.walkthrough, 'none');
            const next = findNextStep(walkthrough, state, createEvaluationContext(catalogue, state))?.step.id;
            expect(next).toBe(step.id);
            /* what the reader says is next is what the app works out for itself */
            expect(Object.keys(state.flags).filter(f => f.startsWith('next-'))).toEqual([nextFlag(step.id)]);
            const [nudge, more] = need(HINTS[step.id], step.id);
            expect(answers(state, 1).map(h => h.availableTiers)).toEqual([{ 1: nudge }]);
            expect(answers(state, 2).map(h => h.availableTiers)).toEqual([{ 1: nudge, 2: more }]);
            expect(answers(state, 3)[0]?.availableTiers[3]).toBe(step.text);
        }
    });

    it('SMRPG-47: a nudge names no place, in big letters or small, or the app would keep the whole hint from the AI', () => {
        const named = (text: string) => PLACES.filter(({ name }) => new RegExp(`\\b${name}\\b`, 'i').test(text)).map(({ id }) => id);
        expect(named('The next town is by the sea.')).toEqual(['sea']);
        expect(Object.entries(HINTS).flatMap(([id, [nudge]]) => named(nudge).map(place => [id, place]))).toEqual([]);
    });

    it('SMRPG-47: nobody is told to save where there is no block', () => {
        expect(savesWhereNone('Somebody bars the last one: save before it.', 'mushroom-way')).toHaveLength(1);
        expect(savesWhereNone('Press on. Save before you go down.', 'belome-temple')).toEqual(['Save before you go down.']);
        expect(savesWhereNone('Save on Mario’s Pad first.', 'mushroom-way')).toEqual([]);
        expect(savesWhereNone('Save on Mushroom Way first.', 'marios-pad')).toHaveLength(1);
        const told = STEPS.flatMap(step => {
            const texts = [step.text, ...need(HINTS[step.id], step.id)];
            return texts.filter(text => /\bsave\b/i.test(text)).map(text => ({ step, text }));
        });
        expect(told.length).toBeGreaterThan(5);
        expect(told.flatMap(({ step, text }) => savesWhereNone(text, placeOfStep(step)))).toEqual([]);
    });

    it('SMRPG-47: what is next goes on with the story, in the midst of a game', () => {
        const game = new FakeGame();
        const nexts = () =>
            Object.keys(need(game.look(), 'no state').flags).filter(f => f.startsWith('next-'));
        const before = nexts();
        mark(game, marksAt('step-pad'));
        expect([before, nexts()]).toEqual([['next-step-keep'], ['next-step-pad']]);
    });

    it.each(MAY_SAY)('SMRPG-47: gives nobody away: %s, before %s', (word, may) => {
        const early = STEPS.slice(0, may === null ? undefined : STEPS.findIndex(s => s.id === may));
        expect(early.length).toBeGreaterThan(0);
        expect(early.filter(({ id }) => word.test(need(HINTS[id], id).join(' '))).map(s => s.id)).toEqual([]);
    });
});
