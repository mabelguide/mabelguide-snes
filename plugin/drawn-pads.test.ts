import type { ReferenceEntry } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import plugin from './live.js';

/*
 * Beside a drawn pad the page shows a row's `short` and its `detail`, never its label. A direction that only the
 * label gives is lost there: "Crouch", and not a word of Down (Super Metroid, 2027-01-02).
 */

type Row = NonNullable<ReferenceEntry['rows']>[number];

const DIRECTIONS = ['up', 'down', 'left', 'right'];
const directionsIn = (words: string): string[] =>
    DIRECTIONS.filter(way => new RegExp(`\\b${way}\\b`, 'i').test(words));

/** The directions a row's label asks for and its page doesn't: one is on the pad itself, two or more open the detail. */
function directionsLost({ label, detail, buttons = [], with: held = [], withDirection }: Row): string[] {
    if (![...buttons, ...held].includes('dpad')) return [];
    const asked = directionsIn(label);
    const [opening = ''] = detail.split(':');
    const given = asked.length === 1 ? [withDirection?.toLowerCase()] : directionsIn(opening);
    return asked.filter(way => !given.includes(way));
}

describe('the rows beside a drawn pad', () => {
    it('SMETROID-48: a direction that only the label gives is missed', () => {
        const crouch: Row = { label: 'Down', buttons: ['dpad'], short: 'Crouch', detail: 'Crouch. Up is the way back' };
        const walk: Row = { label: 'Left, Right', buttons: ['dpad'], short: 'Walk', detail: 'Walk. As a ball: roll' };
        expect(directionsLost(crouch)).toEqual(['down']);
        expect(directionsLost({ ...crouch, withDirection: 'down' })).toEqual([]);
        expect(directionsLost(walk)).toEqual(['left', 'right']);
        expect(directionsLost({ ...walk, detail: 'Left or right: walk' })).toEqual([]);
    });

    it('SMETROID-48: every direction a row needs reaches the page, in every game with a drawn pad', () => {
        const pages = plugin.packs.flatMap(({ id, catalogue }) =>
            catalogue.reference.filter(({ pad }) => pad !== undefined).map(page => ({ id, page })),
        );
        expect(pages.map(({ id }) => id)).toContain('super-metroid');
        const lost = pages.flatMap(({ id, page }) =>
            page.entries
                .flatMap(({ rows = [] }) => rows)
                .flatMap(row => directionsLost(row).map(way => `${id}, ${row.label}: ${way}`)),
        );
        expect(lost).toEqual([]);
    });
});
