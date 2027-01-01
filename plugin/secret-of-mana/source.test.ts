import fs from 'node:fs';
import {
    checkCatalogue,
    evaluate,
    getCounterView,
    noLabelsContext,
    themeProblems,
    type GameState,
} from '@mabelguide/sdk';
import { unreadConditions } from '@mabelguide/sdk/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { need } from '../console/need.js';
import { ALL_GROUPS, TRACKED } from './evidence.js';
import { atLeast } from './marks.js';
import { SPIRITS } from './names.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';
import { source } from './source.js';

afterEach(() => {
    vi.useRealTimers();
});

/** The spells among the things Items may show. */
const spellItems = pack.catalogue.items.filter(({ id }) => id.startsWith('spell'));
const stateOf = (game: FakeGame): GameState => need(game.look(), 'no state');

describe('a sample', () => {
    it('MANA-20: is nothing at all when any of it cannot be read', () => {
        const whole = new FakeGame();
        stateOf(whole);
        /* the clock; the screen, the moment, the heroes and who is near, the list of the map, names, bags, weapons, marks, money; the clock again */
        expect(whole.reads).toEqual([
            0xf4, 0x29, 0xd4, 0xe000, 0xc800, 0xcc00, 0xcc24, 0xcc54, 0xcf00, 0xcc6a, 0xf4,
        ]);
        for (const failing of whole.reads.slice(1).keys()) {
            const game = new FakeGame();
            game.failing = failing;
            expect(game.look(), `read ${failing}`).toBeNull();
            game.failing = -1;
            expect(stateOf(game)).toEqual({ ...stateOf(whole), provenance: expect.anything() });
        }
    });

    it('MANA-20: keeps nothing of a look the game moved on under', () => {
        const game = new FakeGame();
        stateOf(game);
        game.goTo(131, 100, 100);
        game.isRunning = true;
        expect(game.look()).toBeNull();
        game.isRunning = false;
        game.bright(0);
        expect(game.look()).toMatchObject({ locationId: 'below-the-falls' });
    });

    it('MANA-21: says nothing of what no run has proved', () => {
        expect(new FakeGame(new Set()).look()).toBeNull();
        const only = (
            ...groups: (
                'position' | 'party' | 'money' | 'weapons' | 'carried' | 'spells' | 'story'
            )[]
        ) => {
            const game = new FakeGame(new Set(['place', ...groups]));
            game.weapon(1, 0, 1);
            game.mark(0xb9, 2);
            return stateOf(game);
        };
        const { locationId, position, counters, flagSets } = only();
        expect([locationId, position, counters, flagSets]).toEqual([
            'below-the-falls',
            null,
            {},
            {},
        ]);
        expect(only('position').position).not.toBeNull();
        expect(only('money').counters).toEqual({ money: 0 });
        expect(only('weapons')).toMatchObject({
            counters: { hero1_weapon: 9 },
            equipped: 'weapon-9',
            inventory: ['weapon-9'],
        });
        expect(only('money').inventory).toBeUndefined();
        expect(Object.keys(only('party').counters ?? {})).toHaveLength(8);
        expect(only('carried')).toMatchObject({ counters: { carried0: 0 }, inventory: [] });
        expect(only('carried').equipped).toBeUndefined();
        expect(Object.keys(only('spells').flagSets ?? {})).toEqual(['spells2', 'spells3']);
        const story = only('story');
        expect([story.counters, Object.keys(story.flagSets ?? {})]).toEqual([
            { orbs1: 2, seedsAtRest: 0, chestsOpened: 0 },
            ['story'],
        ]);
    });

    it('MANA-21: what ships is what README names a run for', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const runs = readme.slice(readme.indexOf('### What the runs proved'));
        expect(runs).toMatch(/^### What the runs proved/);
        const proved = runs.slice(runs.indexOf('| Group | Run |'));
        const named = [...proved.matchAll(/^\| `(\w+)`/gm)].map(([, group]) => group);
        expect(new Set(named)).toEqual(TRACKED);
        expect(TRACKED).toBe(ALL_GROUPS);
    });

    it('MANA-21: README’s Caveats has a line for all that ships and no run saw the game change', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const [at, after] = ['\n## Caveats\n', '\n## Limitations\n'].map(h => readme.indexOf(h));
        const caveats = readme.slice(at, after);
        expect(at).toBeGreaterThan(0);
        expect(caveats).toContain('[Limitations](#limitations)');
        const lines = [...caveats.matchAll(/^- \*\*(.+) \(untested\):\*\* \S/gm)];
        expect(lines.map(([, what]) => what)).toEqual([
            'Spells',
            'Every weapon but the sword',
            'How far a weapon is forged',
            'How good each is with a weapon or a spirit',
            'Things carried, and anything worn but the first clothes',
            'The Girl and the Sprite',
            'A level above 1',
            'Weapon orbs but the sword’s first',
            'The story after the first village',
            'Spirits and others who give something',
            'Chests but the elder’s',
            'Names of people',
            'A boss but the first',
            'Ways out that come and go with the story',
        ]);
        /* each is of something that ships, and no bullet there goes without the word */
        expect(caveats.match(/^- /gm)).toHaveLength(lines.length);
    });

    it('MANA-20: a look is dated, and the shipped reader sends every group', () => {
        const heldAt = 1_700_000_000_000;
        vi.useFakeTimers({ now: heldAt, toFake: ['Date'] });
        const game = new FakeGame();
        const session = need(source.createSession(game.memory), 'no session');
        expect(session.poll()).toEqual(game.look());
        expect(session.poll()?.provenance.asOf).toBe(heldAt);
    });
});

