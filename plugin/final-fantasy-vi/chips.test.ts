import {
    createEvaluationContext,
    getActiveChips,
    resolveNamedConditions,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { FIRST_ESPERS } from './flags.js';
import { GUESTS, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { MENUS } from './places.js';
import { STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';

const catalogue = resolveNamedConditions(pack.catalogue);
const offered = (state: GameState) =>
    getActiveChips(catalogue, state, { location: 'here' }, createEvaluationContext(catalogue, state));
const labels = (state: GameState): string[] => offered(state).map(c => c.label);

const COUNTERS = { gil: 5000, leaderLevel: 20 };
const at = (step: string, more: Partial<GameState> = {}): GameState => {
    const moment = moments().find(m => m.step.id === `step-${step}`);
    if (!moment) throw new Error(step);
    return { ...stateWith(moment), counters: COUNTERS, ...more };
};
const fighting = (step: string, foe: number): GameState => {
    const state = at(step);
    const foes = new Array<number>(48).fill(0);
    foes[foe >> 3] = 1 << (foe & 7);
    return { ...state, flagSets: { ...state.flagSets, foes } };
};

describe('the questions Chat offers', () => {
    it('FFVI-78: whom he fights is asked of by name, only while that fight is on', () => {
        for (const { id, fights = [] } of STEPS)
            for (const { name, foes = [] } of fights)
                for (const foe of foes) {
                    const step = id.slice('step-'.length);
                    expect(labels(fighting(step, foe)), id).toContain(`How do I beat ${name}?`);
                    expect(labels(at(step)).join(), id).not.toContain('How do I beat');
                }
    });

    it('FFVI-78: a step where players get stuck has a question of its own, and no other step has it', () => {
        const own = new Map<string, string[]>();
        for (const { step, marks, inventory } of moments())
            for (const { id } of offered({ ...stateWith({ marks, inventory }), counters: COUNTERS }))
                if (id.startsWith('at-')) own.set(id, [...(own.get(id) ?? []), step.id.slice(5)]);
        expect(Object.fromEntries(own)).toEqual({
            'at-stand': ['stand'],
            'at-town-clothes': ['town-clothes'],
            'at-aria': ['aria'],
            'at-dinner': ['dinner'],
            'at-fly-up': ['fly-up'],
            'at-edge': ['edge'],
            'at-others': ['others'],
            'at-three-ways': ['three-ways'],
        });
    });

    it('FFVI-78: what goes by the place, the purse and the espers waits for them', () => {
        const shop = 'Is anything in here better than what we wear?';
        expect(labels(at('mountain'))).toEqual(['Are we strong enough to go on?']);
        expect(labels(at('mountain', { locationId: 'map-26-41-2' }))).toContain(shop);
        const poor = labels(at('mountain', { counters: { ...COUNTERS, gil: 300 } }));
        expect(poor).toContain('How do I get GP quickly?');
        const espers = 'Who should wear which esper?';
        const dinner = at('dinner');
        expect(labels(dinner)).not.toContain(espers);
        const marks = [...(moments().find(m => m.step.id === 'step-dinner')?.marks ?? []), FIRST_ESPERS];
        expect(labels({ ...dinner, ...stateWith({ marks }) })).toContain(espers);
        const arena = { locationId: 'map-413-16-0' };
        expect(labels(at('tomb', arena))).not.toContain('Which bet is worth making?');
        expect(labels(at('others', arena))).toContain('Which bet is worth making?');
        expect(labels(at('others', { locationId: MENUS, counters: {} }))).toEqual([
            'Whom should I look for first?',
        ]);
    });

    it('FFVI-78: names nobody who can join', () => {
        const names = new RegExp(
            `\\b(${[...PEOPLE, ...[...GUESTS.values()].map(({ name }) => name)].join('|')})\\b`,
        );
        for (const { label, prompt } of catalogue.chips)
            expect(names.exec(`${label} ${prompt}`)?.[0], label).toBeUndefined();
    });
});
