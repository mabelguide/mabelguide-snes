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
import hintsFile from '../registry/games/secret-of-mana/hints.json';
import { GAZETTEER, partOf, placeName } from './gazetteer.js';
import { hintGraph } from './hint-graph.js';
import { HINTS } from './hints.js';
import { INNS, KEEPERS } from './keepers.js';
import { within } from './marks.js';
import { nextFlag, nextFlags } from './next.js';
import { pack } from './pack.js';
import { PEOPLE } from './people.js';
import { FakeGame } from './running.fixtures.js';
import { STEPS, type Step } from './steps.js';
import { moments, stateWith, type Marks } from './story.fixtures.js';

/* What Chat offers and hints at. */

const catalogue = resolveNamedConditions(pack.catalogue);
const marksAt = (id: Step['id']): Marks => need(moments().find(m => m.step.id === id)?.marks, id);
const offered = (state: GameState): string[] => {
    const context = createEvaluationContext(catalogue, state);
    const holds = (c: Condition | undefined) =>
        c === undefined || evaluate(c, state, context) === 'met';
    return catalogue.chips.filter(c => holds(c.when) && holds(c.revealWhen)).map(c => c.id);
};
const standing = (
    step: Step['id'],
    locationId: string,
    { counters = {}, inventory = [] }: Partial<GameState> = {},
): GameState => {
    const state = stateWith(marksAt(step));
    return { ...state, flags: nextFlags(state), locationId, counters, inventory };
};
/* the places where a question is offered at a step, in the places' order */
const where = (chip: string, step: Step['id'], more: Partial<GameState> = {}): string[] =>
    GAZETTEER.filter(({ id }) => offered(standing(step, id, more)).includes(chip)).map(
        ({ id }) => id,
    );

describe('the questions Chat offers', () => {
    it('MANA-89: nothing is asked while nobody can walk', () => {
        const all = {
            counters: { money: 500, hero1_hp: 1, hero1_maxHp: 80 },
            inventory: ['spell-3-1-0'],
        };
        expect(offered(standing('step-seasons', 'menus', all))).toEqual([]);
    });

    it('MANA-89: a step where players get stuck has a question of its own, in its place and at no other step', () => {
        const own = STEPS.flatMap(step =>
            GAZETTEER.flatMap(({ id: place }) =>
                offered(standing(step.id, place))
                    .filter(id => id.startsWith('at-'))
                    .map(id => [step.id, place, id]),
            ),
        );
        expect(own).toEqual([
            ['step-falls', 'underground-cave', 'at-falls'],
            ['step-earth', 'underground-palace', 'at-earth'],
            ['step-seasons', 'upper-land', 'at-seasons'],
            ['step-ship', 'sandship', 'at-ship'],
            ['step-ice', 'frosty-forest', 'at-ice'],
            ['step-ice', 'ice-castle', 'at-ice'],
            ['step-southtown', 'southtown', 'at-southtown'],
            /* what the wings open is done in any order, so this one waits only for its own seed */
            ...['dark', 'gold', 'key', 'light', 'moon'].map(id => [
                `step-${id}`,
                'moon-palace',
                'at-moon',
            ]),
            ['step-gates', 'pure-land', 'at-gates'],
        ]);
    });

    it('MANA-89: what can be lost is asked about only while it can, and where it is', () => {
        const at = STEPS.flatMap(({ id }) => where('missed', id).map(place => [id, place]));
        expect(at).toEqual([
            ['step-rope', 'pandora-castle'],
            ['step-moogles', 'moogle-village'],
            ['step-seasons', 'moogle-village'],
            ['step-matango', 'matango'],
            ['step-invited', 'empire-castle'],
            ['step-throne', 'empire-castle'],
        ]);
    });

    it('MANA-89: what to buy and what to forge is asked where somebody does it, while they do', () => {
        const rich = { counters: { money: 100 } };
        expect(where('buy', 'step-palace', rich)).toContain('nekos');
        expect(where('buy', 'step-palace', rich)).not.toContain('crossroads');
        expect(where('buy', 'step-palace', { counters: { money: 99 } })).toEqual([]);
        /* the cat in the Navel is gone once they have been to the witch */
        expect(where('buy', 'step-forest', rich)).toContain('gaias-navel');
        expect(where('buy', 'step-witch', rich)).not.toContain('gaias-navel');
        /* the smith has work for them only once he has made the axe */
        expect(where('forge', 'step-axe')).not.toContain('dwarf-village');
        expect(where('forge', 'step-forest')).toContain('dwarf-village');
    });

    it('MANA-89: HP and MP are asked about once little is left of much', () => {
        const isAsked = (
            chip: string,
            counters: Record<string, number>,
            inventory: string[] = [],
        ) =>
            offered(standing('step-lava', 'dwarf-village', { counters, inventory })).includes(chip);
        expect(isAsked('hurt', { hero1_hp: 15, hero1_maxHp: 50 })).toBe(true);
        expect(isAsked('hurt', { hero1_hp: 16, hero1_maxHp: 50 })).toBe(false);
        expect(isAsked('hurt', { hero1_hp: 15, hero1_maxHp: 49 })).toBe(false);
        expect(
            isAsked('hurt', { hero1_hp: 300, hero1_maxHp: 300, hero3_hp: 60, hero3_maxHp: 210 }),
        ).toBe(true);
        const magic = ['spell-2-1-0'];
        expect(isAsked('mp', { hero2_mp: 3, hero2_maxMp: 6 }, magic)).toBe(true);
        expect(isAsked('mp', { hero2_mp: 4, hero2_maxMp: 6 }, magic)).toBe(false);
        expect(isAsked('mp', { hero2_mp: 3, hero2_maxMp: 6 })).toBe(false);
        expect([isAsked('magic', {}, magic), isAsked('magic', {})]).toEqual([true, false]);
    });

    it('MANA-89: enemies are asked about where there are some, and where to fly while there is a choice', () => {
        const foes = where('enemies', 'step-palace');
        expect(foes).toContain('potos-field');
        for (const calm of ['potos', 'nekos', 'kakkara', 'gold-city'])
            expect(foes).not.toContain(calm);
        const flying = STEPS.filter(({ id }) => offered(standing(id, 'world')).includes('fly'));
        expect(flying.map(({ id }) => id)).toEqual(STEPS.filter(s => s.isFree).map(s => s.id));
    });

    it('MANA-89: none of them says a name of the story', () => {
        const text = catalogue.chips.map(c => `${c.label} ${c.prompt}`).join('\n');
        for (const { name, since } of PEOPLE)
            if (name && since) expect(text, name).not.toMatch(new RegExp(`\\b${name}\\b`));
        expect(GAZETTEER.filter(({ name }) => text.includes(name)).map(({ id }) => id)).toEqual([]);
    });
});

