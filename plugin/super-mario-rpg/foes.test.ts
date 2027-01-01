import {
    ActorNotesFileSchema,
    CollectibleEntrySchema,
    createEvaluationContext,
    evaluate,
    type ActorFacts,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { need } from '../console/need.js';
import { DRY_BONES, fileOf, MACK, madeUpCartridge, SHIRT, SPIKEY } from './cartridge.fixtures.js';
import { superMarioRpgExtractor } from './extractor.js';
import { BOSSES, MET_IN } from './foe-places.js';
import { FOES_REFERENCE, marksSince, TOLD } from './foes.js';
import { LISTS } from './lists.js';
import { pack } from './pack.js';
import { floorWith, PLACES } from './places.js';
import { FakeGame } from './running.fixtures.js';
import { STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';

const file = fileOf(madeUpCartridge());
const notesOf = (id: string): unknown => {
    const [output] = superMarioRpgExtractor().buildAsset(id, [file]);
    return JSON.parse(output?.kind === 'notes' ? output.json : 'null');
};
const isMet = (condition: ActorFacts['seenWhen'], state: GameState): boolean =>
    evaluate(
        need(condition, 'no condition'),
        state,
        createEvaluationContext(pack.catalogue, state),
    ) === 'met';

describe('the enemies', () => {
    const { actors } = ActorNotesFileSchema.parse(notesOf('enemies'));
    const foe = (n: number): ActorFacts =>
        need(actors[`foe-${n}`], `no enemy ${n}`);

    it('SMRPG-24: say what the cartridge does of each', () => {
        expect(foe(MACK)).toMatchObject({
            name: 'Mack',
            hp: 480,
            weakTo: ['Thunder'],
            immuneTo: ['Fire'],
            where: ['Mushroom Kingdom'],
            filters: { kind: ['boss'], place: ['mushroom-kingdom'] },
            /* the same thing in both places: always */
            drops: [{ item: 'Cookie', itemId: 'thing_20' }],
        });
        expect(foe(MACK).stats).toContainEqual({ label: 'EXP', value: '24' });
        expect(foe(SPIKEY)).toMatchObject({
            name: 'Li-L Spikey',
            immuneTo: ['Jump'],
            weakTo: ['Fire'],
            drops: [{ item: 'Cookie', itemId: 'thing_20', chance: 25 / 101 }],
        });
        expect(foe(SPIKEY).stats).toContainEqual({ label: 'Yoshi Cookie gives', value: 'Cookie' });
        expect(foe(SPIKEY).filters).toEqual({ place: ['mushroom-way'] });
        expect(foe(MACK).stats?.map(s => s.label)).not.toContain('Yoshi Cookie gives');
        /* no HP to take: nothing is said of 0 */
        expect(foe(DRY_BONES)).not.toHaveProperty('hp');
        expect(foe(DRY_BONES).tip).toMatch(/Blows do nothing/);
    });

    it('SMRPG-24: two of a name are told apart', () => {
        expect([foe(195).name, foe(196).name]).toEqual(['Jinx, 0 HP (1)', 'Jinx, 0 HP (2)']);
        /* the people there have a picture alone */
        const names = Object.values(actors).flatMap(({ name }) => name ?? []);
        expect(Object.keys(actors).filter(key => key.startsWith('foe-'))).toHaveLength(TOLD.length);
        expect(names).toHaveLength(TOLD.length);
    });

    it('SMRPG-25: those of a place are named there, and once the story is past it', () => {
        const { seenWhen } = foe(SPIKEY);
        const start = stateWith(['7065.1']);
        expect(isMet(seenWhen, start)).toBe(false);
        expect(isMet(seenWhen, { ...start, locationId: 'mushroom-way' })).toBe(true);
        expect(isMet(seenWhen, stateWith(['7052.6']))).toBe(true);
        /* chapters on, though a mark between was missed */
        expect(isMet(seenWhen, stateWith(['7093.7']))).toBe(true);
    });

    it('SMRPG-25: who only comes back to a place isn’t named at the first visit', () => {
        const later = MET_IN.filter(m => m.isLater);
        expect(later.map(m => m.place)).toEqual(['mushroom-kingdom']);
        const { seenWhen } = foe(158);
        expect(isMet(seenWhen, { ...stateWith(['7052.6']), locationId: 'mushroom-kingdom' })).toBe(
            false,
        );
        expect(isMet(seenWhen, stateWith(['7081.7']))).toBe(true);
    });

    it('SMRPG-25: those of Pipe Vault are named there and once he went down its last pipe, for he can walk past it', () => {
        const { seenWhen } = foe(7);
        const end = need(moments().at(-1), 'no steps').marks;
        expect(isMet(seenWhen, stateWith(end))).toBe(false);
        expect(isMet(seenWhen, stateWith([...end, '706E.5']))).toBe(true);
        expect(isMet(seenWhen, { ...stateWith(), locationId: 'pipe-vault' })).toBe(true);
    });

    it('SMRPG-25: a boss is named while he is fought and after, and not in his room before', () => {
        const { seenWhen } = foe(MACK);
        const before = (foe?: number): GameState => {
            const game = new FakeGame();
            game.room(326);
            if (foe !== undefined) {
                /* one who helps stands before him in the game's list */
                game.foe(0, SPIKEY, 5, 9);
                game.foe(1, foe, 5, 9);
                game.fight();
            }
            const { counters = {} } = need(game.look(), 'no state');
            return { ...stateWith(['7081.7']), counters };
        };
        expect(isMet(seenWhen, before())).toBe(false);
        expect(isMet(seenWhen, before(MACK))).toBe(true);
        expect(isMet(seenWhen, before(199))).toBe(false);
        /* any one of several fought at once tells of them all */
        const pair = BOSSES.find(({ id }) => id === 'pair');
        for (const n of need(pair, 'the pair').foes)
            expect(before(n).counters?.against, `${n}`).toBe(221);
        expect(isMet(seenWhen, stateWith(['7062.1']))).toBe(true);
    });

    it('SMRPG-25: every one is in a place of the Map, once, and every boss’s room is in his', () => {
        const foes = TOLD.map(({ foe: n }) => n);
        expect(foes.filter((n, i) => foes.indexOf(n) !== i)).toEqual([]);
        const places = PLACES.map(({ id }) => id);
        expect(TOLD.filter(({ place }) => !places.includes(place))).toEqual([]);
        for (const { id, place, room } of BOSSES) expect(floorWith(room)?.place.id, id).toBe(place);
    });

    it('SMRPG-24: who only comes with a boss has no tip of his', () => {
        const tipOf = (n: number) => TOLD.find(({ foe: told }) => told === n)?.tip;
        for (const { foes, others = [], tip } of BOSSES) {
            expect(foes.map(tipOf)).toEqual(foes.map(() => tip));
            expect(others.map(tipOf)).toEqual(others.map(() => undefined));
        }
        /* they are no bosses: no advice of his, no ring of his, and not under Bosses */
        const helpers = BOSSES.flatMap(({ others = [] }) => others);
        expect(helpers.length).toBeGreaterThan(15);
        for (const n of helpers) {
            expect(foe(n).filters, `${n}`).not.toHaveProperty('kind');
            const game = new FakeGame();
            game.foe(0, n, 5, 9);
            game.fight();
            expect(need(game.look(), 'no state').enemies?.[0], `${n}`).not.toHaveProperty('boss');
        }
        /* the one in the wreck's chest calls four whom magic does hurt */
        expect([tipOf(87), tipOf(93)]).toEqual([expect.stringMatching(/Magic does nothing/), undefined]);
    });

    it('SMRPG-25: what stands for the story after a step holds at every later one', () => {
        for (const [i, step] of STEPS.entries()) {
            const since = marksSince(step);
            expect(since.slice(0, step.over.length)).toEqual(step.over);
            const later = STEPS.slice(i).flatMap(({ over }) => over);
            expect(since.every(mark => later.includes(mark))).toBe(true);
        }
    });
});

describe('the list of enemies', () => {
    const places = need(
        FOES_REFERENCE.filters?.find(({ id }) => id === 'place'),
        'no choice of places',
    );

    it('SMRPG-36: can be kept to a place, and opens on the one he is in', () => {
        expect(places.startsOnHere).toBe(true);
        for (const { id, locationId } of places.choices) expect(locationId).toBe(id);
        const { actors } = ActorNotesFileSchema.parse(notesOf('enemies'));
        const choices = places.choices.map(({ id }) => id);
        const tagged = Object.values(actors).flatMap(({ filters }) => filters?.place ?? []);
        expect(new Set(choices)).toEqual(new Set(tagged));
    });

    it('SMRPG-36: a place is no choice before he could know of it, and is one once anybody of it is told of', () => {
        const shown = (state: GameState): string[] =>
            places.choices.filter(({ revealWhen }) => isMet(revealWhen, state)).map(({ id }) => id);
        expect(shown(stateWith())).toEqual([]);
        expect(shown({ ...stateWith(), locationId: 'forest-maze' })).toEqual(['forest-maze']);
        /* and with the mark of Pipe Vault, whose enemies go by no step */
        const all = moments().flatMap(({ step, marks }) => [{ step, marks }, { step, marks: [...marks, '706E.5' as const] }]);
        expect(shown(stateWith(['706E.5']))).toEqual(['pipe-vault']);
        for (const { step, marks } of all) {
            const state = stateWith(marks);
            const told = new Set(TOLD.filter(t => isMet(t.seenWhen, state)).map(({ place }) => place));
            const open = shown(state);
            expect([...told].filter(place => !open.includes(place)), step.id).toEqual([]);
            expect(open.filter(place => !told.has(place)), step.id).toEqual([]);
        }
    });
});

describe('what the things and moves do', () => {
    const lists = z.record(z.array(CollectibleEntrySchema)).parse(notesOf('lists'));
    const entry = (list: string, id: string) =>
        need(
            lists[list]?.find(e => e.id === id),
            id,
        );
    const met = (when: ActorFacts['seenWhen'], over: Partial<GameState>): boolean =>
        isMet(when, { ...stateWith(), ...over });

    it('SMRPG-26: is in the game’s own words, with its numbers', () => {
        expect(entry('things', `thing_${SHIRT}`)).toMatchObject({
            name: 'Shirt',
            locationName: 'Armor',
            reward: 'Defense +6, magic defense −2, speed +5. For Mario only. Plain, stay-pressed',
        });
        expect(entry('moves', 'move_1')).toMatchObject({
            name: 'Fire Orb',
            locationName: 'Mario',
            reward: '5 FP. Push “Y”!',
        });
    });

    it('SMRPG-26: each card counts what its list holds', () => {
        const game = new FakeGame();
        game.party(0, 4);
        /* what somebody wears and has in the bag too is one thing */
        game.member(0, { level: 10, hp: 9, maxHp: 9, worn: [5, SHIRT, 0xff] });
        game.member(4, { level: 6, hp: 9, maxHp: 9 });
        game.member(1, { level: 30, hp: 9, maxHp: 9, worn: [5, SHIRT, 74] });
        game.put(0x7ff864, SHIRT);
        game.put(0x7ff864 + 30, 96, 96);
        const state = need(game.look(), 'no state');
        const told = (key: 'things' | 'moves'): number =>
            need(lists[key], key).filter(({ when }) => met(when, state)).length;
        expect([told('things'), told('moves')]).toEqual([3, 7]);
        expect(state.counters).toMatchObject({ thingsHeld: 3, movesKnown: 7 });
        /* what can't be told is listed by name: that would be everything he hasn't found */
        const all = createEvaluationContext(pack.catalogue, state);
        const untold = Object.values(lists)
            .flat()
            .filter(({ when }) => evaluate(need(when, 'no condition'), state, all) === 'unknown');
        expect(untold.map(({ name }) => name)).toEqual([]);
    });

    it('SMRPG-26: opens from a card in Items', () => {
        const cards = pack.catalogue.inventoryLayouts.flatMap(l =>
            l.kind === 'counters' ? l.counters : [],
        );
        expect(LISTS.length).toBeGreaterThan(0);
        for (const { counter } of LISTS) expect(cards).toContain(counter);
    });

    it('SMRPG-26: is told of what he has, in the bag or on somebody', () => {
        const { when } = entry('things', `thing_${SHIRT}`);
        expect(met(when, { counters: {} })).toBe(false);
        expect(met(when, { inventory: [`thing_${SHIRT}`] })).toBe(true);
        const worn = (thing: number): number[] =>
            Array.from({ length: 32 }, (_, i) => (i === thing >> 3 ? 1 << (thing & 7) : 0));
        expect(met(when, { flagSets: { worn: worn(SHIRT) } })).toBe(true);
        expect(met(when, { flagSets: { worn: worn(SHIRT + 1) } })).toBe(false);
    });

    it('SMRPG-26: a move is told once whoever has it walks with him and is that far', () => {
        const { when } = entry('moves', 'move_24');
        const mallow = (level: number, isWith: number): boolean =>
            met(when, { counters: { member4_with: isWith, member4_level: level } });
        expect([mallow(9, 1), mallow(10, 0), mallow(10, 1)]).toEqual([false, false, true]);
        /* known from the start */
        const { when: first } = entry('moves', 'move_21');
        expect(met(first, { counters: { member4_with: 1 } })).toBe(true);
    });
});
