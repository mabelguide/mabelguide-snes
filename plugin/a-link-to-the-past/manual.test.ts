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
            'Moves',
            'On screen',
            'People',
            'Items',
            'Equipment',
            'Bottles',
            'Enemies',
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

    it('ALTTP-60: says where each thing is had, but for what he set out in', () => {
        const things = ['tools', 'worn', 'in-bottles'].flatMap(id => section(id).entries);
        expect(things.filter(e => !e.where).map(e => e.id)).toEqual(['about-green-mail']);
    });

    it('ALTTP-62: a thing opens the Map where it is had, but for what is in no one place', () => {
        const things = ['tools', 'worn', 'in-bottles'].flatMap(id => section(id).entries);
        const without = things.filter(e => !e.pinId || !e.locationId).map(e => e.id);
        expect(without).toEqual(['about-green-mail', 'about-bottled-bee']);
    });

    it('ALTTP-63: says what each button of the pad does', () => {
        const buttons = section('how-to-play').entries.find(e => e.id === 'buttons');
        expect(buttons?.rows?.map(row => row.label)).toEqual([
            'Direction pad',
            'B',
            'A',
            'Y',
            'X',
            'Start',
            'Select',
            'L or R',
        ]);
        for (const { label, detail } of buttons?.rows ?? []) expect(detail, label).toBeTruthy();
        /* from the start: nobody has to earn it */
        expect(named('how-to-play', {})).toContain('buttons');
    });

    it('ALTTP-93: a move is told of once he can make it, with its buttons', () => {
        const START = ['move-throw', 'move-pull'];
        expect(named('moves', {})).toEqual(START);
        expect(named('moves', { save: { 0x359: 1 } })).toEqual([...START, 'move-spin', 'move-blade-out']);
        expect(named('moves', { save: { 0x359: 2 } })).toContain('move-beam');
        const all = section('moves').entries;
        expect(named('moves', { save: { 0x359: 4, 0x355: 1, 0x356: 1 } })).toEqual(all.map(e => e.id));
        for (const { id, rows } of all) expect(rows?.[0]?.label, id).toBe('Buttons');
    });

    it('ALTTP-93: each thing he holds says which button works it, but for what works by itself', () => {
        const things = ['tools', 'worn', 'in-bottles'].flatMap(id => section(id).entries);
        const byItself = things.filter(e => !e.rows?.some(r => r.label === 'Buttons')).map(e => e.item);
        expect(byItself).toEqual([
            'fighters_shield',
            'red_shield',
            'mirror_shield',
            'green_mail',
            'blue_mail',
            'red_mail',
            'flippers',
            'moon_pearl',
        ]);
    });

    it('ALTTP-64: how to play and what came before are told from the start', () => {
        expect(named('how-to-play', {})).toEqual(['buttons', 'hearts', 'magic', 'keys', 'cracks']);
        expect(named('backstory', {})).toEqual(['wish', 'seal', 'adviser']);
        /* and no part of it is an empty card */
        for (const id of ['how-to-play', 'backstory'])
            for (const entry of section(id).entries) expect(entry.summary, entry.id).toBeTruthy();
        /* the wizard's own secret waits for its place in the story */
        const told = section('backstory').entries.map(e => e.summary);
        expect(told.join(' ')).not.toMatch(/Ganon|Agahnim|Zelda/);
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
