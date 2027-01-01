import {
    createEvaluationContext,
    evaluate,
    PADS,
    resolveNamedConditions,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { PEOPLE } from './names.js';
import { pack } from './pack.js';
import { moments, stateWith } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const manual = need(catalogue.manual, 'no manual');
const entriesOf = (id: string) =>
    need(
        catalogue.reference.find(s => s.id === id),
        `no ${id}`,
    ).entries;
const told = (id: string, state: GameState): string[] =>
    entriesOf(id)
        .filter(
            ({ revealWhen }) =>
                !revealWhen ||
                evaluate(revealWhen, state, createEvaluationContext(catalogue, state)) === 'met',
        )
        .map(e => e.id);
/** As he comes to this step. */
const upTo = (step: string): GameState => {
    const all = moments();
    const at = all.findIndex(m => m.step.id === step);
    return stateWith(need(all[at], step));
};

describe('the manual', () => {
    it('FFVI-65: has every page of Ref on it', () => {
        const shown = manual.sections.flatMap(s =>
            'ref' in s ? [s.ref, ...('soFar' in s && s.soFar ? [s.soFar] : [])] : [],
        );
        const pages = [...catalogue.reference.map(s => s.id), 'enemies'];
        expect([...shown].sort()).toEqual(pages.sort());
    });

    it('FFVI-65: a new game tells what came before, the first page, and nobody else’s', () => {
        const start = stateWith({ marks: [] });
        expect(told('backstory', start)).toHaveLength(entriesOf('backstory').length);
        expect(told('so-far', start)).toEqual(['so-far-mine']);
        expect(told('people', start)).toEqual([]);
        expect(told('blitz-moves', start)).toEqual([]);
    });

    it('FFVI-65: the story grows step by step, and never loses a page', () => {
        let before: string[] = [];
        const grown = moments().map(moment => {
            const now = told('so-far', stateWith(moment));
            expect(now, moment.step.id).toEqual(expect.arrayContaining(before));
            /* one thing at a time: nothing is told of what lies further on */
            if (!moment.step.id.startsWith('step-east'))
                expect(now.length - before.length, moment.step.id).toBeLessThanOrEqual(1);
            before = now;
            return now.length;
        });
        expect(grown[0]).toBe(1);
        expect(grown.at(-1)).toBe(entriesOf('so-far').length);
    });

    it('FFVI-65: nothing is told at the mark before it happens: the castle’s night, the flight back', () => {
        const upToMarks = (step: string, more: number) => {
            const all = moments();
            return stateWith({ marks: [...need(all.find(m => m.step.id === step), step).marks, more] });
        };
        expect(told('so-far', upToMarks('step-castle-talk', 0x006))).not.toContain('so-far-castle');
        expect(told('so-far', upToMarks('step-harbour', 0x00a))).toContain('so-far-castle');
        expect(told('so-far', upToMarks('step-gate', 0x079))).not.toContain('so-far-gate');
        expect(told('so-far', upToMarks('step-gate', 0x07b))).toContain('so-far-gate');
    });

    /* whoever a page names has been met by then: the step each is met in, by the walkthrough */
    it.each([
        ['Kefka', 'step-castle-talk'],
        ['Figaro', 'step-castle'],
        ['Ramuh', 'step-tower'],
        ['Leo', 'step-east-camp'],
        ['Celes', 'step-town-clock'],
        ['Setzer', 'step-gambler'],
        ['Terra', 'step-ice'],
        ['Thamasa', 'step-village'],
    ])('FFVI-65: %s is in no page before %s', (name, met) => {
        const state = upTo(met);
        for (const page of ['backstory', 'so-far'])
            for (const { id, title, summary } of entriesOf(page).filter(e =>
                told(page, state).includes(e.id),
            ))
                expect(`${title} ${summary}`, id).not.toContain(name);
        expect(JSON.stringify(entriesOf('so-far'))).toContain(name);
    });

    it('FFVI-66: each person is there once they have joined, with their face', () => {
        const own = entriesOf('people').slice(0, PEOPLE.length);
        /* his bare name is part of a thing's that shops sell */
        expect(own.map(e => e.title)).toEqual(PEOPLE.map(name => (name === 'Shadow' ? 'Shadow the Mercenary' : name)));
        expect(own.filter(e => !e.icon || !e.summary).map(e => e.id)).toEqual([]);
        PEOPLE.forEach((name, who) => {
            const seen = told('people', stateWith({ marks: [0x2e0 + who] }));
            expect(seen).toEqual([`who-${name.toLowerCase()}`]);
        });
    });

    it.each([
        ['who-kefka', 'step-castle-talk'],
        ['who-leo', 'step-east-camp'],
        ['who-banon', 'step-answer'],
        ['who-cid', 'step-lab'],
        ['who-gestahl', 'step-return'],
    ])('FFVI-66: %s is there once %s is over, not before', (who, step) => {
        const all = moments();
        const at = all.findIndex(m => m.step.id === step);
        expect(told('people', stateWith(need(all[at], step)))).not.toContain(who);
        expect(told('people', stateWith(need(all[at + 1], step)))).toContain(who);
    });

    it('FFVI-80: the buttons stand on a picture of the pad, and none it has not is named', () => {
        const named = new Set(PADS.snes.buttons.map(({ id }) => id));
        const pages = pack.catalogue.reference.filter(({ pad }) => pad !== undefined);
        expect(pages.map(({ id, pad }) => [id, pad])).toEqual([
            ['controls', 'snes'],
            ['blitz-moves', 'snes'],
        ]);
        const rows = entriesOf('controls').flatMap(({ rows = [] }) => rows);
        expect(rows.length).toBeGreaterThan(15);
        for (const { label, buttons = [] } of rows) {
            expect(buttons.length, label).toBeGreaterThan(0);
            for (const button of buttons) expect(named.has(button), button).toBe(true);
        }
        /* every one but Select, of which the page says nothing */
        const told = new Set(rows.flatMap(({ buttons = [] }) => buttons));
        expect([...named].filter(button => !told.has(button))).toEqual(['select']);
    });

    it('FFVI-67: each Blitz says its presses, and the last is A', () => {
        const moves = entriesOf('blitz-moves');
        expect(moves).toHaveLength(8);
        for (const { title, sequence } of moves) {
            expect(sequence?.length, title).toBeGreaterThan(3);
            expect(sequence?.indexOf('A'), title).toBe((sequence?.length ?? 0) - 1);
        }
    });
});
