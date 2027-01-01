import {
    createEvaluationContext,
    evaluate,
    layoutSlotViews,
    resolveNamedConditions,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { RING_PLACES } from './item-pictures.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';

/* What they carry and wear, from the bags of the running game to the rows in Items. */

const catalogue = resolveNamedConditions(pack.catalogue);
const stateOf = (game: FakeGame): GameState => need(game.look(), 'no state');
/** What a row of Items draws, by name. */
const drawn = (id: string, state: GameState): string[] => {
    const layout = need(
        catalogue.inventoryLayouts.find(l => l.id === id),
        id,
    );
    if (layout.kind !== 'slotGrid') throw new Error(`${id} is no grid`);
    return layoutSlotViews(layout, state, createEvaluationContext(catalogue, state)).map(slot =>
        need(catalogue.items.find(item => item.id === slot.id)?.label, slot.id),
    );
};
const HIM = { level: 3, hp: 40, maxHp: 60 };

describe('the bags', () => {
    it('MANA-67: the things carried, each with how many, and none that there is none of', () => {
        const game = new FakeGame();
        const empty = stateOf(game);
        expect(drawn('goods', empty)).toEqual([]);
        /* a thing owned is never kept back as a twist, whatever else is carried */
        for (const id of ['goods', 'armor']) {
            const layout = need(
                catalogue.inventoryLayouts.find(l => l.id === id),
                id,
            );
            const when = need(layout.kind === 'slotGrid' ? layout.revealWhen : undefined, id);
            expect(evaluate(when, empty, createEvaluationContext(catalogue, empty))).toBe('met');
        }
        game.carry(0, 4, 2);
        game.carry(3, 0, 4);
        game.carry(11, 10, 1);
        /* a number the game has nothing for, and one of which there is none left */
        game.carry(5, 13, 3);
        game.carry(6, 2, 0);
        const state = stateOf(game);
        expect(drawn('goods', state)).toEqual(['Candy', 'Medical Herb', 'Barrel']);
        expect(state.counters).toMatchObject({
            carried0: 4,
            carried4: 2,
            carried10: 1,
            carried2: 0,
        });
        expect(state.inventory).toContain('good-10');
        expect(state.inventory).not.toContain('good-13');
        const candy = need(
            catalogue.items.find(({ label }) => label === 'Candy'),
            'no candy',
        );
        expect(candy.count).toBe('carried0');
    });

    it('MANA-67: a piece is carried whoever wears it, and told once however many there are', () => {
        const game = new FakeGame();
        /* somebody’s two high bits stand before the number */
        game.own(1, 0, 22, 1);
        game.own(1, 1, 24, 3);
        game.own(1, 2, 24, 0);
        game.own(0, 10, 20, 2);
        game.own(2, 0, 62, 2);
        /* the last of the things isn’t one more piece */
        game.carry(0, 3, 1);
        expect(drawn('armor', stateOf(game))).toEqual([
            'Faerie Crown',
            'Overalls',
            'Midge Robe',
            'Wristband',
        ]);
    });

    it('MANA-68: what each wears is theirs, from their own record, and nothing where there is none', () => {
        const game = new FakeGame();
        game.join(1, { ...HIM, worn: [1, 22, 44] });
        game.join(2, { ...HIM, worn: [0, 23, 0] });
        const { counters } = stateOf(game);
        const label = (id: string): string | undefined =>
            catalogue.counters.find(c => c.id === id)?.display?.[String(counters?.[id])];
        expect(['head', 'body', 'arms'].map(key => label(`hero1_${key}`))).toEqual([
            'Bandanna',
            'Overalls',
            'Elbow Pad',
        ]);
        expect(label('hero2_body')).toBe('Kung Fu Suit');
        for (const key of ['hero2_head', 'hero2_arms', 'hero3_body'])
            expect(counters).not.toHaveProperty(key);
    });

    it('MANA-69: how far the next level is, as the game’s status page has it, for each and for the one led', () => {
        const game = new FakeGame();
        game.join(1, { ...HIM, level: 1, next: 16, experience: 11 });
        game.join(2, { ...HIM, level: 30, next: 0x01_23_45, experience: 0x01_02_03 });
        expect(stateOf(game).counters).toMatchObject({
            hero1_toNext: 5,
            hero2_toNext: 0x2142,
            ledLevel: 1,
            ledToNext: 5,
        });
        game.ledBy(2);
        expect(stateOf(game).counters).toMatchObject({ ledLevel: 30, ledToNext: 0x2142 });
        /* and at the last level there is none to come */
        game.join(1, { ...HIM, next: 16, experience: 20 });
        expect(stateOf(game).counters).toMatchObject({ hero1_toNext: 0 });
        expect(catalogue.levelProgress).toEqual({ toNext: 'ledToNext', level: 'ledLevel' });
    });

    it('MANA-70: whoever is led has their weapon in hand', () => {
        const game = new FakeGame();
        game.join(1, { ...HIM, weapon: 1 });
        game.join(3, { ...HIM, weapon: 6, forged: 2 });
        game.weapon(1, 0, 1);
        game.weapon(6, 2, 3, 3);
        expect(stateOf(game).equipped).toBe('weapon-9');
        game.ledBy(3);
        const state = stateOf(game);
        expect(state.equipped).toBe('weapon-56');
        expect(drawn('weapons', state)).toEqual(['Rusty Sword', 'Lode Boomerang']);
    });
});

describe('what Chat knows', () => {
    it('MANA-71: who is there, how they are, what they wear and have in hand, and what is carried', () => {
        const game = new FakeGame();
        game.join(1, { ...HIM, worn: [1, 22, 0] });
        game.join(2, {
            level: 4,
            hp: 20,
            maxHp: 30,
            mp: 3,
            maxMp: 8,
            spells: [0x08, 0, 0, 0, 0, 0, 0, 0],
        });
        game.weapon(1, 0, 1);
        game.carry(0, 0, 3);
        game.carry(1, 6, 1);
        const told = need(pack.describeState, 'says nothing')(stateOf(game));
        expect(told).toContain(
            'Hero: level 3; 40/60 HP; has the Rusty Sword in hand; wears Bandanna, Overalls',
        );
        expect(told).toContain('carries Candy x3, Magic Rope');
        expect(told).toContain('knows the spells Stone Saber');
        expect(told.join()).toMatch(/Girl: level 4; 20\/30 HP; 3\/8 MP/);
        expect(told.join()).not.toMatch(/Sprite|Chocolate/);
        game.leave(2);
        expect(need(pack.describeState, 'says nothing')(stateOf(game)).join()).not.toMatch(
            /Girl|Stone Saber/,
        );
    });
});

it('MANA-78: each spell has its own place in the ring’s list: a spirit’s three for the Sprite, then the Girl’s', () => {
    const placeOf = (label: string) =>
        catalogue.items.filter(item => item.label === label).map(({ id }) => RING_PLACES.get(id));
    expect(new Set(RING_PLACES.values()).size).toBe(catalogue.items.length);
    expect(['Earth Slide', 'Stone Saber', 'Freeze', 'Cure Water'].flatMap(placeOf)).toEqual([
        0, 3, 6, 11,
    ]);
    /* the last two spirits give three each, all to one of the two */
    expect(['Evil Gate', 'Lucid Barrier'].flatMap(placeOf)).toEqual([36, 41]);
    expect(placeOf('Mana Magic')).toHaveLength(2);
});
