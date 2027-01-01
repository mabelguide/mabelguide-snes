import { createEvaluationContext, evaluate, findRowPin, resolveNamedConditions } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { madeUpCartridge } from './cartridge.fixtures.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { happened } from './marks.js';
import { pack } from './pack.js';
import { PRESENTS_OPENED } from './presents.js';
import { pinsOf } from './room-pins.js';
import { FakeGame } from './running.fixtures.js';
import { stateWith } from './story.fixtures.js';
import { NOTES_WRITTEN, THING_NOTES } from './thing-notes.js';
import { GIVERS, KEEPERS, openedMark, PRESENTS } from './thing-places.js';
import { THING_NAMES } from './things.js';

/* What each thing does, where it is had and who has one: told only as far as he has been. */

const catalogue = resolveNamedConditions(pack.catalogue);
const things = need(
    catalogue.reference.find(s => s.id === 'things'),
    'no things',
);
const entry = (thing: number) =>
    need(
        things.entries.find(e => e.id === `about-${thing}`),
        `nothing of ${thing}`,
    );
const holds = (condition: Parameters<typeof evaluate>[0] | undefined, marks: readonly number[], held: readonly number[] = []) => {
    const state = { ...stateWith(marks), inventory: held.map(thing => `thing_${thing}`) };
    return condition !== undefined && evaluate(condition, state, createEvaluationContext(catalogue, state)) === 'met';
};
const placesTold = (thing: number, marks: readonly number[]): string[] =>
    (entry(thing).rows ?? [])
        .filter(row => row.label !== 'Only for' && holds(row.revealWhen, marks))
        .map(row => `${row.label}: ${row.detail}`);

const ONETT = 209;
const TWOSON = 210;
const COOKIE = 88;
const MEDAL = 54;

describe('what a thing does', () => {
    it('EB-70: each has one note, by which its Inventory name opens it', () => {
        expect(things.entries).toHaveLength(THING_NAMES.length - 1);
        expect(NOTES_WRITTEN).toBe(THING_NOTES.size);
        for (const [i, { item, title, summary }] of things.entries.entries()) {
            expect(item).toBe(`thing_${i + 1}`);
            expect(title).toBe(THING_NAMES[i + 1]);
            expect(need(summary, title).length, title).toBeGreaterThan(8);
        }
        /* of money and of HP nothing is said by the cartridge's own numbers, but for the bands */
        expect(things.entries.filter(e => /\d/.test(e.summary ?? '')).map(e => e.title)).toEqual([]);
    });
});

describe('where a thing is had', () => {
    it('EB-71: is told a town at a time, as he gets there', () => {
        expect(placesTold(COOKIE, [])).toEqual([]);
        expect(placesTold(COOKIE, [ONETT])).toEqual(['Onett: Sold (Bakery)']);
        expect(placesTold(COOKIE, [ONETT, TWOSON])).toHaveLength(2);
        /* and a thing once he has one, or has been where it is had */
        expect([holds(entry(COOKIE).revealWhen, []), holds(entry(COOKIE).revealWhen, [], [COOKIE])]).toEqual([
            false,
            true,
        ]);
        expect(holds(entry(COOKIE).revealWhen, [ONETT])).toBe(true);
    });

    it('EB-71: what the story has to be far enough for waits for it', () => {
        /* the shack's key: the mayor gives it once the gang is beaten */
        expect(placesTold(170, [ONETT])).toEqual([]);
        expect(placesTold(170, [ONETT, 64])).toEqual(['Onett: From somebody (Town Hall, the mayor’s room)']);
    });

    it('EB-72: opens the Map on a present still shut, then on who gives or sells it', () => {
        const pinAt = (thing: number, marks: readonly number[]) => {
            const state = stateWith(marks);
            return findRowPin(entry(thing).pins, state, createEvaluationContext(catalogue, state))?.pinId;
        };
        const [burger] = [90];
        const inOnett = PRESENTS.filter(p => p.area === 'Onett').flatMap(p => p.presents.filter(([, t]) => t === burger));
        expect(inOnett.length).toBeGreaterThan(1);
        expect(pinAt(burger, [])).toBeUndefined();
        expect(pinAt(burger, [ONETT])).toBe(`present-${inOnett[0]?.[0]}`);
        const opened = inOnett.map(([present]) => openedMark(present));
        expect(pinAt(burger, [ONETT, ...opened.slice(0, 1)])).toBe(`present-${inOnett[1]?.[0]}`);
        expect(pinAt(burger, [ONETT, ...opened])).toBe('shop-33');
        /* somebody who has given theirs away has no more */
        const gives = need(GIVERS.find(g => g.thing === MEDAL), 'nobody gives it');
        expect(pinAt(MEDAL, [ONETT])).toBe(`gives-${gives.id}`);
        expect(pinAt(MEDAL, [ONETT, need(gives.givenMark, 'no mark')])).toBeUndefined();
    });

    it('EB-72: each of them is a place of the Map', () => {
        for (const { id, pins } of things.entries)
            for (const { pinId, locationId } of pins ?? []) {
                const [kind, number] = pinId.split('-');
                const n = Number(number);
                const at =
                    kind === 'present'
                        ? PRESENTS.find(p => p.presents.some(([present]) => present === n))
                        : kind === 'shop'
                          ? KEEPERS.find(k => k.id === n)
                          : GIVERS.find(g => g.id === n);
                expect(at?.place, `${id}: ${pinId}`).toBe(locationId);
            }
    });
});

