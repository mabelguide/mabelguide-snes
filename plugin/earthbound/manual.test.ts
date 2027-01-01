import {
    createEvaluationContext,
    evaluate,
    padButtonIds,
    resolveNamedConditions,
    spoilerView,
    type GameState,
    type ReferenceEntry,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { madeUpCartridge, fileOf, withFoes, withPictures } from './cartridge.fixtures.js';
import { CAST_FIGURES } from './cast.js';
import { earthboundExtractor } from './extractor.js';
import { figureId } from './figures.js';
import { TAKEN_BACK } from './guide.js';
import { MANUAL } from './manual.js';
import { LOOK_FIGURES } from './looks.js';
import { ON_SCREEN, SCREEN } from './on-screen.js';
import { BOX, meterWords } from './on-screen-picture.js';
import { pack } from './pack.js';
import { PSI, STRENGTHS } from './psi.js';
import { moments, stateWith } from './story.fixtures.js';
import { LOGO } from './title.js';

/* The Manual: what is told from the start, what waits for the save, and its pictures. */

const catalogue = resolveNamedConditions(pack.catalogue);
const section = (id: string) =>
    need(
        catalogue.reference.find(s => s.id === id),
        `no section ${id}`,
    );
/** What a page names, by id, to somebody who asks to see only what they have found. */
/** An entry with only the rows that are told by then. */
const withoutHidden = (entry: ReferenceEntry, state: GameState): ReferenceEntry => ({
    ...entry,
    ...(entry.rows
        ? {
              rows: entry.rows.filter(
                  ({ revealWhen }) =>
                      !revealWhen ||
                      evaluate(revealWhen, state, createEvaluationContext(catalogue, state)) ===
                          'met',
              ),
          }
        : {}),
});
const toldIn = (id: string, state: GameState): string[] => {
    const context = createEvaluationContext(catalogue, state);
    return section(id)
        .entries.filter(({ revealWhen }) => {
            const safe = revealWhen && evaluate(revealWhen, state, context);
            return (
                spoilerView('found', {
                    found: 'none',
                    kind: 'title',
                    ...(safe ? { safe } : {}),
                }) === 'shown'
            );
        })
        .map(e => e.id);
};
const withLevels = (levels: Record<string, number>, marks: readonly number[] = []): GameState => ({
    ...stateWith(marks),
    counters: levels,
});
const atStep = (id: string): GameState =>
    stateWith(
        need(
            moments().find(m => m.step.id === id),
            `no step ${id}`,
        ).marks,
    );

const NAMES_A_BUTTON = /\b(?:A|B|L|R|D-pad)\b/;

describe('the Manual', () => {
    it('EB-60: has a page for the story, the controls, how to play, the moves, what stands in the way, a fight, the people and the enemies', () => {
        expect(MANUAL.sections.map(s => [s.title, s.kind])).toEqual([
            ['Story', 'story'],
            ['Controls', 'controls'],
            ['How to play', 'people'],
            ['Moves', 'moves'],
            ['Things', 'items'],
            ['In the way', 'obstacles'],
            ['On screen', 'onScreen'],
            ['People', 'people'],
            ['Enemies', 'bestiary'],
        ]);
    });

    it('EB-60: how to play, the controls and how things stood are told from the start', () => {
        const start = stateWith();
        for (const id of ['backstory', 'how-to-play'])
            expect(toldIn(id, start)).toEqual(section(id).entries.map(e => e.id));
        /* the bicycle's wait for the bicycle */
        expect(toldIn('controls', start)).toEqual(['controls-walking', 'controls-menus']);
        expect(toldIn('controls', stateWith([81]))).toContain('controls-bicycle');
    });

    it('EB-60: every button the game asks for is on the picture of the pad, and each row names its own', () => {
        const { pad, entries } = section('controls');
        expect(pad).toBe('snes');
        const rows = entries.flatMap(e => e.rows ?? []);
        expect(rows.every(r => (r.buttons?.length ?? 0) > 0)).toBe(true);
        const named = new Set(rows.flatMap(r => r.buttons ?? []));
        expect([...named].sort()).toEqual(
            padButtonIds('snes')
                .filter(id => id !== 'Y')
                .sort(),
        );
    });
});

describe('the story so far', () => {
    it('EB-61: says nothing before anything has happened, and one thing more at a time', () => {
        expect(toldIn('so-far', stateWith())).toEqual([]);
        const counts = moments().map(({ marks }) => toldIn('so-far', stateWith(marks)).length);
        for (const [i, count] of counts.entries())
            expect(count - (counts[i - 1] ?? 0), `step ${i}`).toBeOneOf([0, 1]);
        expect(counts.at(-1)).toBe(section('so-far').entries.length);
    });

    it.each([
        ['step-gang', ['far-voice']],
        ['step-lilliput', ['far-voice', 'far-first', 'far-paula']],
    ])('EB-61: as he comes to %s it is %o', (step, told) => {
        expect(toldIn('so-far', atStep(step))).toEqual(told);
    });

    it('EB-61: how the last third goes waits for the last third', () => {
        const late = ['far-stones', 'far-eight', 'far-mind', 'far-machine', 'far-past', 'far-over'];
        expect(toldIn('so-far', atStep('step-sphinx')).filter(id => late.includes(id))).toEqual([]);
        expect(toldIn('so-far', atStep('step-past'))).not.toContain('far-over');
    });
});

describe('who is who', () => {
    it('EB-62: has those at home from the start, and everybody else once he has met them', () => {
        expect(toldIn('who-is-who', stateWith())).toEqual([
            'who-ness',
            'who-mother',
            'who-father',
            'who-sister',
            'who-dog',
            'who-neighbour',
            'who-brother',
        ]);
        expect(toldIn('who-is-who', stateWith([64]))).toContain('who-frank');
        expect(toldIn('who-is-who', atStep('step-home'))).toEqual(
            section('who-is-who').entries.map(e => e.id),
        );
    });

    it('EB-62: whom he has met stays told when the game takes back the mark that said so', () => {
        const { marks } = need(moments().at(-1), 'no steps');
        const everybody = section('who-is-who').entries.map(e => e.id);
        /* the others are there for good: each alone says whom he has met */
        const takenBack = marks.filter(mark => TAKEN_BACK.has(mark));
        expect(takenBack.length).toBeGreaterThan(6);
        for (const gone of takenBack)
            expect(
                toldIn('who-is-who', stateWith(marks.filter(m => m !== gone))),
                `${gone}`,
            ).toEqual(everybody);
    });

    it('EB-62: who joins him is named only once they are in the story', () => {
        const joins = [
            ['who-paula', 'step-cabin', 'step-village'],
            ['who-jeff', 'step-ghosts', 'step-school'],
            ['who-poo', 'step-trial', 'step-writing'],
        ] as const;
        for (const [who, before, after] of joins) {
            expect(toldIn('who-is-who', atStep(before)), who).not.toContain(who);
            expect(toldIn('who-is-who', atStep(after)), who).toContain(who);
        }
    });
});

describe('a friend’s name', () => {
    it('EB-62: is in nothing told before they are in the story', () => {
        const friends = [
            ['who-paula', /\bPaula\b/],
            ['who-jeff', /\bJeff\b/],
            ['who-poo', /\bPoo\b/],
        ] as const;
        let asked = 0;
        for (const { step, marks } of moments()) {
            const state = stateWith(marks);
            const known = toldIn('who-is-who', state);
            for (const { id, entries } of catalogue.reference) {
                const shown = toldIn(id, state);
                const text = JSON.stringify(
                    entries.filter(e => shown.includes(e.id)).map(e => withoutHidden(e, state)),
                );
                for (const [who, name] of friends) {
                    if (known.includes(who)) continue;
                    asked++;
                    expect(name.test(text), `${step.id}: ${id} names ${who}`).toBe(false);
                }
            }
        }
        expect(asked).toBeGreaterThan(100);
    });
});

describe('what each can do', () => {
    it('EB-63: a PSI is told once its learner’s level has it, and no one’s who isn’t with him', () => {
        const ness = (level: number) => toldIn('moves', withLevels({ person1_level: level }));
        expect(ness(1).filter(id => id.startsWith('psi-'))).toEqual([]);
        expect(ness(2)).toContain('psi-ness-lifeup');
        expect(ness(3)).not.toContain('psi-ness-hypnosis');
        expect(ness(4)).toContain('psi-ness-hypnosis');
        expect(ness(99).filter(id => /paula|poo|pray|spy|mirror|mend/.test(id))).toEqual([]);
        const paula = toldIn('moves', withLevels({ person1_level: 5, person2_level: 1 }));
        expect(paula).toEqual(expect.arrayContaining(['psi-paula-freeze', 'move-pray']));
    });

    it('EB-63: says which buttons each takes, and from which level each strength is had', () => {
        const without = section('moves').entries.filter(
            ({ sequence = [] }) => !sequence.some(press => NAMES_A_BUTTON.test(press)),
        );
        /* he mends in his sleep */
        expect(without.map(({ id, sequence }) => [id, sequence])).toEqual([
            ['move-mend', ['Sleep at a hotel']],
        ]);
        const lifeup = section('moves').entries.find(e => e.id === 'psi-ness-lifeup');
        expect(lifeup?.sequence).toEqual(['In a fight:', 'A on PSI,', 'then Recover']);
        expect(lifeup?.rows?.[0]).toEqual({
            label: 'Learnt',
            detail: 'α at level 2, β at level 20, γ at level 39, Ω at level 70',
        });
        for (const { id, learnt } of PSI)
            for (const all of Object.values(learnt)) {
                const levels = all.map(([, level]) => level);
                expect(levels, id).toEqual([...levels].sort((a, b) => a - b));
                expect(all.every(([strength]) => STRENGTHS.includes(strength))).toBe(true);
            }
    });
});

describe('the Manual’s pictures', () => {
    const outputs = earthboundExtractor().buildAsset('manual', [
        fileOf(withPictures(withFoes(madeUpCartridge()))),
    ]);
    const picture = (id: string) => {
        const found = outputs.find(o => o.id === id);
        if (found?.kind !== 'image') throw new Error(`no picture ${id}`);
        const at = (x: number, y: number) => [
            ...found.pixels.subarray((y * found.width + x) * 4).subarray(0, 4),
        ];
        return { ...found, at };
    };
    const [WHITE, GREEN, BLUE, RED] = [
        [255, 255, 255, 255],
        [0, 255, 0, 255],
        [0, 0, 255, 255],
        [255, 0, 0, 255],
    ];

    it('EB-62, EB-78: every picture the page of people and the Inventory name is built, once', () => {
        const named = section('who-is-who').entries.flatMap(e => e.icon ?? []);
        expect(named).toHaveLength(CAST_FIGURES.length);
        const all = [...named, ...pack.catalogue.items.flatMap(i => i.icon ?? [])];
        expect(new Set(all).size).toBe(all.length);
        /* beside them only the game's name, and what stands for a kind of mark or for a page of the app */
        const looks = LOOK_FIGURES.map(figureId).filter(id => !all.includes(id));
        expect(outputs.map(o => o.id).sort()).toEqual(
            [LOGO, ON_SCREEN.picture, ...all, ...new Set(looks)].sort(),
        );
        const drawn = new Set(outputs.map(o => o.id));
        const asked = [
            ...Object.values(pack.theme?.tabIcons ?? {}),
            ...(pack.catalogue.pinRules ?? []).flatMap(({ icon }) => icon ?? []),
        ];
        expect(asked.length).toBeGreaterThan(30);
        expect(asked.filter(id => !drawn.has(id))).toEqual([]);
    });

    it('EB-62: somebody is drawn as they face us, turned round where the game turns them', () => {
        const ness = picture(figureId(1));
        expect([ness.width, ness.height]).toEqual([16, 8]);
        expect([ness.at(0, 0), ness.at(15, 7)]).toEqual([BLUE, RED]);
    });

    it('EB-64: a fight is the size of the screen, its enemy in the middle, and a box with the numbers', () => {
        const screen = picture(ON_SCREEN.picture);
        expect(screen).toMatchObject(SCREEN);
        /* the frame, what is in it, and a letter */
        const [left, top] = [BOX.left * 8, BOX.top * 8];
        expect(screen.at(left, top)).toEqual(GREEN);
        expect(screen.at(left + 8 + 1, top + 8)).toEqual(BLUE);
        expect(screen.at(left + 8 + 2, top + 8)).toEqual(WHITE);
        /* HP in the first part's colour, its digits in the second's */
        expect([screen.at(left + 8, top + 24), screen.at(left + 24, top + 24)]).toEqual([
            GREEN,
            BLUE,
        ]);
        expect(screen.at(96, 88)).toEqual(RED);
        expect(screen.at(0, 223)).toEqual([0, 0, 0, 255]);
    });

    it('EB-64: a number is laid out with the game’s own tiles', () => {
        expect(meterWords('hp', 260)).toEqual([
            [0x3008, 0x3009, 0x2608, 0x2628, 0x2600],
            [0x3018, 0x3019, 0x2618, 0x2638, 0x2610],
        ]);
        expect(meterWords('pp', 80)[0]).toEqual([0x300a, 0x3009, 0x2648, 0x2640, 0x2600]);
    });

    it('EB-64: no number lies over what it points at, or over another, on a phone', () => {
        /* the app's round numbers are 27 of the game's pixels wide where the page is narrowest */
        const ACROSS = 27;
        const marks = ON_SCREEN.callouts.flatMap(({ label, at }) =>
            at ? [{ label, x: at[0] * SCREEN.width, y: at[1] * SCREEN.height }] : [],
        );
        expect(marks).toHaveLength(5);
        const box = { left: BOX.left * 8, right: (BOX.left + BOX.across) * 8, top: BOX.top * 8 };
        for (const [i, { label, x, y }] of marks.entries()) {
            const isOverBox =
                y + ACROSS / 2 > box.top && x + ACROSS / 2 > box.left && x - ACROSS / 2 < box.right;
            expect(isOverBox, label).toBe(false);
            for (const other of marks.slice(i + 1))
                expect(Math.hypot(x - other.x, y - other.y), label).toBeGreaterThanOrEqual(ACROSS);
        }
    });
});
