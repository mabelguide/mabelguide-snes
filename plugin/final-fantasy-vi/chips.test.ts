import {
    createEvaluationContext,
    getActiveChips,
    resolveNamedConditions,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { FIRST_ESPERS } from './flags.js';
import { FOE_KEYS } from './foe-names.js';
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
    return against([], { ...stateWith(moment), counters: COUNTERS, ...more });
};
/* the state always says whom he fights, and that it is nobody */
function against(foes: readonly number[], state: GameState): GameState {
    const bytes = new Array<number>(48).fill(0);
    for (const foe of foes) bytes[foe >> 3] = (bytes[foe >> 3] ?? 0) | (1 << (foe & 7));
    return { ...state, flagSets: { ...state.flagSets, foes: bytes } };
}
const fighting = (step: string, ...foes: number[]): GameState => against(foes, at(step));
/* a step with more marks of the game's own set since it began */
const since = (step: string, ...more: number[]): GameState => {
    const marks = moments().find(m => m.step.id === `step-${step}`)?.marks ?? [];
    return against([], { ...stateWith({ marks: [...marks, ...more] }), counters: COUNTERS });
};

describe('the questions Chat offers', () => {
    it('FFVI-78: whom he fights is asked of by name, and nothing else is asked then', () => {
        for (const { id, fights = [] } of STEPS)
            for (const { name, foes = [], called = [[name, foes] as const] } of fights)
                for (const [who, numbers] of called)
                    for (const foe of numbers) {
                        const step = id.slice('step-'.length);
                        expect(labels(fighting(step, foe)), id).toEqual([`How do I beat ${who}?`]);
                        expect(labels(at(step)).join(), id).not.toContain('How do I beat');
                    }
    });

    it('FFVI-78: names nobody who isn’t there yet', () => {
        /* the cartridge’s own name for whoever stands there */
        const isCalled = (foe: number, name: string): void => {
            expect(FOE_KEYS.get(foe)?.name, name).toBe(name);
        };
        isCalled(340, 'Piranha');
        expect(labels(fighting('east-boy', 340))).toEqual([]);
        for (const [step, foe, name] of [
            ['ridge', 259, 'Vargas'],
            ['factory', 265, 'Ifrit'],
            ['fly-up', 360, 'Ultros'],
            ['top', 298, 'Kefka'],
        ] as const) {
            isCalled(foe, name);
            expect(labels(fighting(step, foe)), name).toEqual([`How do I beat ${name}?`]);
        }
        /* these come in midway, and the pack’s own list leaves them out: the names are the cartridge’s */
        for (const [step, foe, name] of [
            ['east-boy', 341, 'Rizopas'],
            ['factory', 264, 'Shiva'],
            ['fly-up', 303, 'Chupon'],
        ] as const)
            expect(labels(fighting(step, foe)), name).toEqual([`How do I beat ${name}?`]);
        expect(labels(fighting('top', 343, 344, 345))).toEqual(['How do I beat the first part?']);
    });

    it('FFVI-78: in a scene with a beginning of its own, the question waits for it', () => {
        const [SINGS, AT_TABLE, CLOCK_RUNS] = [0x056, 0x13c, 0x2bc];
        /* the game marks the way to the stage before the first line is asked */
        expect(labels(since('aria', SINGS))).toContain('Which lines do I sing?');
        expect(labels(since('aria', SINGS, 0x111))).not.toContain('Which lines do I sing?');
        const [soldiers, table] = ['Which soldiers should I speak to?', 'What should I say at dinner?'];
        expect(labels(since('dinner'))).toContain(soldiers);
        expect(labels(since('dinner'))).not.toContain(table);
        expect(labels(since('dinner', AT_TABLE))).toContain(table);
        expect(labels(since('dinner', AT_TABLE))).not.toContain(soldiers);
        expect(labels(since('edge'))).not.toContain('Do I jump, or wait?');
        expect(labels(since('edge', CLOCK_RUNS))).toContain('Do I jump, or wait?');
    });

    it('FFVI-78: a step where players get stuck has a question of its own, and no other step has it', () => {
        const own = new Map<string, string[]>();
        for (const { step, marks, inventory } of moments())
            for (const { id } of offered(
                against([], { ...stateWith({ marks, inventory }), counters: COUNTERS }),
            ))
                if (id.startsWith('at-')) own.set(id, [...(own.get(id) ?? []), step.id.slice(5)]);
        expect(Object.fromEntries(own)).toEqual({
            'at-stand': ['stand'],
            'at-town-clothes': ['town-clothes'],
            'at-aria': ['aria'],
            'at-dinner-soldiers': ['dinner'],
            'at-fly-up': ['fly-up'],
            'at-others': ['others'],
            'at-share': ['others'],
            'at-three-ways': ['three-ways'],
        });
    });

    it('FFVI-78: what goes by the place, the purse and the espers waits for them', () => {
        const shop = 'Is anything in here better than what we wear?';
        expect(labels(at('mountain'))).toEqual(['Are we strong enough to go on?']);
        /* whoever sells there stands by a mark of their own */
        const KEEPER = 0x600;
        const inShop = { locationId: 'map-26-41-2' };
        expect(labels({ ...since('mountain', KEEPER), ...inShop })).toContain(shop);
        /* the same place once nobody sells there */
        expect(labels({ ...since('mountain'), ...inShop })).not.toContain(shop);
        const poor = labels(at('mountain', { counters: { ...COUNTERS, gil: 300 } }));
        expect(poor).toContain('How do I get GP quickly?');
        const espers = 'Who should wear which esper?';
        const dinner = at('dinner');
        expect(labels(dinner)).not.toContain(espers);
        expect(labels(since('dinner', FIRST_ESPERS))).toContain(espers);
        const arena = { locationId: 'map-413-16-0' };
        expect(labels(at('tomb', arena))).not.toContain('Which bet is worth making?');
        expect(labels(at('others', arena))).toContain('Which bet is worth making?');
        expect(labels(at('others', { locationId: MENUS, counters: {} }))).toEqual([
            'Whom should I look for first?',
            'How do I share people among three parties?',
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