describe('the presents', () => {
    const list = need(catalogue.collectibles[0], 'no list');

    it('EB-73: each ticks by its own mark, and says its town once he has been there', () => {
        const { entries = [] } = list;
        expect(entries.length).toBe(PRESENTS.reduce((sum, p) => sum + p.presents.length, 0));
        const first = need(entries[0], 'empty');
        expect([holds(first.collectedBy, []), holds(first.revealWhen, [])]).toEqual([false, false]);
        expect([holds(first.collectedBy, [800]), holds(first.revealWhen, [ONETT])]).toEqual([true, true]);
        expect(new Set(entries.map(e => e.id)).size).toBe(entries.length);
    });

    it('EB-73, EB-74: the opened are counted from the save', () => {
        const game = new FakeGame();
        game.mark(800, 801, 976);
        /* one that is no present's */
        game.mark(64);
        const state = need([0, 50, 100].map(frames => ((game.ram[2] = frames), game.look())).at(-1), 'no state');
        expect(state.counters?.[PRESENTS_OPENED]).toBe(3);
    });
});

describe('who is on the Map', () => {
    const floors = new Gazetteer(madeUpCartridge()).floors;
    const gazetteer = new Gazetteer(madeUpCartridge());
    const somebody = need(
        floors.flatMap(f => f.people).find(p => !p.present),
        'nobody',
    );
    const town = need(floors[0], 'no floor');
    const pinsWith = (person: Partial<Floor['people'][number]>) =>
        pinsOf(gazetteer, {
            ...town,
            people: [{ ...somebody, looks: 0, script: 0, thereWhen: null, ...person }],
        }).filter(p => /^(?:who|gives)-/.test(p.id));

    it('EB-75: somebody he has met is named where they are, and only while they are there', () => {
        /* the one who led the gang: met once he is beaten, and there until a mark is made */
        const [pin] = pinsWith({ looks: 153, thereWhen: { mark: 132, isMade: false } });
        expect(pin).toMatchObject({ label: 'Frank', category: 'people', revealWhen: happened(64) });
        expect([[], [64], [64, 132]].map(marks => holds(pin?.hiddenWhen, marks))).toEqual([true, false, true]);
        expect(pinsWith({ looks: 999 })).toEqual([]);
    });

    it('EB-76: who has something for him is marked once he has been there, and ticked as it is given', () => {
        const [pin] = pinsWith({ id: 128 });
        expect(pin).toMatchObject({ id: 'gives-128', label: 'Has something for you', holds: THING_NAMES[MEDAL] });
        expect([[], [ONETT]].map(marks => holds(pin?.hiddenWhen, marks))).toEqual([true, false]);
        expect([[ONETT], [ONETT, 78]].map(marks => holds(pin?.collectedBy, marks))).toEqual([false, true]);
    });

    it('EB-76: one with a name waits with it until the thing is given', () => {
        const pins = pinsWith({ id: 86, looks: 154 });
        expect(pins.map(p => p.id)).toEqual(['gives-86', 'who-86']);
        expect(pins[0]?.label).not.toContain('Pirkle');
        const shown = (marks: readonly number[]) => pins.filter(p => !holds(p.hiddenWhen, marks) && !holds(p.collectedBy, marks)).map(p => p.id);
        expect([shown([ONETT]), shown([ONETT, 64]), shown([ONETT, 64, 80])]).toEqual([[], ['gives-86'], ['who-86']]);
    });
});
