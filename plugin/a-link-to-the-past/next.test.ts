import fs from 'node:fs';
import path from 'node:path';
import {
    createEvaluationContext,
    evaluate,
    findNextStep,
    getChapterStatus,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';
import { STEPS, WALKTHROUGH } from './walkthrough.js';

/* What Missions says is next, over made-up saves and over a whole recorded game. */

const nextIn = (state: GameState): string | undefined =>
    findNextStep(WALKTHROUGH, state, createEvaluationContext(pack.catalogue, state))?.step.id;
const stateOf = (options: FakeGameOptions = {}): GameState =>
    need(new FakeGame(options).state(), 'no state');
const next = (options: FakeGameOptions = {}) => nextIn(stateOf(options));

/* bytes of the save, by the public RAM maps' offsets */
const STEP = 0x3c5;
const FOLLOWER = 0x3cc;
const PENDANTS = 0x374;
const CRYSTALS = 0x37a;
const [BOW, FLUTE, HELPED] = [0x340, 0x34c, 0x3c9];
const PRINCESS_SAFE = { [STEP]: 2 };
const DARK = { [STEP]: 3, [PENDANTS]: 7 };

describe('the step that is next', () => {
    it.each<[string, FakeGameOptions, string]>([
        ['a new game', {}, 'secret-way'],
        ['armed', { save: { [STEP]: 1 } }, 'cell'],
        ['the princess behind him', { save: { [STEP]: 1, [FOLLOWER]: 1 } }, 'sanctuary'],
        ['someone else behind him', { save: { [STEP]: 1, [FOLLOWER]: 4 } }, 'cell'],
        ['the princess safe', { save: PRINCESS_SAFE }, 'eastern'],
        ['in the first palace', { save: PRINCESS_SAFE, rooms: { 0xc9: 1 } }, 'bow'],
        [
            'the bow found',
            { save: { ...PRINCESS_SAFE, [BOW]: 1 }, rooms: { 0xc9: 1 } },
            'eastern-master',
        ],
        ['its pendant', { save: { ...PRINCESS_SAFE, [PENDANTS]: 4 } }, 'boots'],
        ['another pendant alone', { save: { ...PRINCESS_SAFE, [PENDANTS]: 1 } }, 'eastern'],
        ['the wizard beaten', { save: DARK }, 'darkness'],
        ['a crystal out of turn', { save: { ...DARK, [CRYSTALS]: 0x10 } }, 'darkness'],
        ['the first crystal', { save: { ...DARK, [CRYSTALS]: 0x02 } }, 'flippers'],
        ['the flute, its bird asleep', { save: { ...DARK, [CRYSTALS]: 0x76, [FLUTE]: 2 } }, 'bird'],
        ['the bird awake', { save: { ...DARK, [CRYSTALS]: 0x76, [FLUTE]: 3 } }, 'ether'],
        ['all the crystals', { save: { ...DARK, [CRYSTALS]: 0x7f } }, 'smith'],
        [
            'the seventh palace won before the fifth',
            { save: { ...DARK, [CRYSTALS]: 0x7f & ~0x04 } },
            'ice',
        ],
        ['the smith home', { save: { ...DARK, [CRYSTALS]: 0x7f, [HELPED]: 0x20 } }, 'silver'],
        [
            'silver arrows',
            { save: { ...DARK, [CRYSTALS]: 0x7f, [HELPED]: 0x20, [BOW]: 4 } },
            'tower',
        ],
        ['the way into the pyramid', { save: DARK, areas: { 0x5b: 0x20 } }, 'ganon'],
    ])('ALTTP-50: %s', (_, options, step) => {
        expect(next(options)).toBe(step);
    });

    it('ALTTP-50: is the last one to the end, which the game keeps no word of', () => {
        const state = stateOf({ save: DARK, areas: { 0x5b: 0x20 } });
        const context = createEvaluationContext(pack.catalogue, state);
        const open = STEPS.filter(s => s.over.length === 0).map(s => s.id);
        expect(open).toEqual(['ganon']);
        const [end, ...before] = [...WALKTHROUGH.chapters].reverse();
        expect(before.map(c => getChapterStatus(c, state, context))).toEqual([
            'done',
            'done',
            'done',
        ]);
        expect(need(end, 'no chapters').steps.at(-1)).not.toHaveProperty('done');
    });

    /* Turtle Rock asks for the Quake medallion and nothing of the other palaces; the tower asks for all seven */
    it.each([0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40])(
        'ALTTP-53: whichever crystal is left, %i, what is next is of its palace, never past it',
        left => {
            const step = need(next({ save: { ...DARK, [CRYSTALS]: 0x7f & ~left } }), 'nothing next');
            const [, , crystals] = WALKTHROUGH.chapters;
            expect(need(crystals, 'no chapter').steps.map(s => s.id)).toContain(step);
        },
    );

    it('ALTTP-51: a chapter is named only once the one before it is behind him', () => {
        const named = (options: FakeGameOptions) => {
            const state = stateOf(options);
            const context = createEvaluationContext(pack.catalogue, state);
            return WALKTHROUGH.chapters
                .filter(c => !c.revealWhen || evaluate(c.revealWhen, state, context) === 'met')
                .map(c => c.id);
        };
        expect(named({})).toEqual(['night']);
        /* a thing of a later chapter found early names none */
        expect(named({ save: { [PENDANTS]: 7, 0x345: 1, 0x356: 1 } })).toEqual(['night']);
        expect(named({ save: PRINCESS_SAFE })).toEqual(['night', 'pendants']);
        expect(named({ save: DARK })).toEqual(['night', 'pendants', 'crystals']);
        expect(named({ save: { ...DARK, [CRYSTALS]: 0x7f } })).toHaveLength(4);
    });

    it('ALTTP-51: nothing at all is said on the title', () => {
        const state = stateOf({ module: 1, save: DARK });
        const context = createEvaluationContext(pack.catalogue, state);
        for (const chapter of WALKTHROUGH.chapters)
            expect(getChapterStatus(chapter, state, context)).not.toBe('done');
    });
});

const SNAPSHOTS = process.env.ALTTP_SNAPSHOTS;
describe.runIf(SNAPSHOTS)('a recorded game', () => {
    it('ALTTP-50: each chapter’s end leaves every step before the next one done', () => {
        const folder = SNAPSHOTS ?? '';
        const nexts = fs
            .readdirSync(folder)
            .sort()
            .map(name => {
                const game = new FakeGame();
                game.ram.set(fs.readFileSync(path.join(folder, name)));
                game.ram[0x10] = 0x09;
                return nextIn(need(game.state(), 'nothing read'));
            });
        const order = STEPS.map(s => s.id);
        const places = nexts.map(id => order.indexOf(id ?? ''));
        expect(places).not.toContain(-1);
        expect(places).toEqual([...places].sort((a, b) => a - b));
        expect(nexts.at(-1)).toBe('ganon');
        expect(new Set(nexts).size).toBeGreaterThan(9);
    });
});
