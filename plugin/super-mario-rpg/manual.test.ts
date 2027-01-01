import {
    createEvaluationContext,
    evaluate,
    padButtonIds,
    resolveNamedConditions,
    spoilerView,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { lookId } from './looks.js';
import { CAST_LOOKS } from './manual.js';
import type { Mark } from './marks.js';
import { AT, ON_SCREEN, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { pack } from './pack.js';
import { PLACES } from './places.js';
import { STANDS } from './shops.js';
import { STEPS, type Step } from './steps.js';
import { MAY_SAY, moments, stateWith } from './story.fixtures.js';

/* Ref's pages of words: what is told from the start, and what waits for the save. */

const catalogue = resolveNamedConditions(pack.catalogue);
const pages = need(catalogue.reference, 'no pages');
const section = (id: string) =>
    need(
        pages.find(s => s.id === id),
        `no section ${id}`,
    );
/** What a page tells somebody who asks to see only what they have found. */
const toldIn = (id: string, state: GameState) => {
    const context = createEvaluationContext(catalogue, state);
    return section(id).entries.filter(({ revealWhen }) => {
        const safe = revealWhen && evaluate(revealWhen, state, context);
        return spoilerView('found', { found: 'none', kind: 'title', ...(safe ? { safe } : {}) }) === 'shown';
    });
};
const idsIn = (id: string, state: GameState): string[] => toldIn(id, state).map(e => e.id);
const marksAt = (id: Step['id']): readonly Mark[] =>
    need(
        moments().find(m => m.step.id === id),
        id,
    ).marks;
const THE_END = moments().flatMap(({ step }) => step.over.slice(0, 1));
const numberOf = (id: Step['id']): number => STEPS.findIndex(s => s.id === id);

describe('Ref', () => {
    it('SMRPG-42, SMRPG-44: has a page for each, and every page it names is there', () => {
        const { sections } = need(pack.catalogue.manual, 'no manual');
        expect(sections.map(s => [s.title, s.kind])).toEqual([
            ['Story', 'story'],
            ['Who is who', 'people'],
            ['Controls', 'controls'],
            ['On screen', 'onScreen'],
            ['How to play', 'people'],
            ['Special moves', 'people'],
            ['Enemies', 'bestiary'],
        ]);
        for (const id of ['backstory', 'controls', 'how-to-play'])
            expect(section(id).entries.length, id).toBeGreaterThan(0);
    });
});

describe('the story', () => {
    it('SMRPG-42: how things stood is told from the start, and nothing of the story so far', () => {
        expect(idsIn('backstory', stateWith())).toHaveLength(section('backstory').entries.length);
        expect(idsIn('so-far', stateWith())).toEqual([]);
    });

    it('SMRPG-42, SMRPG-43: what is told from the start names no place, or the app holds it back until he has been there', () => {
        const always = pages.flatMap(({ entries }) => entries.filter(e => !e.revealWhen));
        expect(always.length).toBeGreaterThan(8);
        const named = always.filter(e => PLACES.some(({ name }) => JSON.stringify(e).includes(name)));
        expect(named.map(e => e.id)).toEqual([]);
    });

    it('SMRPG-42: then one thing more at a time, in the order it happens, to the last', () => {
        const all = section('so-far').entries.map(e => e.id);
        const counts = [...moments().map(m => m.marks), THE_END].map(marks => {
            const told = idsIn('so-far', stateWith(marks));
            expect(told).toEqual(all.slice(0, told.length));
            return told.length;
        });
        for (const [i, count] of counts.entries())
            expect(count - (counts[i - 1] ?? 0), `step ${i}`).toBeOneOf([0, 1]);
        expect(counts.at(-1)).toBe(all.length);
    });

    it.each([
        ['far-first-star', 'step-siege'],
        ['far-pond', 'step-sage'],
        ['far-geno', 'step-maze'],
        ['far-toadstool', 'step-return'],
        ['far-fifth', 'step-shed'],
        ['far-prince', 'step-throne'],
        ['far-sword-down', 'step-roof'],
    ] as const)('SMRPG-42: %s waits until %s is over', (told, step) => {
        const after = need(STEPS[numberOf(step) + 1], 'no step after').id;
        expect(idsIn('so-far', stateWith(marksAt(step)))).not.toContain(told);
        expect(idsIn('so-far', stateWith(marksAt(after)))).toContain(told);
    });

    it.each(MAY_SAY)('SMRPG-42, SMRPG-43: no page says %s before its time', (word, may) => {
        /* these two are in the game's own opening */
        const isInOpening = word.test('Toadstool') || word.test('Bowser');
        const from = numberOf(may ?? 'step-volcano');
        expect(from).toBeGreaterThan(0);
        let asked = 0;
        for (const { step, marks } of moments().slice(0, from))
            for (const { id } of pages) {
                if (isInOpening && ['backstory', 'people', 'so-far'].includes(id)) continue;
                asked++;
                expect(word.test(JSON.stringify(toldIn(id, stateWith(marks)))), `${step.id}: ${id}`).toBe(false);
            }
        expect(asked).toBeGreaterThan(0);
    });

    it('SMRPG-42: who sent the sword, and who fights only if he is sought out, is on no page', () => {
        expect(JSON.stringify(pages)).not.toMatch(/Smithy|Exor|Culex|Jinx|Axem|Yaridovich/);
    });

    it('SMRPG-42: either mark of a step with two is enough for what it ends', () => {
        const { over } = need(STEPS[numberOf('step-siege')], 'no step');
        expect(over).toHaveLength(2);
        for (const mark of over) expect(idsIn('so-far', stateWith([mark]))).toContain('far-first-star');
    });
});

describe('while the mine cart runs', () => {
    /* the mark the scripts set as he gets in */
    const riding = stateWith([...marksAt('step-cart'), '7057.4']);

    it('SMRPG-28, SMRPG-41, SMRPG-42: nothing tells yet that all are home', () => {
        const isMet = (when: Condition | undefined, state: GameState) => when !== undefined && evaluate(when, state) === 'met';
        const traders = STANDS.filter(({ id }) => ['shop-336-2272', 'shop-336-1626', 'shop-108-1643', 'shop-339-1872'].includes(id));
        expect(traders).toHaveLength(4);
        const home = stateWith(marksAt('step-door'));
        expect([idsIn('so-far', riding).includes('far-third'), idsIn('so-far', home).includes('far-third')]).toEqual([false, true]);
        expect(traders.map(({ isOpen }) => [isMet(isOpen, riding), isMet(isOpen, home)])).toEqual(traders.map(() => [false, true]));
    });
});

describe('who is who', () => {
    it('SMRPG-43: has those of the opening from the start, and everybody else once he has met them', () => {
        expect(idsIn('people', stateWith())).toEqual(['who-mario', 'who-toadstool', 'who-bowser', 'who-toad']);
        expect(idsIn('people', stateWith(THE_END))).toHaveLength(section('people').entries.length);
        const joins = [
            ['who-mallow', 'step-robbed', 'step-thief'],
            ['who-geno', 'step-maze', 'step-mines'],
            ['who-valentina', 'step-throne', 'step-volcano'],
        ] as const;
        for (const [who, before, after] of joins) {
            expect(idsIn('people', stateWith(marksAt(before)))).not.toContain(who);
            expect(idsIn('people', stateWith(marksAt(after)))).toContain(who);
        }
    });

    it('SMRPG-43: each has a picture of their own', () => {
        const icons = section('people').entries.map(({ icon }) => icon);
        expect(new Set(icons).size).toBe(icons.length);
        expect([...icons].sort()).toEqual(CAST_LOOKS.map(lookId).sort());
    });
});

describe('the controls', () => {
    it('SMRPG-44: every button that does something is on the picture of the pad, and no other', () => {
        const { pad, entries } = section('controls');
        expect(pad).toBe('snes');
        const rows = entries.flatMap(e => e.rows ?? []);
        expect(rows.every(r => r.short && (r.buttons?.length ?? 0) > 0)).toBe(true);
        const idle = ['l', 'r', 'select', 'start'];
        const used = new Set(rows.flatMap(r => r.buttons ?? []));
        expect([...used].sort()).toEqual(
            padButtonIds('snes')
                .filter(id => !idle.includes(id.toLowerCase()))
                .sort(),
        );
    });

    it('SMRPG-44: those of the cart wait until he has come to it', () => {
        expect(idsIn('controls', stateWith(marksAt('step-bombs')))).toEqual(['how-walking', 'how-buttons']);
        expect(idsIn('controls', stateWith(marksAt('step-cart')))).toContain('how-cart');
    });
});

describe('the page of the screen', () => {
    it('SMRPG-45: each number stands at a part of the picture of its own', () => {
        expect(ON_SCREEN.picture).toBe(ON_SCREEN_ICON);
        const at = ON_SCREEN.callouts.flatMap(c => (c.at ? [c.at] : []));
        expect(at).toHaveLength(4);
        const spots = at.map(([x, y]) => [x * SCREEN.width, y * SCREEN.height] as const);
        for (const [i, a] of spots.entries())
            for (const b of spots.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(44);
        for (const { x, y } of Object.values(AT)) expect(x < SCREEN.width && y < SCREEN.height).toBe(true);
    });

    it('SMRPG-45: names nobody, for it is always there', () => {
        const words = JSON.stringify(ON_SCREEN.callouts);
        for (const [word] of MAY_SAY) expect(words).not.toMatch(word);
    });
});