describe('where one is', () => {
    it.each([
        ['up', 0, 0],
        ['down', 1, 180],
        ['right', 2, 90],
        ['left', 0x82, 270],
    ])('MANA-22: on the led hero’s spot, facing %s', (_, facing, headingDeg) => {
        const game = new FakeGame();
        game.join(3, {});
        game.at(3, 700, 90, facing);
        game.ledBy(3);
        expect(stateOf(game).position).toEqual({ x: 700, y: 0, z: -90, headingDeg, roomId: 128 });
    });

    it('MANA-23: on the way to another map, what was last so stands', () => {
        const game = new FakeGame();
        stateOf(game);
        game.leaveFor(131);
        expect(stateOf(game)).toMatchObject({
            locationId: 'below-the-falls',
            position: { x: 500 },
        });
        for (const off of [0x8f, 0]) {
            game.goTo(131, 30, 40);
            game.bright(off);
            expect(stateOf(game)).toMatchObject({ locationId: 'below-the-falls' });
        }
        game.bright(1);
        expect(stateOf(game)).toMatchObject({ locationId: 'potos', position: { x: 30 } });
        /* and with nothing told before it, nothing is made up */
        const early = new FakeGame();
        early.bright(0x8f);
        expect(early.look()).toBeNull();
    });

    it.each([
        [0, 0],
        [256, 270],
        [768, 90],
        [1023, 0.3515625],
    ])(
        'MANA-24: in flight, over the world, its %i of 1024 steps being %f degrees',
        (steps, deg) => {
            const game = new FakeGame();
            game.fly(1078, 1284, steps);
            expect(stateOf(game)).toMatchObject({
                locationId: 'world',
                position: { x: 1078, z: -1284, headingDeg: deg, roomId: 512 },
            });
        },
    );

    it('MANA-24: a flight of the story’s own, or out of a cannon, shows no world', () => {
        const game = new FakeGame();
        game.fly(1078, 1284, 0, 1);
        expect(stateOf(game)).toMatchObject({
            phase: 'in_stage',
            locationId: 'menus',
            position: null,
            counters: { hero1_hp: 40 },
        });
    });

    it('MANA-25: a scene nobody walks about in is no place', () => {
        const game = new FakeGame();
        game.goTo(176, 520, 778);
        expect(stateOf(game)).toMatchObject({ locationId: 'menus', position: null });
        expect(pack.ui?.statusStrip?.(stateOf(game))).toBeNull();
        expect(pack.describeState?.(stateOf(game))).toEqual([]);
    });

    it.each<[string, (g: FakeGame) => void]>([
        ['as the console starts', g => g.title()],
        ['with nobody who can stand', g => g.join(1, { hp: 0, maxHp: 0 })],
        ['with somebody else in his place', g => g.ram.set([0x13], 0xe180)],
        ['on a map there is none of', g => g.goTo(0x5555, 1, 1)],
    ])('MANA-26: the title is no play: %s', (_, spoil) => {
        const game = new FakeGame();
        stateOf(game);
        spoil(game);
        const title = stateOf(game);
        expect(title).toMatchObject({ phase: 'title', locationId: 'menus', position: null });
        expect([title.counters, title.flagSets]).toEqual([undefined, undefined]);
        /* and what was so before it is forgotten */
        const after = new FakeGame();
        stateOf(after);
        after.title();
        stateOf(after);
        after.ram.set(new FakeGame().ram);
        after.bright(0x8f);
        expect(after.look()).toBeNull();
    });
});

