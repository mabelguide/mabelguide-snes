import {
    createEvaluationContext,
    evaluate,
    filterHintGraph,
    findNextStep,
    HintGraphSchema,
    getChapterStatus,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import hintsFile from '../registry/games/super-metroid/hints.json';
import { hintGraph } from './hint-graph.js';
import { HINTS } from './hints.js';
import { nextFlag } from './next.js';
import { PLACES } from './places.js';
import { BOSSES, metBoss, pageOfBoss } from './foes.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';
import { STEPS, WALKTHROUGH } from './walkthrough.js';

/* What Missions says is next, over made-up saves: in the usual order, and in others. */

/** A save: the bits it has, by the game's own numbers, written out rather than taken from the pack. */
interface Save {
    readonly gear?: number;
    readonly beams?: number;
    readonly items?: readonly number[];
    readonly events?: readonly number[];
    /** by area, then the fight's bit */
    readonly beaten?: ReadonlyArray<readonly [area: number, mask: number]>;
    readonly area?: number;
}

function stateOf(save: Save): GameState {
    const bytes: Record<number, number> = {};
    const set = (at: number, mask: number) => {
        bytes[at] = (bytes[at] ?? 0) | mask;
    };
    for (const bit of save.items ?? []) set(0xd870 + (bit >> 3), 1 << (bit & 7));
    for (const bit of save.events ?? []) set(0xd820 + (bit >> 3), 1 << (bit & 7));
    for (const [area, mask] of save.beaten ?? []) set(0xd828 + area, mask);
    const { gear = 0, beams = 0, area = 0 } = save;
    const words = { 0x9a4: gear, 0x9a8: beams };
    return need(new FakeGame({ area, bytes, words }).state(), 'no state');
}
const context = (state: GameState) => createEvaluationContext(pack.catalogue, state);
/** Each way a condition can hold, as a state where nothing else has happened. */
function holding(condition: Condition): GameState[] {
    const none = stateOf({});
    if ('any' in condition) return condition.any.flatMap(holding);
    if ('has' in condition) return [{ ...none, inventory: [condition.has] }];
    if ('flag' in condition) return [{ ...none, flags: { ...none.flags, [condition.flag]: true } }];
    if ('bit' in condition) {
        const { set, index, mask } = condition.bit;
        const bytes = [...need(none.flagSets?.[set], `no ${set}`)];
        bytes[index] = mask;
        return [{ ...none, flagSets: { ...none.flagSets, [set]: bytes } }];
    }
    /* all of several: the rooms of Metroids, whose step names no boss */
    if ('all' in condition) return [];
    throw new Error(`a step ends on ${JSON.stringify(condition)}`);
}
const next = (save: Save): string | undefined => {
    const state = stateOf(save);
    return findNextStep(WALKTHROUGH, state, context(state))?.step.id;
};

const [KRAID, PHANTOON, DRAYGON, RIDLEY] = [
    [1, 1],
    [3, 1],
    [4, 1],
    [2, 1],
] as const;
const FOUR = [KRAID, PHANTOON, DRAYGON, RIDLEY];
const BALL = 0x0004;
const EARLY = { gear: 0x1004, items: [26, 34, 7], events: [0], beaten: [[0, 4]] } as const;
/* every thing there is to wear, and every beam */
const ALL_GEAR = 0xf32f;
const ALL_BEAMS = 0x100f;
const RICH = { ...EARLY, gear: ALL_GEAR, beams: ALL_BEAMS, items: [26, 34, 7, 14, 40] };
const WITH_SUPERS = { ...EARLY, items: [26, 34, 7, 14] };
const WITH_POWER_BOMBS = { ...EARLY, items: [26, 34, 7, 14, 40] };

describe('the step that is next', () => {
    it.each<[string, Save, string]>([
        ['on the station', { area: 6 }, 'station'],
        ['just landed', {}, 'lift'],
        ['down the first lift', { area: 1 }, 'ball'],
        ['with the ball', { gear: BALL }, 'missiles'],
        ['the first missiles', { gear: BALL, items: [26, 34] }, 'bombs'],
        ['other missiles alone are not those', { gear: BALL, items: [26, 25] }, 'missiles'],
        ['the bombs', EARLY, 'charge'],
        ['the charge beam', { ...EARLY, beams: 0x1000 }, 'plant'],
        ['super missiles, and no charge beam', { ...WITH_SUPERS }, 'boots'],
        ['the boots', { ...WITH_SUPERS, gear: 0x1104 }, 'giant'],
        [
            'the giant beaten',
            { ...WITH_SUPERS, gear: 0x1104, beaten: [[0, 4], KRAID] },
            'varia',
        ],
        [
            'the first suit',
            { ...WITH_SUPERS, gear: 0x1105, beaten: [[0, 4], KRAID] },
            'speed',
        ],
        [
            'the speed booster',
            { ...WITH_SUPERS, gear: 0x3105, beaten: [[0, 4], KRAID] },
            'ice',
        ],
        [
            'the ice beam',
            { ...WITH_SUPERS, gear: 0x3105, beams: 3, beaten: [[0, 4], KRAID] },
            'power-bombs',
        ],
        [
            'power bombs',
            {
                ...WITH_POWER_BOMBS,
                gear: 0x3105,
                beams: 2,
                beaten: [[0, 4], KRAID],
            },
            'big-red',
        ],
        [
            'the Grappling Beam',
            { ...WITH_POWER_BOMBS, gear: 0x7105, beams: 2, beaten: [[0, 4], KRAID] },
            'wave',
        ],
        ['everything there is, and no fight won', RICH, 'giant'],
        ['the last statue left', { ...RICH, beaten: FOUR }, 'statues'],
        ['the way down open', { ...RICH, beaten: FOUR, events: [0, 0x0a] }, 'metroids'],
        [
            'no Metroid left',
            { ...RICH, beaten: FOUR, events: [0, 0x0a, 0x10, 0x11, 0x12, 0x13] },
            'brain',
        ],
        ['running', { ...RICH, beaten: [...FOUR, [5, 2]], events: [0, 0x0a, 0x0e] }, 'home'],
    ])('SMETROID-30: %s', (_, save, step) => {
        expect(next(save)).toBe(step);
    });

    it.each([
        ['the giant', KRAID, 'giant'],
        ['the ghost', PHANTOON, 'ghost'],
        ['the one in the water', DRAYGON, 'sea'],
        ['the thief', RIDLEY, 'thief'],
    ] as const)('SMETROID-31: whichever of the four is left, here %s, is next', (_, left, step) => {
        const beaten = [...FOUR.filter(b => b !== left)];
        expect(next({ ...RICH, beaten, events: [0, 0x0b, 0x0c] })).toBe(step);
    });

    it('SMETROID-31: things found early are not asked for again, and nothing before them is lost', () => {
        /* the speed booster without the first suit, before the giant */
        const early = { ...WITH_SUPERS, gear: 0x3004 };
        expect(next(early)).toBe('giant');
        expect(next({ ...early, beaten: [[0, 4], KRAID] })).toBe('varia');
        /* the ghost before the giant: what the wreck gives is after him */
        expect(next({ ...early, items: WITH_POWER_BOMBS.items, beaten: [[0, 4], PHANTOON] })).toBe('giant');
        /* down there with no way to freeze anything */
        const cold = { ...RICH, beams: 0x1000, beaten: FOUR, events: [0, 0x0a] };
        expect(next(cold)).toBe('cold');
    });

    it('SMETROID-37: a step lasts until what it warns of is behind her', () => {
        const armed = { gear: 0x1004, items: [26, 34, 7], events: [0] };
        /* she holds the bombs, and what held them has just got up */
        expect(next(armed)).toBe('bombs');
        expect(next({ ...armed, beaten: [[0, 4]] })).toBe('charge');
        /* the one in the ceiling is dead, and what she came for lies further on */
        const plant = [[0, 4], [1, 2]] as const;
        expect(next({ ...EARLY, beams: 0x1000, beaten: plant })).toBe('plant');
        expect(next({ ...WITH_SUPERS, beaten: plant })).toBe('boots');
    });

    it('SMETROID-37: nobody is kept at a step she got round', () => {
        const past = { gear: 0x1004, items: [26, 34, 7], events: [0] };
        /* out of the statue's room with it still standing, and on */
        expect(next({ ...past, beams: 0x1000 })).toBe('plant');
        expect(next({ ...past, items: [...past.items, 14] })).toBe('boots');
        /* power bombs, which nobody has so early but by another way */
        expect(next({ ...past, items: [...past.items, 40] })).toBe('charge');
        /* super missiles from another place than the step's own, or none at all and the giant dead */
        expect(next({ ...EARLY, items: [...EARLY.items, 31] })).toBe('boots');
        expect(next({ ...EARLY, beaten: [[0, 4], KRAID] })).toBe('varia');
    });

    it('SMETROID-37: played in the usual order every step comes up once, in turn', () => {
        const [has, seen]: [{ -readonly [K in 'gear' | 'beams']: number } & { items: number[]; events: number[]; beaten: [number, number][] }, string[]] = [
            { gear: 0, beams: 0, items: [], events: [], beaten: [] },
            [need(next({ area: 6 }), 'nothing is next')],
        ];
        const look = (area = 1) => {
            const step = next({ ...has, area });
            if (step !== undefined && step !== seen.at(-1)) seen.push(step);
        };
        const way: ReadonlyArray<() => void> = [
            () => (has.gear |= 0x0004),
            () => has.items.push(34),
            () => has.events.push(0x00),
            () => (has.gear |= 0x1000),
            () => has.beaten.push([0, 4]),
            () => (has.beams |= 0x1000),
            () => has.beaten.push([1, 2]),
            () => has.items.push(14),
            () => (has.gear |= 0x0100),
            () => has.beaten.push([1, 1]),
            () => (has.gear |= 0x0001),
            () => (has.gear |= 0x2000),
            () => (has.beams |= 0x0002),
            () => has.items.push(40),
            () => has.beaten.push([2, 2]),
            () => (has.gear |= 0x4000),
            () => (has.beams |= 0x0001),
            () => has.beaten.push([3, 1]),
            () => (has.gear |= 0x0020),
            () => has.events.push(0x0b),
            () => has.beaten.push([4, 2]),
            () => has.beaten.push([4, 1]),
            () => (has.gear |= 0x0200),
            () => has.events.push(0x0c),
            () => has.beaten.push([2, 4]),
            () => (has.gear |= 0x0008),
            () => has.beaten.push([2, 1]),
            () => has.events.push(0x0a),
            () => has.events.push(0x10, 0x11, 0x12, 0x13),
            () => has.events.push(0x02),
            () => has.events.push(0x0e),
        ];
        look(0);
        look();
        for (const go of way) {
            go();
            look();
        }
        /* she has had the beam the end asks for since long before */
        expect(seen).toEqual(STEPS.map(s => s.id).filter(id => id !== 'cold'));
    });

    it('SMETROID-30: a step that gives her something is drawn with it, though a fight ends it', () => {
        const shown = new Map(WALKTHROUGH.chapters.flatMap(c => c.steps).map(s => [s.id, s.shows]));
        expect(shown.get('bombs')).toEqual([{ item: 'bombs' }]);
        expect(shown.get('ice')).toEqual([{ item: 'ice_beam' }]);
        /* and one that gives her nothing with whom it is against */
        expect(shown.get('giant')).toEqual([{ actor: 'kraid' }]);
    });

    it('SMETROID-54: a step that is done without its boss being met shows nobody', () => {
        const shown = new Map(WALKTHROUGH.chapters.flatMap(c => c.steps).map(s => [s.id, s.shows]));
        const actorOf = (id: string) =>
            shown.get(id)?.flatMap(s => (typeof s === 'object' && 'actor' in s ? [s.actor] : [])) ?? [];
        const spoilt = STEPS.flatMap(({ id, over }) =>
            actorOf(id).flatMap(actor => {
                const boss = BOSSES.find(({ name }) => pageOfBoss(name) === actor);
                if (!boss) return [];
                /* the escape ends every step too, and can't begin before the four are beaten */
                return over
                    .flatMap(holding)
                    .filter(state => evaluate(metBoss(boss), state) !== 'met')
                    .map(() => `${id}: ${actor}`);
            }),
        );
        expect(spoilt).toEqual([]);
        /* it looked at some, and at all but these, who live where nobody gets past (cartridge.test.ts) */
        const actors = STEPS.flatMap(({ id }) => actorOf(id));
        const bosses = new Set(BOSSES.map(({ name }) => pageOfBoss(name)));
        expect(actors.filter(a => bosses.has(a))).toHaveLength(5);
        expect(actors.filter(a => !bosses.has(a))).toEqual(['metroid']);
    });

    it('SMETROID-30: only the run home is never done', () => {
        expect(STEPS.filter(s => s.over.length === 0).map(s => s.id)).toEqual(['home']);
        expect(WALKTHROUGH.chapters.at(-1)?.steps.at(-1)).not.toHaveProperty('done');
        const state = stateOf({ events: [0x0e] });
        const [end, ...before] = [...WALKTHROUGH.chapters].reverse();
        expect(new Set(before.map(c => getChapterStatus(c, state, context(state))))).toEqual(
            new Set(['done']),
        );
        expect(end?.steps.at(-1)?.id).toBe('home');
    });

    it('SMETROID-32: a chapter is named only once it has begun', () => {
        const named = (save: Save) => {
            const state = stateOf(save);
            return WALKTHROUGH.chapters
                .filter(
                    c => !c.revealWhen || evaluate(c.revealWhen, state, context(state)) === 'met',
                )
                .map(c => c.id);
        };
        expect(named({})).toEqual(['arrival']);
        expect(named(EARLY)).toEqual(['arrival', 'green']);
        expect(named({ ...EARLY, gear: 0x1105 })).toEqual(['arrival', 'green', 'hot']);
        expect(named({ ...EARLY, beaten: FOUR })).toHaveLength(7);
    });

    it('SMETROID-32: a step ahead of the next one is counted, not read out', () => {
        for (const step of WALKTHROUGH.chapters.flatMap(c => c.steps).slice(0, -1))
            expect(step.revealWhen, step.id).toEqual(step.done);
    });
});

describe('the hints', () => {
    /* the hints of whatever is next in a save, as Chat is given them at each level */
    const shownIn = (save: Save) => {
        const graph = HintGraphSchema.parse(hintsFile);
        return ([1, 2, 3] as const).map(tier =>
            filterHintGraph(graph, stateOf(save), tier, { shuffled: false, objectives: new Map() }),
        );
    };
    /* each save leaves one step next; between them these are early, in the middle, out of order and last */
    const SAVES: readonly Save[] = [
        { area: 6 },
        {},
        { area: 1 },
        { gear: BALL },
        EARLY,
        { ...WITH_SUPERS },
        RICH,
        { ...RICH, beaten: FOUR.filter(b => b !== PHANTOON), events: [0, 0x0b, 0x0c] },
        { ...RICH, beaten: FOUR },
        { ...RICH, beaten: [...FOUR, [5, 2]], events: [0, 0x0a, 0x0e] },
    ];

    it('SMETROID-58: the file is what the hints make, one for each step', async () => {
        await expect(`${JSON.stringify(hintGraph())}\n`).toMatchFileSnapshot(
            '../registry/games/super-metroid/hints.json',
        );
        expect(Object.keys(HINTS)).toEqual(STEPS.map(s => s.id));
    });

    it('SMETROID-58: each answers while Next is its step, and no other then, a part more at a time', () => {
        for (const save of SAVES) {
            const id = need(next(save), 'nothing is next');
            const [nudge, more] = need(HINTS[id], id);
            const text = need(
                WALKTHROUGH.chapters.flatMap(chapter => chapter.steps).find(s => s.id === id)?.text,
                id,
            );
            /* what the reader says is next is what the app works out for itself */
            expect(Object.keys(stateOf(save).flags).filter(f => f.startsWith('next-'))).toEqual([nextFlag(id)]);
            expect(shownIn(save).map(hints => hints.map(h => h.availableTiers))).toEqual([
                [{ 1: nudge }],
                [{ 1: nudge, 2: more }],
                [{ 1: nudge, 2: more, 3: text }],
            ]);
        }
        expect(new Set(SAVES.map(next)).size).toBe(SAVES.length);
    });

    it('SMETROID-58: none is said out of play', () => {
        const title = need(new FakeGame({ words: { 0x998: 1 } }).state(), 'no state');
        expect(title.phase).toBe('title');
        expect(title.flags).toEqual({});
    });

    it('SMETROID-58: a hint names nobody she may not have met, and a nudge no place', () => {
        const names = BOSSES.map(b => b.name);
        for (const [id, [nudge, more]] of Object.entries(HINTS)) {
            expect(names.filter(name => `${nudge} ${more}`.includes(name)), id).toEqual([]);
            expect(PLACES.filter(({ name }) => nudge.includes(name)), id).toEqual([]);
            expect(new Set([nudge, more, STEPS.find(s => s.id === id)?.title, STEPS.find(s => s.id === id)?.text]).size, id).toBe(4);
        }
    });
});
