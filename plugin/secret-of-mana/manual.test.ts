import {
    createEvaluationContext,
    evaluate,
    padButtonIds,
    resolveNamedConditions,
    spoilerView,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { mayName } from './been.js';
import { CAST_KINDS } from './cast.js';
import { GAZETTEER } from './gazetteer.js';
import { LOOK_KINDS, lookId, OF_STEP, TAB_ICONS } from './looks.js';
import { within } from './marks.js';
import { SPELLS, WEAPONS } from './names.js';
import { AT, DISC, ON_SCREEN, ON_SCREEN_ICON, SCREEN, TAKES } from './on-screen.js';
import { pack } from './pack.js';
import { PEOPLE, personName } from './people.js';
import { STEPS, type Step } from './steps.js';
import { after, moments, stateWith, type Marks } from './story.fixtures.js';

/* Ref's pages of words: what is told from the start, and what waits for the save. */

const catalogue = resolveNamedConditions(pack.catalogue);
const pages = need(catalogue.reference, 'no pages');
const section = (id: string) =>
    need(
        pages.find(page => page.id === id),
        `no section ${id}`,
    );
/** What a page tells somebody who asks to see only what they have found. */
const toldIn = (id: string, state: GameState) => {
    const context = createEvaluationContext(catalogue, state);
    return section(id).entries.filter(({ revealWhen }) => {
        const safe = revealWhen && evaluate(revealWhen, state, context);
        const found = { found: 'none', kind: 'title', ...(safe ? { safe } : {}) } as const;
        return spoilerView('found', found) === 'shown';
    });
};
const idsIn = (id: string, state: GameState): string[] => toldIn(id, state).map(e => e.id);
const marksAt = (id: Step['id']): Marks => need(moments().find(m => m.step.id === id)?.marks, id);
/* each moment of the story, and the one after its last mark */
const ALL = [
    ...moments().map(({ step, marks }) => ({ at: step.id, marks })),
    { at: 'the end', marks: STEPS.reduce<Marks>(after, new Map()) },
];
const THE_END = need(ALL.at(-1), 'no end').marks;
const placesNamed = (text: string) => GAZETTEER.filter(({ name }) => text.includes(name));
const isMet = (when: Parameters<typeof evaluate>[0], state: GameState) =>
    evaluate(when, state) === 'met';

describe('Ref', () => {
    it('MANA-83: has a page for each, and every page it names is there', () => {
        const { sections } = need(pack.catalogue.manual, 'no manual');
        expect(sections.map(s => [s.title, s.kind])).toEqual([
            ['Story', 'story'],
            ['Who is who', 'people'],
            ['Controls', 'controls'],
            ['On screen', 'onScreen'],
            ['How to play', 'people'],
            ['In the way', 'obstacles'],
            ['Magic', 'moves'],
            ['Charged blows', 'moves'],
            ['Enemies', 'bestiary'],
        ]);
        for (const page of sections)
            if ('ref' in page && page.kind !== 'bestiary')
                expect(section(page.ref).entries.length, page.id).toBeGreaterThan(3);
    });

    it('MANA-83: what is told from the start names no place, or the app holds it back until they have been there', () => {
        const always = pages.flatMap(({ entries }) => entries.filter(e => !e.revealWhen));
        expect(always.length).toBeGreaterThan(15);
        expect(
            always.filter(e => placesNamed(JSON.stringify(e)).length > 0).map(e => e.id),
        ).toEqual([]);
    });

    it('MANA-83: and what waits names only a place whose name can be read by then', () => {
        let asked = 0;
        for (const { at, marks } of ALL) {
            const state = { ...stateWith(marks), locationId: 'menus' };
            for (const { id } of pages)
                for (const entry of toldIn(id, state))
                    for (const place of placesNamed(JSON.stringify([entry.title, entry.summary]))) {
                        asked++;
                        /* “Pandora” is in the names of four more */
                        const isSafe = placesNamed(place.name).some(p =>
                            isMet(mayName(p.id), state),
                        );
                        expect(isSafe, `${at}: ${entry.id} says ${place.name}`).toBe(true);
                    }
        }
        expect(asked).toBeGreaterThan(100);
    });

    it('MANA-83: no page says a name before the story has told it', () => {
        let asked = 0;
        for (const { at, marks } of ALL) {
            const state = stateWith(marks);
            const text = pages
                .flatMap(({ id }) => toldIn(id, state))
                .map(e => JSON.stringify(e))
                .join('\n');
            for (const { name, since } of PEOPLE) {
                if (!name || !since || isMet(within(since), state)) continue;
                asked++;
                expect(new RegExp(`\\b${name}\\b`).test(text), `${at}: ${name}`).toBe(false);
            }
        }
        expect(asked).toBeGreaterThan(500);
    });
});

describe('the story', () => {
    it('MANA-83: how things stood is told from the start, and nothing of the story so far', () => {
        expect(idsIn('backstory', stateWith())).toHaveLength(section('backstory').entries.length);
        expect(idsIn('so-far', stateWith())).toEqual([]);
    });

    it('MANA-83: then one thing more at a time, in the order it happens, to the last', () => {
        const all = section('so-far').entries.map(e => e.id);
        const counts = ALL.map(({ marks }) => {
            const told = idsIn('so-far', stateWith(marks));
            expect(told).toEqual(all.slice(0, told.length));
            return told.length;
        });
        for (const [i, count] of counts.entries())
            expect(count - (counts[i - 1] ?? 0), `step ${i}`).toBeOneOf([0, 1]);
        expect(counts.at(-1)).toBe(all.length);
    });

    it.each([
        ['far-ruins', 'step-ruins', 'step-rope'],
        ['far-throne', 'step-throne', 'step-thanks'],
        ['far-tasnica', 'step-tasnica', 'step-sage'],
        ['far-gates', 'step-gates', 'step-fortress'],
    ] as const)('MANA-83: %s waits until %s is over', (told, before, next) => {
        expect(idsIn('so-far', stateWith(marksAt(before)))).not.toContain(told);
        expect(idsIn('so-far', stateWith(marksAt(next)))).toContain(told);
    });
});

describe('who is who', () => {
    it('MANA-84: has three from the start, and everybody else once the story has told their name', () => {
        expect(idsIn('people', stateWith())).toEqual(['who-128', 'who-192', 'who-193']);
        expect(idsIn('people', stateWith(THE_END))).toHaveLength(section('people').entries.length);
        const titles = section('people').entries.map(e => e.title);
        const named = new Set(PEOPLE.flatMap(({ name }) => name ?? []));
        expect(new Set(titles)).toEqual(new Set(['Hero', 'Girl', 'Sprite', ...named]));
        expect(titles).toHaveLength(named.size + 3);
    });

    it('MANA-83, MANA-84: what is told once stays told, page by page, to the end', () => {
        let before: string[] = [];
        for (const { at, marks } of ALL) {
            const now = pages.flatMap(({ id }) => idsIn(id, stateWith(marks)));
            expect(
                before.filter(id => !now.includes(id)),
                at,
            ).toEqual([]);
            before = now;
        }
        expect(before.length).toBeGreaterThan(80);
    });

    it('MANA-84, MANA-62: nobody is named by a mark that stands high for a while before its time', () => {
        /* 14 from the first look at Northtown, and set back by the invitation */
        const [CLOAK, EARLY] = [176, 14];
        const named = (marks: Marks) => {
            const state = stateWith(marks);
            const onMap = personName(CLOAK, undefined, when => isMet(within(when), state));
            return [idsIn('people', state).includes(`who-${CLOAK}`), onMap];
        };
        for (const id of ['step-southtown', 'step-halls', 'step-news', 'step-invited'] as const) {
            const early = new Map([...marksAt(id), [0x34, EARLY]]);
            expect(named(early), id).toEqual([false, 'Man in a cloak']);
        }
        expect(marksAt('step-news').get(0x34)).toBe(EARLY);
        expect(named(marksAt('step-cellars'))).toEqual([true, 'The Emperor']);
    });

    it('MANA-84: each has a picture of their own', () => {
        const icons = section('people').entries.map(({ icon }) => icon);
        expect(new Set(icons).size).toBe(icons.length);
        expect([...icons].sort()).toEqual(CAST_KINDS.map(lookId).sort());
    });
});

describe('the controls', () => {
    it('MANA-85: every button that does something is on the picture of the pad', () => {
        const { pad, entries } = section('controls');
        expect(pad).toBe('snes');
        const rows = entries.flatMap(e => e.rows ?? []);
        expect(rows.every(r => r.short && (r.buttons?.length ?? 0) > 0)).toBe(true);
        const used = new Set(rows.flatMap(r => r.buttons ?? []));
        expect([...used].sort()).toEqual([...padButtonIds('snes')].sort());
    });

    it('MANA-85: those of the air wait until they can fly', () => {
        const before = ['how-walking', 'how-rings', 'how-shop'];
        expect(idsIn('controls', stateWith(marksAt('step-throne')))).toEqual(before);
        expect(idsIn('controls', stateWith(marksAt('step-thanks')))).toEqual([
            ...before,
            'how-flying',
        ]);
    });
});

describe('the page of the screen', () => {
    it('MANA-86: each number stands at a part of the picture of its own, inside it', () => {
        expect(ON_SCREEN.picture).toBe(ON_SCREEN_ICON);
        const at = ON_SCREEN.callouts.flatMap(c => (c.at ? [c.at] : []));
        expect(at).toHaveLength(4);
        const spots = at.map(([x, y]) => [x * SCREEN.width, y * SCREEN.height] as const);
        for (const [i, one] of spots.entries())
            for (const other of spots.slice(i + 1))
                expect(Math.hypot(one[0] - other[0], one[1] - other[1])).toBeGreaterThan(40);
        /* each beside what it is of, in the order of the page, and over none of them */
        const parts = (['face', 'hp', 'gauge', 'foe'] as const).map(part => ({
            ...AT[part],
            takes: TAKES[part],
        }));
        const gaps = spots.map(([x, y]) =>
            parts.map(part => {
                const across = Math.max(part.x - x, 0, x - part.x - part.takes[0]);
                const down = Math.max(part.y - y, 0, y - part.y - part.takes[1]);
                return Math.hypot(across, down);
            }),
        );
        for (const [i, gap] of gaps.entries()) {
            expect(Math.min(...gap), `number ${i + 1}`).toBeGreaterThan(DISC);
            expect(gap[i], `number ${i + 1}`).toBeLessThan(DISC + 4);
        }
        for (const { x, y } of Object.values(AT))
            expect(x < SCREEN.width && y < SCREEN.height).toBe(true);
    });
});

describe('what the three can do', () => {
    it('MANA-87: every spell and a charged blow for every weapon, each told once they have it', () => {
        expect(section('magic').entries).toHaveLength(SPELLS.length);
        expect(section('blows').entries).toHaveLength(WEAPONS.length);
        for (const id of ['magic', 'blows']) expect(idsIn(id, stateWith(THE_END))).toEqual([]);
        const withSpell = { ...stateWith(), inventory: ['spell-3-1-0'] };
        expect(toldIn('magic', withSpell).map(e => [e.title, e.badge, e.sequence])).toEqual([
            ['Freeze', '2 MP', ['In the Sprite’s ring,', 'under Undine']],
        ]);
        const withSword = { ...stateWith(), inventory: ['weapon-9'] };
        expect(toldIn('blows', withSword).map(e => [e.title, e.sequence?.[0]])).toEqual([
            ['Charged Sword', 'Hold B,'],
        ]);
    });
});

describe('the small pictures', () => {
    it('MANA-88: every step and each of the five pages has one, and each is one that is built', () => {
        const built = new Set([
            ...[...LOOK_KINDS, ...CAST_KINDS].map(lookId),
            ...catalogue.items.map(({ icon }) => icon),
        ]);
        const steps = need(catalogue.walkthrough, 'none').chapters.flatMap(c => c.steps);
        expect(steps.map(({ shows }) => shows)).toEqual(
            STEPS.map(({ id }) => [{ icon: OF_STEP[id] }]),
        );
        const asked = [...Object.values(OF_STEP), ...Object.values(TAB_ICONS)];
        expect(asked.filter(icon => !built.has(icon))).toEqual([]);
        expect(Object.keys(TAB_ICONS)).toHaveLength(5);
        expect(new Set(Object.values(TAB_ICONS)).size).toBe(5);
    });
});
