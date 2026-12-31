import { createEvaluationContext, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ITEMS } from './items.js';
import { MANUAL, REFERENCE } from './manual.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const isMet = (condition: Condition | undefined, state: GameState) =>
    !condition ||
    evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
const section = (id: string) =>
    need(
        REFERENCE.find(r => r.id === id),
        `no ${id}`,
    );
const named = (id: string, options: FakeGameOptions): string[] => {
    const state = need(new FakeGame(options).state(), 'no state');
    return section(id)
        .entries.filter(e => isMet(e.done ?? e.revealWhen, state))
        .map(e => e.id);
};

describe('the manual', () => {
    it('ALTTP-60: has a page for each of its parts', () => {
        expect(MANUAL.sections.map(s => s.title)).toEqual([
            'Story',
            'How to play',
            'People',
            'Items',
            'Equipment',
            'Bottles',
        ]);
    });

    it('ALTTP-60: says what each thing he may hold is for, once', () => {
        const about = ['tools', 'worn', 'in-bottles'].flatMap(id =>
            section(id).entries.map(e => e.item),
        );
        /* a pendant is for one thing, which Missions says; a dungeon's own things say it by name */
        const elsewhere = /^pendant_|^dungeon_map$|^compass$|^big_key$|^small_key$/;
        const items = ITEMS.map(i => i.id).filter(id => !elsewhere.test(id));
        expect([...about].sort()).toEqual([...items].sort());
    });

    it('ALTTP-60: goes on naming what a better thing has replaced', () => {
        const [SWORD, BOTTLE] = [0x359, 0x35c];
        const armed = named('worn', { save: { [SWORD]: 3 } });
        expect(armed).toEqual(
            expect.arrayContaining(['about-fighters-sword', 'about-master-sword']),
        );
        expect(armed).toContain('about-tempered-sword');
        expect(armed).not.toContain('about-golden-sword');
        /* a full bottle is a bottle, and tells of no other filling */
        expect(named('in-bottles', { save: { [BOTTLE]: 4 } })).toEqual([
            'about-empty-bottle',
            'about-green-potion',
        ]);
    });

    /* each save is the one before it, further on: the story's step, the pendants, the crystals */
    const [STEP, PENDANTS, CRYSTALS] = [0x3c5, 0x374, 0x37a];
    const DARK = { [STEP]: 3, [PENDANTS]: 7 };
    const SAVES: ReadonlyArray<readonly [string, FakeGameOptions, string[], string[]]> = [
        ['a new game', {}, ['voice'], ['link', 'uncle', 'zelda']],
        ['armed', { save: { [STEP]: 1 } }, [], []],
        [
            'the princess safe',
            { save: { [STEP]: 2 } },
            ['after-cell'],
            ['priest', 'elder', 'wizard'],
        ],
        ['two pendants', { save: { [STEP]: 2, [PENDANTS]: 6 } }, [], []],
        ['three pendants', { save: { [STEP]: 2, [PENDANTS]: 7 } }, ['three-pendants'], []],
        ['the wizard beaten', { save: DARK }, ['other-side'], ['thief']],
        ['six crystals', { save: { ...DARK, [CRYSTALS]: 0x7d } }, [], []],
        ['seven crystals', { save: { ...DARK, [CRYSTALS]: 0x7f } }, ['seven-free'], []],
        [
            'the way into the pyramid',
            { save: { ...DARK, [CRYSTALS]: 0x7f }, areas: { 0x5b: 0x20 } },
            ['under-pyramid'],
            [],
        ],
    ];

    it('ALTTP-61: names each part of the story and each person as the save gets there', () => {
        const [story, people]: [string[], string[]] = [[], []];
        for (const [when, options, newParts, newPeople] of SAVES) {
            story.push(...newParts);
            people.push(...newPeople);
            expect(named('so-far', options), when).toEqual(story);
            expect(named('people', options), when).toEqual(people);
        }
        expect(story).toHaveLength(section('so-far').entries.length);
        expect(people).toHaveLength(section('people').entries.length);
    });

    it('ALTTP-61: the other world is not spoken of before he has been in it', () => {
        expect(named('how-to-play', {})).not.toContain('two-lands');
        expect(named('how-to-play', { save: DARK })).toContain('two-lands');
    });
});
