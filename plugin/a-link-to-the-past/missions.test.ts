import { createEvaluationContext, evaluate, type Condition } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ITEMS } from './items.js';
import { MISSION_SECTIONS, MISSIONS } from './missions.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';
import { STEPS } from './walkthrough.js';

const isMet = (condition: Condition | undefined, options: FakeGameOptions) => {
    const state = need(new FakeGame(options).state(), 'no state');
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(condition, 'no condition'), state, context) === 'met';
};
const mission = (id: string) =>
    need(
        MISSIONS.find(m => m.id === id),
        `no mission ${id}`,
    );
const save = (at: number, value: number): FakeGameOptions => ({ save: { [at]: value } });
const HELPED = 0x3c9;
const pieces = (count: number): FakeGameOptions => ({
    /* nine in the open, three of them here, are enough to count by */
    areas: Object.fromEntries([3, 5, 40].slice(0, count).map(area => [area, 0x40])),
});

/* what the save has just before each is done, and once it is; by the public maps of the save */
const DONE: ReadonlyArray<readonly [string, before: FakeGameOptions, after: FakeGameOptions]> = [
    ['powder', save(0x344, 1), save(0x344, 2)],
    ['half-magic', save(0x344, 2), save(0x37b, 1)],
    ['net', save(0x35c, 2), save(0x34d, 1)],
    ['bottle-merchant', save(HELPED, 1), save(HELPED, 2)],
    ['bottle-inn', { rooms: { 0x103: 0x2f } }, { rooms: { 0x103: 0x18 } }],
    ['bottle-camper', save(HELPED, 2), save(HELPED, 1)],
    ['bottle-chest', save(HELPED, 0x20), save(HELPED, 0x30)],
    ['boomerang', save(0x341, 1), save(0x341, 2)],
    ['shield', save(0x35a, 1), save(0x35a, 2)],
    ['tempered', save(0x359, 2), save(0x359, 3)],
    ['golden', save(0x359, 3), save(0x359, 4)],
    ['bombos', save(0x348, 1), save(0x347, 1)],
    ['cape', save(0x354, 2), save(0x352, 1)],
    ['byrna', save(0x350, 1), save(0x351, 1)],
    ['blue-mail', { rooms: { 0x9e: 0xf } }, save(0x35b, 1)],
    ['red-mail', save(0x35b, 1), save(0x35b, 2)],
    ['bomb-bag', save(0x370, 6), save(0x370, 7)],
    ['quiver', save(0x371, 6), save(0x371, 7)],
];

describe('side goals', () => {
    it('ALTTP-75: each is ticked by the save', () => {
        /* the last is ticked by the list of heart pieces, which has its own test */
        expect(MISSIONS.map(m => m.id)).toEqual([...DONE.map(([id]) => id), 'heart-pieces']);
        for (const [id, before, after] of DONE) {
            expect(isMet(mission(id).done, before), `${id} before`).toBe(false);
            expect(isMet(mission(id).done, after), id).toBe(true);
            /* and what is done is named */
            expect(isMet(mission(id).revealWhen, after), id).toBe(true);
        }
        expect(isMet(mission('heart-pieces').done, pieces(3))).toBe(false);
    });

    it('ALTTP-75: a sword at the smiths’ isn’t a stronger one yet', () => {
        expect(isMet(mission('tempered').done, save(0x359, 0xff))).toBe(false);
    });

    it('ALTTP-76: at the start none is named but the count of heart pieces', () => {
        expect(MISSIONS.filter(m => isMet(m.revealWhen, {})).map(m => m.id)).toEqual(['heart-pieces']);
        const shown = MISSION_SECTIONS.filter(s => isMet(s.revealWhen, {})).map(s => s.section);
        expect(shown).toEqual(['Bigger and better']);
    });

    it('ALTTP-76: one is named once he has met who or what it is about', () => {
        const named = (options: FakeGameOptions) =>
            MISSIONS.filter(m => isMet(m.revealWhen, options)).map(m => m.id);
        expect(named({ area: 0x18 })).toContain('bottle-merchant');
        expect(named({ rooms: { 0x102: 2 } })).toContain('net');
        expect(named(save(0x344, 1))).toContain('powder');
        /* handed over, and the powder not made yet: when he has to be told to come back */
        const brewing = { rooms: { 0x109: 0x80 } };
        expect(named(brewing)).toContain('powder');
        expect(isMet(mission('powder').done, brewing)).toBe(false);
        expect(named({ rooms: { 0x109: 0x70 } })).not.toContain('powder');
        expect(named({ rooms: { 0x114: 2 } })).toEqual(expect.arrayContaining(['boomerang', 'shield']));
        /* the cape by either way there is to it: no picture, for the other way has things he may not know */
        expect(MISSIONS.find(m => m.id === 'cape')).not.toHaveProperty('shows');
        expect(named(save(0x354, 2))).toContain('cape');
        expect(named({ save: { 0x342: 1, 0x353: 2, 0x355: 1 } })).toContain('cape');
        for (const lacking of [0x342, 0x353, 0x355])
            expect(named({ save: { 0x342: 1, 0x353: 2, 0x355: 1, [lacking]: 0 } })).not.toContain('cape');
        /* its part of Missions with it */
        const [trades] = MISSION_SECTIONS;
        expect(isMet(trades?.revealWhen, { area: 0x18 })).toBe(true);
    });

    it('ALTTP-77: what one needs names nothing he may not have met', () => {
        /* every dungeon has a big key, and says so */
        const names = ITEMS.map(item => item.label.toLowerCase()).filter(n => n !== 'big key');
        let looked = 0;
        for (const { id, needsText } of MISSIONS) {
            if (needsText === undefined) continue;
            looked++;
            expect(names.filter(name => needsText.toLowerCase().includes(name)), id).toEqual(
                id === 'powder' ? ['mushroom'] : [],
            );
        }
        expect(looked).toBeGreaterThan(14);
    });
});

describe('what a step of the story needs', () => {
    it('ALTTP-77: is only what a step before it gives', () => {
        const gives = STEPS.map(({ over: [first] }) => (first && 'has' in first ? first.has : undefined));
        /* a dungeon's master leaves its pendant */
        const PENDANTS: Readonly<Record<string, string>> = {
            'eastern-master': 'pendant_of_courage',
            'desert-master': 'pendant_of_power',
            'hera-master': 'pendant_of_wisdom',
        };
        const given = new Set<string>();
        let looked = 0;
        for (const [i, { id, needs = [] }] of STEPS.entries()) {
            for (const item of needs) expect([...given], `${id} needs ${item}`).toContain(item);
            looked += needs.length;
            const thing = gives[i] ?? PENDANTS[id];
            if (thing !== undefined) given.add(thing);
        }
        expect(looked).toBeGreaterThan(30);
    });
});