describe('the hints', () => {
    const graph = HintGraphSchema.parse(hintsFile);
    const answers = (state: GameState, tier: 1 | 2 | 3) =>
        filterHintGraph(graph, state, tier, { shuffled: false, objectives: new Map() });

    it('MANA-90: the file is what the hints make, one for each step', async () => {
        await expect(`${JSON.stringify(hintGraph())}\n`).toMatchFileSnapshot(
            '../registry/games/secret-of-mana/hints.json',
        );
        expect(Object.keys(HINTS)).toEqual(STEPS.map(s => s.id));
    });

    it('MANA-90: each answers while Next is its step, and no other then, a part more at a time', () => {
        for (const { step, marks } of moments()) {
            const game = new FakeGame();
            for (const [mark, value] of marks) game.mark(mark, value);
            const state = need(game.look(), 'no state');
            const walkthrough = need(catalogue.walkthrough, 'none');
            const next = findNextStep(
                walkthrough,
                state,
                createEvaluationContext(catalogue, state),
            );
            expect(next?.step.id).toBe(step.id);
            /* what the reader says is next is what the app works out for itself */
            expect(Object.keys(state.flags)).toEqual([nextFlag(step.id)]);
            const [nudge, more] = need(HINTS[step.id], step.id);
            expect(answers(state, 1).map(h => h.availableTiers)).toEqual([{ 1: nudge }]);
            expect(answers(state, 2).map(h => h.availableTiers)).toEqual([{ 1: nudge, 2: more }]);
            expect(answers(state, 3)[0]?.availableTiers[3]).toBe(step.text);
        }
    });

    it('MANA-90: what is next goes on with the story, in the midst of a game', () => {
        const game = new FakeGame();
        const before = Object.keys(need(game.look(), 'no state').flags);
        game.mark(0x10, 1);
        const then = Object.keys(need(game.look(), 'no state').flags);
        expect([before, then]).toEqual([['next-step-sword'], ['next-step-home']]);
    });

    it('MANA-90: a nudge names no place, in big letters or small, or the app would keep the whole hint from the AI', () => {
        const named = (text: string) =>
            GAZETTEER.filter(({ name }) => text.toLowerCase().includes(name.toLowerCase()));
        expect(named('over the sea of stars').map(({ id }) => id)).toEqual(['sea-of-stars']);
        const told = Object.entries(HINTS).flatMap(([id, [nudge]]) =>
            named(nudge).map(place => [id, place.id]),
        );
        expect(told).toEqual([]);
    });

    it('MANA-90: nobody is told to save where nobody saves', () => {
        const nameAt = (map: number) => placeName(need(partOf(map), `${map}`).place) ?? '';
        const saves = [
            ...INNS.map(({ map }) => `inn in ${nameAt(map)}`),
            ...KEEPERS.filter(({ saves: does }) => does).map(
                ({ map }) => `cat in the ${nameAt(map)}`,
            ),
        ];
        const told = Object.entries(HINTS)
            .filter(([, parts]) => /\bsave/i.test(parts.join(' ')))
            .map(([id, parts]) => [id, saves.filter(one => parts.join(' ').includes(one))]);
        expect(told).toEqual([
            ['step-return', ['inn in Pandora']],
            ['step-invited', ['inn in Northtown']],
            /* it is offered on the way: `cartridge.test.ts` */
            ['step-gates', []],
        ]);
    });

    it('MANA-90: gives nobody away before the story has told their name', () => {
        for (const { step, marks } of moments()) {
            const text = need(HINTS[step.id], step.id).join(' ');
            for (const { name, since } of PEOPLE)
                if (name && since && evaluate(within(since), stateWith(marks)) !== 'met')
                    expect(text, step.id).not.toMatch(new RegExp(`\\b${name}\\b`));
            expect(text, step.id).not.toMatch(/['"—]|--|\b(dragon|dies?|dead)\b/i);
        }
    });
});
