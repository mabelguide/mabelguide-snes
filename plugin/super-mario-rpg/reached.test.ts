import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { HIDDEN_LIST } from './item-guide.js';
import { floorWith, PLACES } from './places.js';
import { reachedWhen } from './reached.js';
import { STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';

describe('where he has been, by the save alone', () => {
    const reachedAt = (index: number): string[] => {
        const state = stateWith(need(moments()[index], 'no such step').marks);
        return PLACES.flatMap(({ id }) => {
            const when = reachedWhen(id);
            return when && evaluate(when, state) === 'met' ? [id] : [];
        });
    };

    it('SMRPG-48: a place counts once a step that ends in it is over, and from then on', () => {
        expect(reachedAt(0)).toEqual([]);
        for (const [i, { room }] of STEPS.entries()) {
            const here = need(floorWith(room), `${room}`).place.id;
            for (let later = i + 1; later < STEPS.length; later++) expect(reachedAt(later), `${later}`).toContain(here);
        }
    });

    it('SMRPG-48: those he can leave out never do', () => {
        expect(PLACES.filter(({ id }) => !reachedWhen(id)).map(({ id }) => id)).toEqual([
            'yoster-isle',
            'vista-hill',
            'casino',
        ]);
    });

    it('SMRPG-39, SMRPG-48: a hidden chest he is told of is in a place that counts, or in one he can leave out', () => {
        const state = stateWith(moments().flatMap(({ step }) => step.over.slice(0, 1)));
        for (const { locationId } of need(HIDDEN_LIST.entries, 'no rows')) {
            const when = reachedWhen(need(locationId, 'no place'));
            if (when) expect(evaluate(when, state), locationId).toBe('met');
            else expect(locationId).toBe('yoster-isle');
        }
    });
});