describe('what they have', () => {
    const three = (): FakeGame => {
        const game = new FakeGame();
        game.join(1, { level: 12, hp: 87, maxHp: 304, weapon: 1 });
        game.join(2, { level: 11, hp: 300, maxHp: 301, mp: 9, maxMp: 20, weapon: 5, forged: 3 });
        game.join(3, { level: 10, hp: 0, maxHp: 290, mp: 3, maxMp: 30, weapon: 6 });
        game.weapon(1, 0, 1);
        game.weapon(5, 3, 4, 2);
        return game;
    };

    it('MANA-30: level, HP and MP are of whoever is there, and gold is the party’s', () => {
        const game = three();
        game.money(0x012345);
        expect(stateOf(game).counters).toMatchObject({
            money: 0x012345,
            hero1_level: 12,
            hero1_hp: 87,
            hero1_maxHp: 304,
            hero1_mp: 0,
            hero1_maxMp: 0,
            hero1_weapon: 9,
            hero2_level: 11,
            hero2_hp: 300,
            hero2_maxHp: 301,
            hero2_mp: 9,
            hero2_maxMp: 20,
            hero2_weapon: 48,
            hero3_level: 10,
            hero3_hp: 0,
            hero3_maxHp: 290,
            hero3_mp: 3,
            hero3_maxMp: 30,
        });
        /* the sprite holds a kind that isn’t found */
        expect(stateOf(game).counters).not.toHaveProperty('hero3_weapon');
        game.leave(2);
        const left = Object.keys(stateOf(game).counters ?? {});
        expect(left.filter(key => key.startsWith('hero2'))).toEqual([]);
        expect(left).toContain('hero3_hp');
    });

    it('MANA-63: one the story has leave is gone from the top line and Chat, though the HP stays', () => {
        const game = new FakeGame();
        game.join(2, { hp: 33, maxHp: 45 });
        const told = () => {
            const state = stateOf(game);
            return [pack.ui?.statusStrip?.(state)?.detail, ...(pack.describeState?.(state) ?? [])];
        };
        expect(told().join()).toContain('33/45');
        game.leave(2);
        /* as the order for it leaves her: every number as it was */
        expect(game.ram[0xe382]).toBe(33);
        expect(told().join()).not.toContain('33/45');
    });

    it('MANA-31: a weapon is told of once it is found: the sword is in the pack from the start', () => {
        const game = new FakeGame();
        const weapons = () => {
            const { inventory = [], counters, equipped } = stateOf(game);
            return [
                inventory.filter(id => id.startsWith('weapon')),
                counters?.hero1_weapon,
                equipped,
            ];
        };
        game.weapon(1, 0, 0);
        game.weapon(2, 0, 0);
        expect(weapons()).toEqual([[], undefined, undefined]);
        game.weapon(1, 0, 1);
        expect(weapons()).toEqual([['weapon-9'], 9, 'weapon-9']);
        /* the most there is: forged eight times. It takes the place of the one before it */
        game.weapon(1, 8, 8);
        game.join(1, { level: 3, hp: 40, maxHp: 60, weapon: 1, forged: 8 });
        expect(weapons()).toEqual([['weapon-17'], 17, 'weapon-17']);
        /* and what is none is left out: some scenes have 0xf1 there */
        game.ram[0xe1e3] = 0xf1;
        expect(weapons()).toEqual([['weapon-17'], undefined, undefined]);
    });

    it('MANA-105: how good each is with a weapon or a spirit’s magic is told once they have it, each from its own half of a byte', () => {
        const game = three();
        const learned = () =>
            Object.entries(stateOf(game).counters ?? {}).filter(([id]) =>
                /_(skill|magic)\d$/.test(id),
            );
        for (const kind of [0, 2, 3, 4, 5, 6, 7]) game.weapon(kind, 0xff, 0);
        game.weapon(1, 0, 0);
        game.join(1, { skill: [0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0] });
        game.join(2, {
            skill: [0x87, 0x65, 0x43, 0x21, 0x12, 0x34, 0x56, 0x70],
            spells: [0x08, 0, 0x08, 0, 0, 0, 0, 0],
        });
        game.join(3, { skill: [0, 0, 0, 0, 0x05, 0, 0, 0], spells: [0, 0x01, 0, 0, 0, 0, 0, 0] });
        /* the sword is in the pack before it is found, and what nobody has isn't told */
        expect(learned()).toEqual([
            ['hero2_magic0', 1],
            ['hero2_magic2', 3],
            ['hero3_magic1', 5],
        ]);
        game.weapon(1, 0, 1);
        game.weapon(6, 0, 1);
        expect(learned()).toEqual([
            ['hero1_skill1', 2],
            ['hero1_skill6', 7],
            ['hero2_skill1', 7],
            ['hero2_skill6', 2],
            ['hero2_magic0', 1],
            ['hero2_magic2', 3],
            ['hero3_skill1', 0],
            ['hero3_skill6', 0],
            ['hero3_magic1', 5],
        ]);
    });

    it('MANA-105: the weapon in hand has its points toward the next level, each hero’s own, and none at the last', () => {
        const game = three();
        for (const kind of [0, 1, 2, 3, 4, 5, 6, 7]) game.weapon(kind, 0, 1);
        const points = [11, 22, 33, 44, 55, 66, 77, 88];
        game.join(1, { weapon: 2, skill: [0x12, 0x34, 0x56, 0x78], skillPoints: points });
        game.join(2, { weapon: 5, skill: [0x12, 0x34, 0x56, 0x78], skillPoints: points });
        game.join(3, { weapon: 7, skill: [0x12, 0x34, 0x56, 0x78], skillPoints: points });
        const shown = [1, 2, 3].map(who => {
            const list = (pack.catalogue.inventoryLayouts ?? []).find(l => l.id === `hero-${who}`);
            const id = `hero${who}_skillPoints`;
            expect(list?.kind === 'counters' ? list.counters : []).toContain(id);
            const { label, max } = need(
                (pack.catalogue.counters ?? []).find(c => c.id === id),
                id,
            );
            return [label, stateOf(game).counters?.[id], max];
        });
        expect(shown).toEqual([
            ['Skill to next level', 33, 99],
            ['Skill to next level', 66, 99],
            ['Skill to next level', undefined, 99],
        ]);
    });

    it('MANA-105: a skill that waits for the forging says so, and counts again once the weapon is forged', () => {
        const game = three();
        const sword = (skill: number, forged: number): string => {
            game.weapon(1, forged, 8);
            game.join(1, {
                weapon: 1,
                forged,
                skill: [skill, 0, 0, 0],
                skillPoints: [0, 40, 0, 0, 0, 0, 0, 0],
            });
            const counter = pack.catalogue.counters.find(({ id }) => id === 'hero1_skillPoints');
            return getCounterView(need(counter, 'no such card'), stateOf(game))?.text ?? 'no card';
        };
        /* as often as it was forged, and once more */
        expect([0, 1, 2].map(skill => sword(skill, 0))).toEqual([
            '40/99',
            'Forge it first',
            '40/99',
        ]);
        expect([2, 3].map(skill => sword(skill, 2))).toEqual(['40/99', 'Forge it first']);
        expect(sword(3, 3)).toBe('40/99');
        /* and at the last level there is nothing to forge it for */
        expect([sword(7, 7), sword(8, 7)]).toEqual(['40/99', 'no card']);
    });

    it('MANA-105: Items names no weapon and no spirit there before they have it', () => {
        const game = three();
        const named = () => {
            const state = stateOf(game);
            return (pack.catalogue.counters ?? [])
                .filter(({ id }) => /_(skill|magic)\d$/.test(id))
                .filter(c => evaluate(need(c.revealWhen, c.id), state) === 'met')
                .map(({ id, label }) => `${id} ${label}`);
        };
        for (const kind of [0, 1, 2, 3, 4, 5, 6, 7]) game.weapon(kind, 0xff, 0);
        expect(named()).toEqual([]);
        game.weapon(2, 1, 1);
        game.join(3, { spells: [0, 0, 0, 0, 0, 0, 0x04, 0] });
        expect(named()).toEqual([
            'hero1_skill2 Axe',
            'hero2_skill2 Axe',
            'hero3_skill2 Axe',
            'hero3_magic6 Shade’s magic',
        ]);
        /* each is in a list of whoever it is of */
        const lists = (pack.catalogue.inventoryLayouts ?? []).filter(({ id }) =>
            id.startsWith('skill-'),
        );
        expect(lists.map(({ title }) => title)).toEqual([
            'Hero’s Skill',
            'Girl’s Skill',
            'Sprite’s Skill',
        ]);
    });

    it('MANA-54: how many orbs of a kind were found is told from the first on', () => {
        const game = new FakeGame();
        const orbs = () =>
            Object.entries(stateOf(game).counters ?? {}).filter(([key]) => key.startsWith('orbs'));
        game.mark(0xb8, 0);
        expect(orbs()).toEqual([]);
        game.mark(0xb9, 1);
        game.mark(0xbf, 8);
        expect(orbs()).toEqual([
            ['orbs1', 1],
            ['orbs7', 8],
        ]);
        expect(pack.catalogue.counters?.find(c => c.id === 'orbs7')?.label).toBe('Javelin orbs');
    });

    it('MANA-40: the save’s marks are read, each from its own place', () => {
        const game = new FakeGame();
        game.mark(0x10, 5);
        game.mark(0xd0, 1);
        const state = stateOf(game);
        const met = (mark: number, value: number) => evaluate(atLeast(mark, value), state);
        expect([met(0x10, 5), met(0x10, 6), met(0xd0, 1), met(0xd3, 1)]).toEqual([
            'met',
            'unmet',
            'met',
            'unmet',
        ]);
    });

    it('MANA-32: each spell is told once its spirit gives it, and to whom', () => {
        const game = three();
        const known = () => {
            const state = stateOf(game);
            return spellItems
                .filter(item => evaluate(need(item.revealWhen, 'no gate'), state) === 'met')
                .map(({ label, category }) => `${category ?? ''}: ${label}`);
        };
        expect(known()).toEqual([]);
        /* her three are the bits from 3 on; the fifth spirit's first two come before its last */
        game.join(2, { spells: [0x20, 0, 0, 0, 0, 0x18, 0, 0] });
        expect(known()).toEqual(['Gnome: Defender', 'Dryad: Revivifier', 'Dryad: Wall']);
        expect(stateOf(game).inventory?.filter(id => id.startsWith('spell'))).toEqual([
            'spell-2-0-2',
            'spell-2-5-0',
            'spell-2-5-1',
        ]);
        game.join(3, { spells: [0x01, 0, 0, 0, 0, 0, 0x04, 0] });
        expect(known().slice(3)).toEqual(['Gnome: Earth Slide', 'Shade: Dispel Magic']);
        /* whoever isn't there has none, rather than "not known" */
        game.leave(3);
        expect(stateOf(game).flagSets?.spells3).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
        expect(known()).toHaveLength(3);
    });
});

