import {
    createEvaluationContext,
    evaluate,
    readNext,
    resolveNamedConditions,
    spoilerProblems,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { GUESTS, ITEM_NAMES, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { SIDES } from './side-quests.js';
import { APART, CHAPTERS, SHIP_AGAIN, STEPS, TURNED } from './steps.js';
import { moments, stateWith, TOLD_NAMES } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const walkthrough = need(catalogue.walkthrough, 'no story');
const drawn = walkthrough.chapters.flatMap(c => c.steps);
const holds = (condition: Condition | undefined, state: GameState): string =>
    evaluate(need(condition, 'no condition'), state, createEvaluationContext(catalogue, state));
const nextOf = (state: GameState): string | undefined => {
    const next = readNext(walkthrough, state, createEvaluationContext(catalogue, state));
    return next.kind === 'next' ? next.next.step.id : undefined;
};

describe('the story', () => {
    it('FFVI-40: each step is next once the one before it is done', () => {
        expect(drawn.map(s => s.id)).toEqual(STEPS.map(s => s.id));
        const all = moments();
        expect(all.length).toBeGreaterThan(50);
        for (const { step, marks, inventory } of all)
            expect(nextOf(stateWith({ marks, inventory })), step.id).toBe(step.id);
    });

    it('FFVI-40: any one of a step’s own marks ends it, but where it takes them all', () => {
        for (const { step, marks, inventory } of moments()) {
            const done = drawn.find(s => s.id === step.id)?.done;
            if (step.over.length === 0) {
                expect(done, step.id).toBeUndefined();
                continue;
            }
            /* who stands there until he is beaten is gone by then */
            const won = marks.filter(m => m !== step.stillThere);
            for (const mark of step.over) {
                const state = stateWith({ marks: [...won, mark], inventory });
                const whole = step.takesAll && step.over.length > 1 ? 'unmet' : 'met';
                expect(holds(done, state), `${step.id} ${mark}`).toBe(whole);
            }
        }
    });

    it.each([
        ['step-stand', [0x003, 0x12e, 0x12f], [0x631], 'step-castle'],
        ['step-rafters', [0x111], [0x34b], 'step-gambler'],
        ['step-sky', [0x0a0], [0x35f], 'step-edge'],
    ])('FFVI-40: %s lasts until its fight is won', (id, begun, foe, after) => {
        const all = need(
            moments().find(m => m.step.id === id),
            id,
        ).marks;
        const marks = all.filter(m => !foe.includes(m));
        expect(nextOf(stateWith({ marks: [...marks, ...begun, ...foe] }))).toBe(id);
        expect(nextOf(stateWith({ marks: [...marks, ...begun] }))).toBe(after);
    });

    it.each([
        /* the sick at the camp, and the poison: both before the castle is saved */
        ['step-east-chase', [0x02f, 0x155, 0x030]],
        ['step-east-train', [0x03a]],
        /* he only shows himself */
        ['step-ridge', [0x10a]],
        ['step-children', [0x28f, 0x290]],
    ])('FFVI-40: %s isn’t over by what happens on the way', (id, onTheWay) => {
        const { marks, inventory } = need(
            moments().find(m => m.step.id === id),
            id,
        );
        expect(nextOf(stateWith({ marks: [...marks, ...onTheWay], inventory }))).toBe(id);
    });

    it('FFVI-40: a step passed by is behind him once a later one is done', () => {
        /* marks can be passed by, and the game wipes some: a chapter's end stands for all before it */
        expect(nextOf(stateWith({ marks: [SHIP_AGAIN] }))).toBe('step-others');
        /* and one step of a chapter for the whole of the one before */
        const { marks } = need(
            moments().find(m => m.marks.includes(TURNED)),
            'it never turns',
        );
        const missed = [...marks.filter(m => m !== TURNED), 0x28a];
        expect(nextOf(stateWith({ marks: missed }))).toBe('step-children');
    });

    it('FFVI-40: says nothing where the marks aren’t read', () => {
        const { flagSets: _, ...unread } = stateWith();
        const tracked = drawn.filter(s => s.done && holds(s.done, unread) !== 'unknown');
        expect(tracked.map(s => s.id)).toEqual([]);
    });

    it('FFVI-41: while they are apart, next is on the road of whoever is led', () => {
        const apart = need(
            moments().find(m => m.marks.includes(APART)),
            'they never part',
        ).marks;
        for (const { road, steps } of CHAPTERS) {
            if (!road) continue;
            for (const person of road.people)
                expect(nextOf(stateWith({ marks: apart, inventory: [`person_${person}`] }))).toBe(
                    steps[0]?.id,
                );
        }
        /* where the three are chosen between, nobody is led */
        expect(nextOf(stateWith({ marks: apart }))).toBe('step-roads');
    });

    it('FFVI-42: is told in a few short words of our own', () => {
        const names = STEPS.flatMap(s => s.fights ?? []).flatMap(f => f.name.split(/, | and /));
        expect(names.length).toBeGreaterThan(20);
        for (const { id, title, text = '' } of drawn) {
            expect(title.length, id).toBeLessThanOrEqual(52);
            expect(title, id).not.toMatch(/[.!?—'"]$/);
            expect(`${title} ${text}`, id).not.toMatch(/['"—]|--/);
            expect(text.split(/[.!?](?: |$)/).filter(Boolean).length, id).toBeLessThanOrEqual(6);
            expect(
                names.filter(n => `${title} ${text}`.includes(n)),
                id,
            ).toEqual([]);
        }
    });

    it.each<[RegExp, before: string | null]>([
        [/\bWorld of (Ruin|Balance)\b|end of the world|ruin(s|ed)?\b/i, null],
        [/\bKefka\b|\bGestahl\b|\bLeo\b|\bdies?\b|\bdead\b|\bkilled\b/i, null],
        [/\bespers?\b/i, 'step-tower'],
        [/\bairship\b/i, 'step-overture'],
    ])('FFVI-42: gives nothing away: %s, before %s', (word, before) => {
        const at = drawn.findIndex(s => s.id === before);
        expect(before === null || at > 0).toBe(true);
        const early = drawn.slice(0, before === null ? undefined : at);
        expect(early.filter(s => word.test(`${s.title} ${s.text}`)).map(s => s.id)).toEqual([]);
    });

    it('FFVI-42: a name kept back is in nothing that is drawn before it', () => {
        expect(spoilerProblems(catalogue, { allowedNames: TOLD_NAMES })).toEqual([]);
    });

    it('FFVI-42: no step, errand or page names anybody who can join', () => {
        /* but for the pages that wait until each is met (manual.test.ts) */
        const waiting = ['skills', 'story-fights', 'so-far', 'people'];
        const pages = catalogue.reference.filter(s => !waiting.includes(s.id));
        const texts = [
            ...walkthrough.chapters.map(c => c.title),
            ...drawn.map(s => `${s.title} ${s.text}`),
            ...[catalogue.missions, catalogue.missionSections, pages].map(p => JSON.stringify(p)),
        ];
        const guests = [...GUESTS.values()].map(({ name }) => name);
        const names = new RegExp(`\\b(${[...PEOPLE, ...guests].join('|')})\\b`);
        expect(texts.flatMap(text => names.exec(text)?.[0] ?? [])).toEqual([]);
    });

    it('FFVI-43: who is fought is told only once he has come to it', () => {
        const fights = need(
            catalogue.reference.find(s => s.id === 'story-fights'),
            'no fights',
        ).entries;
        expect(fights).toHaveLength(STEPS.filter(s => s.fights).length);
        const all = moments();
        for (const { id, revealWhen } of fights) {
            const at = all.findIndex(m => m.step.id === id.replace('fight-', 'step-'));
            const now = need(all[at], id);
            const before = need(all[at - 1], id);
            expect(holds(revealWhen, stateWith(before)), id).toBe('unmet');
            expect(holds(revealWhen, stateWith(now)), id).toBe('met');
        }
    });
});

describe('what the story never asks for', () => {
    const missions = new Map(catalogue.missions.map(m => [m.id, m]));
    const status = (id: string, state: GameState): string =>
        holds(missions.get(`side-${id}`)?.done, state);
    const missionsOf = (section: string): string[] =>
        SIDES.filter(s => s.section === section).map(s => s.id);
    const ticked = (state: GameState): string[] =>
        SIDES.filter(s => status(s.id, state) === 'met').map(s => s.id);

    it('FFVI-44: each ticks by its own mark, and by no other', () => {
        expect(missions.size).toBe(SIDES.length);
        expect(ticked(stateWith())).toEqual([]);
        expect(ticked(stateWith({ marks: [0x28d] }))).toEqual(['letters']);
        expect(ticked(stateWith({ marks: [0x16c] }))).toEqual([]);
        expect(ticked(stateWith({ marks: [0x16c, 0x16d] }))).toEqual(['auction']);
        /* sold or kept, it was found */
        expect(ticked(stateWith({ opened: [73] }))).toEqual(['clock']);
        expect(ticked(stateWith({ marks: [0x195] }))).toEqual([]);
        expect(ticked(stateWith({ marks: [0x199] }))).toEqual(['cave-on-the-plain']);
        expect(ticked(stateWith({ inventory: ['esper_13'] }))).toEqual(['sky-hunter']);
        expect(ticked(stateWith({ marks: [0x253] }))).toEqual(['painter']);
    });

    it('FFVI-44: whoever was with him before isn’t found again until he is', () => {
        /* everybody can be chosen in the first world, and nobody once it has turned */
        const everybody = PEOPLE.map((_, person) => 0x2f0 + person);
        expect(ticked(stateWith({ marks: everybody }))).toEqual([]);
        expect(ticked(stateWith({ marks: [TURNED, 0x2f2] }))).toContain('letters-from-zozo');
    });

    it('FFVI-44: the thief’s ends either way, the friend or the relic', () => {
        /* both stand on the cliff, then one of them is gone */
        expect(ticked(stateWith({ marks: [0x23f, 0x641] }))).toEqual([]);
        expect(ticked(stateWith({ marks: [0x23f] }))).toEqual(['thief']);
        expect(ticked(stateWith({ marks: [0x23f, 0x29f] }))).toEqual(['thief']);
    });

    it('FFVI-44: the shield’s ends though somebody wears it', () => {
        const shield = ITEM_NAMES.indexOf('Paladin Shld');
        expect(ticked(stateWith({ inventory: [`item_${shield}`] }))).toEqual(['cursed']);
        expect(ticked(stateWith({ worn: [shield] }))).toEqual(['cursed']);
    });

    it('FFVI-58: a friend left behind for good reads as missed, and nobody else does', () => {
        const missed = (marks: number[]): string[] =>
            SIDES.filter(({ id }) => {
                const failed = missions.get(`side-${id}`)?.failed;
                return failed !== undefined && holds(failed, stateWith({ marks })) === 'met';
            }).map(s => s.id);
        expect(missed([TURNED, 0x199])).toEqual(['letters', 'thief']);
        expect(missed([TURNED, 0x199, 0x0a3])).toEqual(['letters', 'thief', 'striker']);
    });

    it('FFVI-59: what waits for somebody to move on is not offered before', () => {
        const offered = (marks: number[]): string[] =>
            SIDES.filter(
                ({ id }) =>
                    holds(missions.get(`side-${id}`)?.revealWhen, stateWith({ marks })) === 'met',
            ).map(s => s.id);
        const [ship, hurt, movedOn, died] = [SHIP_AGAIN, 0x199, 0x19f, 0x0a3];
        /* he lives: she paints from the start, and he fights once he has left his bed */
        expect(offered([ship])).toContain('painter');
        expect(offered([ship, hurt])).not.toContain('striker');
        expect(offered([ship, hurt, movedOn])).toEqual(
            expect.arrayContaining(['painter', 'striker']),
        );
        /* he died: it is she who lies hurt, and nothing happens at the paintings until she has left */
        expect(offered([ship, died])).not.toContain('painter');
        expect(offered([ship, died, hurt])).not.toContain('painter');
        expect(offered([ship, died, hurt, movedOn])).toContain('painter');
        expect(offered([died, movedOn])).not.toContain('painter');
    });

    it('FFVI-44: everybody who can be found again is looked for', () => {
        const others = missionsOf('Looking for the Others');
        /* in the second world the ship comes with one, and one is found on the way to it */
        const comes = ['Celes', 'Edgar', 'Setzer'];
        const missed = PEOPLE.filter((name, person) => {
            if (comes.includes(name)) return false;
            const before = new Set(ticked(stateWith({ marks: [TURNED, 0x199, 0x253] })));
            const after = ticked(stateWith({ marks: [TURNED, 0x199, 0x253, 0x2f0 + person] }));
            return !after.some(id => others.includes(id) && !before.has(id));
        });
        /* she lies in the cave or is seen to with the paintings: a mark of its own */
        expect(missed).toEqual(['Relm']);
    });

    it('FFVI-44: a dragon is beaten once it can be met and no longer stands there', () => {
        const zozo = (marks: number[]): string => status('dragon-zozo', stateWith({ marks }));
        expect([zozo([]), zozo([0x29a, 0x686]), zozo([0x29a])]).toEqual(['unmet', 'unmet', 'met']);
        expect(SIDES.filter(s => s.id.startsWith('dragon-'))).toHaveLength(8);
    });

    it('FFVI-45: none is told before it can be done, nor the second half before he is in it', () => {
        const told = (marks: readonly number[]): string[] =>
            catalogue.missions
                .filter(m => holds(m.revealWhen, stateWith({ marks })) === 'met')
                .map(m => m.section ?? '');
        expect(told([])).toEqual([]);
        const turned = need(
            moments().find(m => m.marks.includes(TURNED)),
            'it never turns',
        ).marks;
        const before = turned.filter(mark => mark !== TURNED);
        expect(new Set(told(before))).toEqual(new Set(['Errands']));
        expect(new Set(told([...turned, SHIP_AGAIN])).size).toBe(4);
        for (const { section, revealWhen } of catalogue.missionSections ?? [])
            if (section !== 'Errands')
                expect(holds(revealWhen, stateWith({ marks: before })), section).toBe('unmet');
    });

    it('FFVI-45: the thief’s isn’t told before he is there', () => {
        const thief = missions.get('side-thief');
        expect(holds(thief?.revealWhen, stateWith({ marks: [0x06b] }))).toBe('unmet');
        expect(holds(thief?.revealWhen, stateWith({ marks: [0x070] }))).toBe('met');
    });

    it('FFVI-45: one the story closes for good says so', () => {
        const letters = missions.get('side-letters');
        expect(holds(letters?.failed, stateWith())).toBe('unmet');
        expect(holds(letters?.failed, stateWith({ marks: [TURNED] }))).toBe('met');
    });
});

describe('what each can do', () => {
    it('FFVI-46: is told once whoever it is about has joined', () => {
        const [skills] = catalogue.reference.filter(s => s.id === 'skills');
        const entries = need(skills, 'no skills').entries;
        expect(entries).toHaveLength(PEOPLE.length);
        const seen = (marks: number[]): number =>
            entries.filter(e => holds(e.revealWhen, stateWith({ marks })) === 'met').length;
        expect([seen([]), seen([0x2e5]), seen(PEOPLE.map((_, i) => 0x2e0 + i))]).toEqual([
            0,
            1,
            PEOPLE.length,
        ]);
    });
});

describe('Items', () => {
    const start = stateWith({ marks: [] });

    it('FFVI-51: keeps no place for who isn’t with him or what he hasn’t got', () => {
        /* the app draws a "?" for a block kept back, and for one whose title names what is */
        const blocks = catalogue.inventoryLayouts.filter(l => !['lists', 'journey'].includes(l.id));
        expect(blocks.length).toBeGreaterThan(PEOPLE.length);
        const held = catalogue.items.filter(i => /^(person|item)_/.test(i.id));
        expect(held.length).toBeGreaterThan(PEOPLE.length);
        for (const { id, revealWhen } of [...held, ...blocks])
            expect(holds(revealWhen, start), id).toBe('met');
        for (const person of PEOPLE)
            expect(blocks.find(b => b.title === person)).toMatchObject({ hideMissing: true });
    });

    it('FFVI-51: gives the things in the bag by name', () => {
        const things = catalogue.items.filter(i => i.id.startsWith('item_'));
        expect(things.length).toBeGreaterThan(200);
        expect(things.filter(i => i.icon !== undefined || i.label === '')).toEqual([]);
    });
});
