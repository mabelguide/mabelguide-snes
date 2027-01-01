import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES } from './bosses.js';
import { CAST_BY_FIGURE } from './cast.js';
import { LEFT_BY } from './drops.js';
import { FIGHTS } from './fights.js';
import { foeName, FOES, MET_BYTES, MET_SET } from './foes.js';
import { GOALS, pictureOf, spotOf, standsIn } from './goals.js';
import { AREAS } from './names.js';
import { pack } from './pack.js';
import { mayBeShown } from './spot-pictures.js';
import { STEPS } from './steps.js';
import { stateWith } from './story.fixtures.js';

/* The spot each step is done at: what Next calls it, who is in its picture, and what an enemy leaves. */

describe('the spot of a step', () => {
    it('EB-87: has a name in our own words, which names nobody and no place', () => {
        const names = [
            /* those at home he knows from the start */
            ...[...CAST_BY_FIGURE.values()].flatMap(({ name, from }) =>
                from.length > 0 ? [name] : [],
            ),
            ...FOES.map(({ name }) => name),
            ...BOSSES.flatMap(({ numbers }) => numbers.map(foeName)),
            ...AREAS.keys(),
            ...AREAS.values(),
        ];
        expect(GOALS.size).toBeGreaterThan(50);
        for (const person of GOALS.keys()) {
            const label = spotOf(person);
            expect(label).toMatch(/^[A-Z][^.]{3,30}$/);
            expect(
                names.filter(name => label.includes(name)),
                label,
            ).toEqual([]);
        }
    });

    it('EB-88: every step has a picture of its own, and a stand-in where it has no spot', () => {
        const steps = (pack.catalogue.walkthrough?.chapters ?? []).flatMap(c => c.steps);
        expect(steps.map(({ shows }) => shows)).toEqual(
            STEPS.map(step => [{ icon: pictureOf(step) }]),
        );
        const spotless = STEPS.filter(({ pin }) => pin === undefined);
        expect(spotless.map(({ id }) => id)).toEqual(['step-past']);
        expect(spotless.every(step => standsIn(step) !== undefined)).toBe(true);
    });

    it('EB-88: nobody to fight is in one, nor anybody before the step that he meets them by is over', () => {
        const [figure, { from }] = need(
            [...CAST_BY_FIGURE].find(([, who]) => who.from.some(m => STEPS[3]?.over.includes(m))) ??
                [...CAST_BY_FIGURE].find(([, who]) =>
                    STEPS.some(({ over }) => over.some(mark => who.from.includes(mark))),
                ),
            'nobody is met by a step',
        );
        const at = STEPS.findIndex(({ over }) => over.some(mark => from.includes(mark)));
        const nobody = 0;
        const inStep = (i: number) =>
            mayBeShown(need(STEPS[i], 'no such step'), { id: nobody, looks: figure });
        expect([inStep(at), inStep(at + 1)]).toEqual([false, true]);
        /* somebody who is not of Who is who, and has no name to keep */
        const first = need(STEPS[0], 'no step');
        expect(mayBeShown(first, { id: nobody, looks: 9999 })).toBe(true);
        const { person } = need(FIGHTS[0], 'no fight');
        expect(mayBeShown(first, { id: person, looks: 9999 })).toBe(false);
        /* whom the step's own title calls by what she does */
        const maid = need(
            STEPS.find(({ id }) => id === 'step-maid'),
            'no maid',
        );
        const [electra] = need(
            [...CAST_BY_FIGURE].find(([, who]) => who.name === 'Electra'),
            'nobody',
        );
        expect(mayBeShown(maid, { id: nobody, looks: electra })).toBe(true);
        expect(mayBeShown(maid, { id: person, looks: electra })).toBe(false);
    });
});

describe('what an enemy leaves', () => {
    const rowsOf = (thing: number) =>
        (pack.catalogue.reference ?? [])
            .flatMap(({ entries }) => entries)
            .filter(({ item }) => item === `thing_${thing}`)
            .flatMap(({ rows = [] }) => rows)
            .filter(({ label }) => label === 'Left by');
    const met = (...numbers: number[]) => {
        const bytes = new Array<number>(MET_BYTES).fill(0);
        for (const number of numbers)
            bytes[number >> 3] = (bytes[number >> 3] ?? 0) | (1 << (number & 7));
        const state = stateWith();
        return { ...state, flagSets: { ...state.flagSets, [MET_SET]: bytes } };
    };

    it('EB-89: is told with the thing once he has met that enemy, and no other', () => {
        expect(LEFT_BY.size).toBeGreaterThan(50);
        for (const [thing, foes] of LEFT_BY) {
            const rows = rowsOf(thing);
            expect(rows.map(({ detail }) => detail)).toEqual(foes.map(foeName));
            for (const [i, { revealWhen, detail }] of rows.entries()) {
                const when = need(revealWhen, `${detail} is told from the start`);
                expect(evaluate(when, met()), detail).not.toBe('met');
                const isBoss = BOSSES.some(b => b.numbers.includes(foes[i] ?? -1));
                if (!isBoss) expect(evaluate(when, met(foes[i] ?? 0)), detail).toBe('met');
            }
        }
    });
});