describe('the pack', () => {
    it('MANA-33: is whole, and says where they are and how they are', () => {
        expect(checkCatalogue(pack.catalogue)).toEqual([]);
        expect(themeProblems(need(pack.theme, 'no theme'))).toEqual([]);
        const game = new FakeGame();
        game.join(2, { hp: 45, maxHp: 45 });
        const strip = () =>
            pack.ui?.statusStrip?.(stateOf(game), {
                ...noLabelsContext(pack.catalogue),
                locationName: id => (id === 'below-the-falls' ? 'Below the Falls' : undefined),
            });
        expect(strip()).toEqual({
            label: 'Below the Falls',
            detail: '40/60 · 45/45 HP',
            detailShort: '40/60 · 45/45',
            tone: 'normal',
        });
        game.join(2, { hp: 11, maxHp: 45 });
        expect(strip()).toMatchObject({ tone: 'warning' });
        game.goTo(131, 1, 1);
        expect(strip()).toMatchObject({ label: 'Maps not built yet' });
        expect(pack.describeState?.(stateOf(game))).toEqual([
            'at Maps not built yet',
            'Hero: level 3; 40/60 HP',
            'Girl: level 1; 11/45 HP',
            '0 GP',
        ]);
    });

    it('MANA-32: with none known, the app is told so: a list left out reads as not reported', () => {
        expect(stateOf(new FakeGame()).inventory).toEqual([]);
    });

    it('MANA-32: has the game’s 42 spells, three for each spirit and who has it', () => {
        expect(SPIRITS).toHaveLength(8);
        expect(spellItems).toHaveLength(42);
        expect(new Set(pack.catalogue.items.map(({ id }) => id)).size).toBe(42 + 11 + 72 + 60);
    });
});

it('MANA-21: everything a row, a pin or a step asks is something the reader sends', () => {
    /* with all three there: nobody has any HP before they have come along */
    const game = new FakeGame();
    game.join(2, { hp: 30, maxHp: 30 });
    game.join(3, { hp: 30, maxHp: 30 });
    const state = stateOf(game);
    /* a mark of the story that isn't sent is refused where it is asked (marks.ts), on the maps too */
    expect(unreadConditions(pack.catalogue, state, { places: {}, sharedLayers: [] })).toEqual([]);
    expect(pack.catalogue.flagSets.filter(set => !(set in (state.flagSets ?? {})))).toEqual([]);
});
