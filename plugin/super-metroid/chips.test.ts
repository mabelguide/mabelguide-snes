import { createEvaluationContext, evaluate, getActiveChips, namesMatcher } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { CHIPS } from './chips.js';
import { BOSSES } from './foes.js';
import { ITEMS } from './items.js';
import { FOUND_LISTS, KINDS } from './kinds.js';
import { namesItem } from './lists.fixtures.js';
import { REFERENCE } from './manual.js';
import { pack } from './pack.js';
import { PLACES } from './places.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const stateOf = (options: FakeGameOptions) => need(new FakeGame(options).state(), 'no state');
const offered = (options: FakeGameOptions = {}) => {
    const state = stateOf(options);
    return getActiveChips(pack.catalogue, state, { location: 'Brinstar' });
};
const ids = (options?: FakeGameOptions) => offered(options).map(c => c.id);
const IN_THE_AREA = PLACES.findIndex(p => p.id === 'brinstar');
const [CERES, TITLE] = [6, 1];
const ESCAPE = { [0xd821]: 0x40 };
const AWAKE = { [0xd820]: 1 };

/* the entries of Ref a question names, that its page shows by name now: what Chat sends with it */
const sentWith = (prompt: string, options: FakeGameOptions): string[] => {
    const state = stateOf(options);
    const context = createEvaluationContext(pack.catalogue, state);
    return REFERENCE.flatMap(section => section.entries)
        .filter(({ done, revealWhen }) => {
            const when = done ?? revealWhen;
            return when === undefined || evaluate(when, state, context) === 'met';
        })
        .filter(({ title }) => namesMatcher([title])(prompt))
        .map(e => e.id);
};
const promptOf = (id: string, options: FakeGameOptions) =>
    need(offered(options).find(c => c.id === id), `${id} isn't offered`).prompt;

describe('the questions Chat offers', () => {
    it('SMETROID-50: a new game is asked of doors and walls, and out of play nothing is', () => {
        expect(ids({ area: IN_THE_AREA })).toEqual(['doors', 'wall-jump']);
        expect(ids({ doing: TITLE })).toEqual([]);
        expect(ids({ area: CERES, room: 0xdf45 })).toEqual([]);
    });

    it.each(BOSSES.map(b => [b.name, b] as const))(
        'SMETROID-50: %s is asked of in its room until beaten, with how to beat it',
        (name, { id, room, how }) => {
            const there: FakeGameOptions = { area: room.area, room: room.id };
            expect(ids(there)[0]).toBe(`beat-${id}`);
            expect(promptOf(`beat-${id}`, there)).toContain(name);
            expect(pack.describeState?.(stateOf(there))).toContain(`In this room is ${name}. ${how}`);
            expect(offered(there)[0]?.label).toBe(`How do I beat ${name}?`);
            const beaten = { ...there, bytes: { [0xd828 + room.area]: 7, ...ESCAPE } };
            expect(ids(beaten)).not.toContain(`beat-${id}`);
            expect(pack.describeState?.(stateOf(beaten)).join()).not.toContain(name);
            expect(ids({ ...there, room: 0x91f8 })).not.toContain(`beat-${id}`);
        },
    );

    it('SMETROID-50: where to fill up is asked when she is low, by the name of the pin that does', () => {
        const low = { area: IN_THE_AREA, words: { 0x9c2: 30 } };
        expect(ids(low)[0]).toBe('fill-up');
        expect(promptOf('fill-up', low)).toContain('Energy refill');
        expect(promptOf('fill-up', low)).toContain('down to 30, in Brinstar');
        expect(sentWith(promptOf('fill-up', low), low)).toEqual(['energy']);
        expect(ids({ area: IN_THE_AREA, words: { 0x9c2: 31 } })).not.toContain('fill-up');
    });

    it('SMETROID-50: doors are asked of until she can open each, with all five', () => {
        const early = { area: IN_THE_AREA };
        const doors = ['door-blue', 'door-red', 'door-green', 'door-yellow', 'door-grey'];
        expect(sentWith(promptOf('doors', early), early)).toEqual(doors);
        for (const bit of need(KINDS.at(-1), 'no power bombs').bits)
            expect(ids({ ...early, bytes: { [0xd870 + (bit >> 3)]: 1 << (bit & 7) } })).not.toContain('doors');
    });

    it('SMETROID-50: what is left here is asked once the planet is awake, and the way out at the end', () => {
        expect(ids({ area: IN_THE_AREA, bytes: AWAKE })).toContain('left-here');
        expect(ids({ area: IN_THE_AREA })).not.toContain('left-here');
        expect(ids({ area: 0, bytes: { ...AWAKE, ...ESCAPE } })).toEqual(['way-out']);
    });

    it('SMETROID-50: a move is asked of while it is of use, with its page and its buttons', () => {
        const [plain, fast] = [{ area: IN_THE_AREA }, { area: IN_THE_AREA, words: { 0x9a4: 0x2000 } }];
        expect(sentWith(promptOf('wall-jump', plain), plain)).toEqual(['wall-jump']);
        expect(ids(plain)).not.toContain('fly-up');
        expect(sentWith(promptOf('fly-up', fast), fast)).toEqual(['shinespark']);
        expect(ids(fast)).not.toContain('wall-jump');
        expect(ids({ area: IN_THE_AREA, words: { 0x9a4: 0x0200 } })).not.toContain('wall-jump');
    });

    it('SMETROID-50: the app asks of no kind by its list’s long title, which would take every place', () => {
        const labels = new Set(KINDS.map(k => k.label));
        expect(FOUND_LISTS.filter(({ noun }) => labels.has(noun))).toEqual([]);
    });

    it('SMETROID-50: with a question go her place, what she holds, her counts and the step that is next', () => {
        const state = stateOf({ area: IN_THE_AREA, words: { 0x9a4: 4, 0x9a2: 4, 0x9c6: 3, 0x9c8: 5 } });
        expect(state).toMatchObject({ locationId: 'brinstar', inventory: ['morph_ball'] });
        expect(pack.describeState?.(state)).toEqual(['99 of 99 energy', '3 of 5 Missiles']);
        const steps = pack.catalogue.walkthrough?.chapters.flatMap(c => c.steps) ?? [];
        const context = createEvaluationContext(pack.catalogue, state);
        expect(steps.find(s => !s.done || evaluate(s.done, state, context) !== 'met')?.title).toBeTruthy();
    });

    it('SMETROID-35: no question names a thing she can find', () => {
        const words = CHIPS.map(c => `${c.label} ${c.prompt}`);
        expect(ITEMS.filter(({ label }) => words.some(w => namesItem(w, label)))).toEqual([]);
    });
});
