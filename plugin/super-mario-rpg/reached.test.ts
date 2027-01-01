import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { HIDDEN_LIST } from './item-guide.js';
import type { Mark } from './marks.js';
import { PLACES } from './places.js';
import { reachedWhen } from './reached.js';
import { STEPS, type Step } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';

const CAN_BE_LEFT_OUT = ['vista-hill', 'casino'];

describe('where he has been, by the save alone', () => {
    const reachedWith = (marks: readonly Mark[]): string[] => {
        const state = stateWith(marks);
        return PLACES.flatMap(({ id }) => {
            const when = reachedWhen(id);
            return when && evaluate(when, state) === 'met' ? [id] : [];
        });
    };
    /* by hand from the steps' rooms: the places that begin to count as each step ends */
    const NEW: Partial<Record<Step['id'], readonly string[]>> = {
        'step-keep': ['bowsers-keep'],
        'step-pad': ['marios-pad'],
        'step-way': ['mushroom-way'],
        'step-chancellor': ['mushroom-kingdom'],
        'step-thief': ['bandits-way'],
        'step-sewers': ['kero-sewers'],
        'step-river': ['midas-river'],
        'step-sage': ['tadpole-pond'],
        'step-rose-town': ['rose-way', 'rose-town'],
        'step-maze': ['forest-maze'],
        'step-mines': ['moleville', 'moleville-mines'],
        'step-door': ['booster-pass', 'booster-tower'],
        'step-chapel': ['marrymore'],
        'step-star-hill': ['star-hill'],
        'step-elder': ['seaside-town'],
        'step-dive': ['sea'],
        'step-password': ['sunken-ship'],
        'step-desert': ['lands-end', 'belome-temple'],
        'step-landlady': ['monstro-town'],
        'step-valley': ['bean-valley'],
        'step-statue-maker': ['nimbus-land'],
        'step-nest': ['nimbus-castle'],
        'step-dragon': ['barrel-volcano'],
        'step-doors': ['bowsers-keep-inside'],
        'step-clock': ['weapon-world'],
        'step-clerk': ['factory'],
    };

    it.each([
        ['first', 0],
        ['last', -1],
    ] as const)('SMRPG-48: at every step these places count and no other, by the %s mark of each', (_, which) => {
        const marks: Mark[] = [];
        const places: string[] = [];
        expect(reachedWith(marks)).toEqual([]);
        for (const { id, over } of STEPS) {
            marks.push(...over.slice(which).slice(0, 1));
            places.push(...(NEW[id] ?? []));
            expect(reachedWith(marks).sort(), id).toEqual([...places].sort());
        }
        /* the vault and the isle wait for the mark of the pipe between them, and that says nothing of another place */
        expect(places).toHaveLength(PLACES.length - CAN_BE_LEFT_OUT.length - 2);
        expect(reachedWith([...marks, '706E.5']).sort()).toEqual([...places, 'pipe-vault', 'yoster-isle'].sort());
        expect(reachedWith(['706E.5'])).toEqual(['pipe-vault', 'yoster-isle']);
    });

    it('SMRPG-48: those he can leave out never do', () => {
        expect(PLACES.filter(({ id }) => !reachedWhen(id)).map(({ id }) => id)).toEqual(CAN_BE_LEFT_OUT);
    });

    it('SMRPG-39, SMRPG-48: a hidden chest he is told of is in a place that counts', () => {
        const state = stateWith([...moments().flatMap(({ step }) => step.over.slice(0, 1)), '706E.5']);
        for (const { locationId } of need(HIDDEN_LIST.entries, 'no rows')) {
            const when = need(reachedWhen(need(locationId, 'no place')), `${locationId} never counts`);
            expect(evaluate(when, state), locationId).toBe('met');
        }
    });
});
