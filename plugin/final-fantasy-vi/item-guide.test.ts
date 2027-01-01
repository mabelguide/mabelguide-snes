import {
    createEvaluationContext,
    evaluate,
    namesMatcher,
    resolveNamedConditions,
    unseenNames,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { AREA_NAMES } from './areas.js';
import { whereOf } from './item-guide.js';
import { LEVEL_STEPS, nextLevel } from './levels.js';
import { EVERYBODY, ITEM_NAMES, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { SIDES } from './side-quests.js';
import { STEPS, TURNED } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';
import { STOCKS } from './thing-numbers.js';
import { THING_WORDS } from './thing-words.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const isMet = (when: Condition, state: GameState): boolean =>
    evaluate(when, state, createEvaluationContext(catalogue, state)) === 'met';
const guide = need(catalogue.itemGuide, 'no item guide');
const entryOf = (name: string) =>
    need(
        guide.find(e => e.title === name),
        name,
    );
const rowsOf = (name: string, state: GameState): string[] =>
    (entryOf(name).rows ?? [])
        .filter(r => r.revealWhen === undefined || isMet(r.revealWhen, state))
        .map(r => `${r.label}: ${r.detail}`);
const pinOf = (name: string, state: GameState): string | undefined =>
    entryOf(name).pins?.find(p => p.when && isMet(p.when, state))?.pinId;

/* the marks each keeper stands by */
const KEEPERS = STOCKS.flatMap(([, , , , [keeper]]) => (keeper ? [keeper[0]] : []));
const marksAt = (step: string): number[] => [
    ...need(
        moments().find(m => m.step.id === `step-${step}`),
        step,
    ).marks,
];
const at = (step: string, more: readonly number[] = []): GameState =>
    stateWith({ marks: [...marksAt(step), ...KEEPERS, ...more] });

/* every mark of the story that a condition asks to be set */
function marksIn(when: Condition): number[] {
    if ('all' in when) return when.all.flatMap(marksIn);
    if ('any' in when) return when.any.flatMap(marksIn);
    if (!('bit' in when) || when.bit.set !== 'events') return [];
    return [when.bit.index * 8 + Math.log2(when.bit.mask)];
}

describe('where another is to be had', () => {
    it('FFVI-73: a town that sells it is named once the story lets him go there, and its shop is on the Map', () => {
        expect(rowsOf('Tonic', stateWith({ marks: KEEPERS }))).toEqual([]);
        expect(pinOf('Tonic', stateWith({ marks: KEEPERS }))).toBeUndefined();
        const early = at('mountain');
        expect(rowsOf('Tonic', early)).toEqual([
            'Narshe: Item shop',
            'Figaro Castle: Item shop',
            'South Figaro: Item shop',
        ]);
        expect(pinOf('Tonic', early)).toBe('shop-26-3');
    });

    it('FFVI-73: what a shop sells changes as the story does, and so does where it is', () => {
        expect(rowsOf('Crystal', at('dinner'))).toEqual([]);
        expect(rowsOf('Crystal', at('three-ways'))).toContain('Jidoor: Weapon shop');
        expect(pinOf('Crystal', at('three-ways'))).toBe('shop-204-76');
        /* the harbour's shop sells this only until the world turns */
        expect(rowsOf('Buckler', at('dinner'))).toContain('South Figaro: Armor shop');
        expect(rowsOf('Buckler', at('three-ways'))).not.toContain('South Figaro: Armor shop');
    });

    it('FFVI-73: a town past the turn waits until he can go there again', () => {
        expect(rowsOf('Potion', at('leave-island'))).toEqual([]);
        expect(rowsOf('Potion', at('falling-house'))).toEqual(['Albrook: Item shop']);
    });

    it('FFVI-82: who hasn’t joined is named by nothing, and two shops’ cards wait with them', () => {
        const JOINED_THREE = 0x2e3;
        const waiting = ['20 Jidoor', '80 Maranda'];
        let [before, after] = [0, 0];
        for (const { marks, inventory } of moments())
            for (const joined of [false, true]) {
                const others = marks.filter(mark => mark !== JOINED_THREE);
                const state = stateWith({ marks: joined ? [...others, JOINED_THREE] : others, inventory });
                const ctx = createEvaluationContext(catalogue, state);
                for (const level of ['left', 'found'] as const) {
                    const isKept = namesMatcher(
                        unseenNames({ catalogue, state, ctx, level, isRevealed: () => false, unvisitedAreas: [] }),
                    );
                    /* as on the button under an answer in Chat */
                    expect(isKept('Who is Shadow?')).toBe(!joined);
                    const kept = STOCKS.filter(([, , , kind, , sells]) =>
                        isKept(
                            `${kind}. Sells ${sells.map(item => need(ITEM_NAMES[item], `no thing ${item}`)).join(', ')}.`,
                        ),
                    );
                    /* the thing they sell has the name in its own: until the core can tell them apart (its #1432) */
                    expect([...new Set(kept.map(([shop, , town]) => `${shop} ${town}`))]).toEqual(joined ? [] : waiting);
                    if (joined) after++;
                    else before++;
                }
            }
        expect(Math.min(before, after)).toBeGreaterThan(100);
    });

    it('FFVI-73: a keeper who is gone sells nothing', () => {
        const marks = marksAt('mountain');
        expect(rowsOf('Tonic', stateWith({ marks }))).toEqual([]);
    });

    it('FFVI-74: a chest left closed is told of in a place he has been through, and never once opened', () => {
        const [coin, bit] = ['Coin Toss', 133] as const;
        expect(rowsOf(coin, at('plan'))).toEqual([]);
        const marks = marksAt('dinner');
        expect(rowsOf(coin, stateWith({ marks }))).toEqual([
            'Cave to the Sealed Gate: A chest you left closed',
        ]);
        expect(pinOf(coin, stateWith({ marks }))).toBe('chest-385-133');
        expect(rowsOf(coin, stateWith({ marks, opened: [bit] }))).toEqual([]);
        expect(pinOf(coin, stateWith({ marks, opened: [bit] }))).toBeUndefined();
        /* and never once the way there is gone */
        expect(rowsOf(coin, stateWith({ marks: [...marks, TURNED] }))).toEqual([]);
    });

    it('FFVI-74: what an errand leaves closed is where that errand goes', () => {
        const chestsAt = (state: GameState): string[] => [
            ...new Set(
                guide.flatMap(({ title }) =>
                    rowsOf(title, state).filter(r => / left closed|, not found/.test(r)),
                ).map(r => r.replace(/:.*/, '')),
            ),
        ].sort();
        const without = new Set(chestsAt(at('three-ways')));
        const told = Object.fromEntries(
            SIDES.flatMap(({ id, done }) => {
                const found = chestsAt(at('three-ways', marksIn(done))).filter(p => !without.has(p));
                return found.length > 0 ? [[id, found]] : [];
            }),
        );
        expect(told).toEqual({
            'cave-on-the-plain': ['Cave in the Veldt'],
            'letters-from-zozo': ['Mt. Zozo'],
            'magic-tower': ['Fanatics’ Tower'],
            painter: ['Jidoor'],
            queen: ['Ancient Castle'],
            'star-mountains': ['Phoenix Cave'],
            swallowed: ['Inside the Zone Eater'],
            'white-cave': ['Yeti’s Cave'],
        });
        /* and the first world’s errands tell of no place past the turn */
        const early = SIDES.filter(({ id }) => ['letters', 'clock', 'thief', 'auction'].includes(id));
        expect(chestsAt(at('plan', early.flatMap(({ done }) => marksIn(done))))).toEqual(
            chestsAt(at('plan')),
        );
    });

    it('FFVI-74: a bet is told of once he can go and make one, with what it wins', () => {
        expect(rowsOf('Gold Hairpin', at('tomb'))).toEqual([]);
        expect(rowsOf('Gold Hairpin', at('three-ways'))).toEqual([
            'Colosseum: Bet this to win Dragon Horn. To win this, bet Ribbon, Crystal Orb or Dragon Horn.',
        ]);
    });

    it('FFVI-75: each thing says what it is good for and how one comes by it', () => {
        expect(guide.map(e => e.item)).toEqual(
            catalogue.items.filter(i => i.id.startsWith('item_')).map(i => i.id),
        );
        for (const entry of guide) {
            expect(entry.summary, entry.title).toMatch(/\.$/);
            expect(entry.where, entry.title).toMatch(/^[A-Z].*\.$/);
        }
        expect(Object.keys(THING_WORDS).filter(name => !ITEM_NAMES.includes(name))).toEqual([]);
        const does = (name: string): string | undefined => entryOf(name).summary;
        expect(does('Dirk')).toBe('Power 26. Nothing more to it.');
        expect(does('Flame Sabre')).toBe('Power 108. Magic +2. Strikes with fire.');
        expect(does('Iron Armor')).toBe('Defense 40, against magic 27. Speed -2.');
        expect(does('Buckler')).toBe('Defense 16, against magic 10. Now and then it blocks a blow.');
        expect(does('Magus Hat')).toBe('Defense 15, against magic 16. Magic +5.');
        const where = (name: string): string => whereOf(ITEM_NAMES.indexOf(name));
        expect(where('Tonic')).toBe('In shops, in chests and from enemies.');
        expect(where('Merit Award')).toBe('Only a bet wins it.');
        expect(where('Paladin Shld')).toBe('What the Cursed Shld becomes.');
    });

    it('FFVI-75: what is drawn from the start names no place, nobody and nothing of the story', () => {
        const names = [
            ...[...EVERYBODY.values()].map(({ name }) => name),
            ...PEOPLE,
            ...AREA_NAMES.values(),
            ...STOCKS.map(([, , town]) => town),
            ...STEPS.flatMap(({ fights = [] }) => fights.map(({ name }) => name)),
            'Colosseum',
            'Veldt',
            'Gau',
            'Umaro',
        ].filter(name => name.length > 2);
        expect(names.length).toBeGreaterThan(60);
        for (const { title, summary = '', where = '', needsText, uses, notes } of guide) {
            expect([needsText, uses, notes], title).toEqual([undefined, undefined, undefined]);
            const said = `${summary} ${where}`;
            expect(
                names.filter(name => said.includes(name)),
                title,
            ).toEqual([]);
        }
    });

    it('FFVI-73: every row that names a place waits for something, at the start of a game too', () => {
        const nothing = stateWith({ marks: KEEPERS });
        for (const { title } of guide) {
            expect(rowsOf(title, nothing), title).toEqual([]);
            expect(pinOf(title, nothing), title).toBeUndefined();
        }
    });
});

describe('the next level', () => {
    it.each<[string, number, number, { toNext: number; step?: number }]>([
        ['at the very start', 1, 0, { toNext: 32, step: 32 }],
        ['on the way', 20, 23_013, { toNext: 3347, step: 3528 }],
        ['just come to it', 20, 22_832, { toNext: 3528, step: 3528 }],
        ['at the last there is none', 99, 2_637_112, { toNext: 0 }],
    ])('FFVI-77: how far it is, %s', (_, level, experience, next) => {
        expect(nextLevel(level, experience)).toEqual(next);
        expect(LEVEL_STEPS).toHaveLength(98);
    });
});
