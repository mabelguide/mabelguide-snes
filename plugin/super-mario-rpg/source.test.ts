import fs from 'node:fs';
import type { GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ALL_GROUPS, TRACKED } from './evidence.js';
import { FakeGame } from './running.fixtures.js';
import { source } from './source.js';

const stateOf = (game: FakeGame): GameState => need(game.look(), 'no state');
const counters = (game: FakeGame): Record<string, number> => need(stateOf(game).counters, 'none');

describe('which part of the game runs', () => {
    it('SMRPG-11: walking is play, in the place his room belongs to', () => {
        expect(stateOf(new FakeGame())).toMatchObject({
            phase: 'in_stage',
            locationId: 'marios-pad',
            flags: { fighting: false },
        });
    });

    it.each<[string, (game: FakeGame) => void]>([
        ['the logos, with nobody in the party', g => g.party()],
        ['the choice of a file', g => g.page(0)],
        ['the look at the files at the start', g => g.page(12)],
        ['the opening scene', g => g.page(14)],
        ['a room the opening plays by itself', g => g.demo(true)],
        ['a fight the opening plays by itself', g => [g.fight(), g.demo(true)]],
    ])('SMRPG-11: %s is the title, and says nothing of a game', (_, spoil) => {
        const game = new FakeGame();
        stateOf(game);
        spoil(game);
        const state = stateOf(game);
        expect(state).toMatchObject({ phase: 'title', locationId: 'menus', position: null });
        expect([state.counters, state.inventory, state.flagSets]).toEqual([
            undefined,
            undefined,
            undefined,
        ]);
        /* and nothing said before it comes back after */
        game.demo(false);
        game.party(0);
        game.walking();
        game.light(0);
        expect(game.look()).toBeNull();
    });

    it.each([1, 3, 4, 5, 7, 8])(
        'SMRPG-11: page %i is a menu: he stays where he was, and what it changes is told',
        page => {
            const game = new FakeGame();
            game.put(0x403040, 4);
            const before = stateOf(game);
            game.page(page);
            /* what the page draws with lies where he stood */
            game.fill(0x402000, 9, 0x77);
            game.fill(0x403d80, 32, 0x77);
            game.member(0, { level: 1, hp: 7, maxHp: 20 });
            const now = stateOf(game);
            expect(now).toMatchObject({ phase: 'paused', locationId: 'marios-pad' });
            expect(now.position).toEqual(before.position);
            expect(now.flagSets).toEqual(before.flagSets);
            expect(now.counters).toEqual({ ...before.counters, member0_hp: 7 });
        },
    );

    it('SMRPG-11: a menu that is the first thing seen gives his place, and no spot or marks', () => {
        const game = new FakeGame();
        game.page(1);
        const state = stateOf(game);
        expect(state).toMatchObject({ locationId: 'marios-pad', position: null, flagSets: {} });
        expect(state.counters).not.toHaveProperty('hiddenFound');
    });

    it.each([1, 2])('SMRPG-11: page %i opened in another room, as by a save state, keeps nothing', page => {
        const game = new FakeGame();
        game.put(0x403040, 4);
        stateOf(game);
        game.room(3);
        game.page(page);
        const state = stateOf(game);
        expect(state).toMatchObject({
            locationId: page === 1 ? 'bowsers-keep' : 'world-map',
            position: null,
            flagSets: {},
        });
        expect(state.counters).not.toHaveProperty('hiddenFound');
    });

    it('SMRPG-11: on the map of the world he is in none of the places', () => {
        const game = new FakeGame();
        game.put(0x403040, 4);
        const { flagSets } = stateOf(game);
        game.page(2);
        expect(stateOf(game)).toMatchObject({
            phase: 'in_stage',
            locationId: 'world-map',
            position: null,
            flagSets,
        });
    });

    it('SMRPG-12: in the dark between two rooms, what was last so stands', () => {
        const game = new FakeGame();
        const before = stateOf(game);
        game.light(0);
        game.room(510);
        game.at(0x402000, 48, 5);
        expect(game.look()).toEqual(before);
        game.room(189);
        expect(game.look()).toEqual(before);
        /* and it is told while the picture still gets light */
        game.light(4);
        expect(stateOf(game).position).toMatchObject({ x: 48, roomId: 189 });
        /* a ride, or the parade at the end, is no room either */
        const there = stateOf(game);
        game.page(9);
        game.fill(0x402000, 9, 0x77);
        expect(game.look()).toEqual(there);
        game.parade();
        expect(game.look()).toEqual(there);
    });

    it('SMRPG-12: in the dark before anything was seen, nothing is made up', () => {
        const game = new FakeGame();
        game.light(0);
        expect(game.look()).toBeNull();
    });

    it('SMRPG-12: a room with no map yet is said to be elsewhere', () => {
        const game = new FakeGame();
        game.room(351);
        expect(stateOf(game)).toMatchObject({ phase: 'in_stage', locationId: 'elsewhere' });
    });
});

describe('where he is', () => {
    it.each([
        [0, 90],
        [1, 117],
        [2, 180],
        [3, 243],
        [4, 270],
        [5, 297],
        [6, 0],
        [7, 63],
    ])('SMRPG-13: his spot, as high as he stands, facing way %i as %i degrees', (way, headingDeg) => {
        const game = new FakeGame();
        game.at(0x402000, 128, 525, 80, way);
        expect(stateOf(game).position).toEqual({ x: 128, y: 0, z: -445, headingDeg, roomId: 16 });
    });

    it('SMRPG-13: between two pixels he is between them', () => {
        const game = new FakeGame();
        game.word(0x402000, 383 * 16 + 8);
        expect(stateOf(game).position?.x).toBe(383.5);
    });
});

describe('a fight', () => {
    const inFight = (): FakeGame => {
        const game = new FakeGame();
        game.party(0, 4, 3, 1);
        game.member(4, { level: 3, hp: 30, maxHp: 33 });
        game.member(3, { level: 4, hp: 40, maxHp: 44 });
        game.member(1, { level: 5, hp: 50, maxHp: 55 });
        game.put(0x403040, 4);
        game.put(0x403d80, 9);
        game.put(0x7ff8b1, 10, 12);
        game.put(0x7efa0c, 6);
        [[0, 11], [4, 22], [3, 0]].forEach(([who = 0, hp = 0], i) => game.fighter(i, who, hp));
        return game;
    };

    it('SMRPG-14: leaves him where he stood, and the story as it was', () => {
        const game = inFight();
        const before = stateOf(game);
        game.fight();
        const now = stateOf(game);
        expect(now).toMatchObject({ phase: 'in_stage', flags: { fighting: true } });
        expect(now.position).toEqual(before.position);
        expect(now.flagSets).toEqual(before.flagSets);
        /* also when Mabel starts in the middle of it */
        const late = inFight();
        late.fight();
        expect(stateOf(late).position).toEqual(before.position);
    });

    it('SMRPG-14: has HP and FP of its own, and who stays out of it keeps theirs', () => {
        const game = inFight();
        game.fight();
        expect(counters(game)).toMatchObject({
            member0_hp: 11,
            member4_hp: 22,
            member3_hp: 0,
            member1_hp: 50,
            fp: 6,
            maxFp: 12,
        });
    });

    it('SMRPG-14: until its fighters are up, HP and FP are those from before it', () => {
        const game = inFight();
        game.fight(false);
        expect(counters(game)).toMatchObject({ member0_hp: 20, member4_hp: 30, fp: 10 });
    });

    it('SMRPG-14: HP is found by who a fighter is, for the game may line them up in another order', () => {
        const game = new FakeGame();
        game.party(0, 4);
        game.member(4, { level: 2, hp: 30, maxHp: 33 });
        /* Mallow first and nobody third, as seen in a fight on the way out of town */
        [[4, 11], [0, 28], [0xff, 0x5555]].forEach(([who = 0, hp = 0], i) => game.fighter(i, who, hp));
        game.fight();
        expect(counters(game)).toMatchObject({ member0_hp: 28, member4_hp: 11 });
    });

    it('SMRPG-14: one of the first three who isn’t among the fighters has no HP known', () => {
        const game = inFight();
        game.fighter(1, 2, 22);
        game.fight();
        const now = counters(game);
        expect(now).toMatchObject({ member0_hp: 11, member4_level: 3 });
        expect(now).not.toHaveProperty('member4_hp');
    });
});

describe('whom a big fight is about', () => {
    const MACK = 224;
    const GONE = 0x40;
    it('SMRPG-34: is kept while he leaps out of reach, and no longer than the fight', () => {
        const game = new FakeGame();
        game.foe(0, MACK, 400, 480);
        game.foe(1, 225, 10, 10);
        game.fight();
        expect(counters(game)).toMatchObject({ against: MACK });
        game.foe(0, MACK, 400, 480, GONE);
        expect(counters(game)).toMatchObject({ against: MACK });
        game.walking();
        expect(counters(game)).toMatchObject({ against: 0 });
        /* the next fight has its own */
        game.fight();
        expect(counters(game)).toMatchObject({ against: 0 });
    });

    it('SMRPG-34: is whoever is there now, when one goes and the next comes', () => {
        const game = new FakeGame();
        game.foe(0, 52, 9, 2000);
        game.fight();
        expect(counters(game)).toMatchObject({ against: 52 });
        game.foe(0, 52, 0, 2000, GONE);
        game.foe(1, 233, 1800, 1800);
        expect(counters(game)).toMatchObject({ against: 233 });
    });
});

describe('what he has', () => {
    it('SMRPG-15: is of those who walk with him, and what each wears', () => {
        const game = new FakeGame();
        game.party(0, 4);
        game.member(0, { level: 2, hp: 300, maxHp: 301, worn: [5, 0xff, 74] });
        game.member(4, { level: 1, hp: 9, maxHp: 20 });
        game.member(1, { level: 9, hp: 99, maxHp: 99 });
        /* what each was given in all: 48 makes the third */
        game.word(0x7ff800 + 10, 30);
        game.word(0x7ff800 + 20 + 10, 700);
        game.word(0x7ff8af, 999);
        game.put(0x7ff8b1, 7, 12);
        game.word(0x7ff8b3, 300);
        game.put(0x403040 + 0x88, 3);
        expect(counters(game)).toEqual({
            against: 0,
            member0_with: 1,
            member1_with: 0,
            member2_with: 0,
            member3_with: 0,
            member4_with: 1,
            member0_level: 2,
            member0_hp: 300,
            member0_maxHp: 301,
            member0_weapon: 5,
            member0_accessory: 74,
            member4_level: 1,
            member4_hp: 9,
            member4_maxHp: 20,
            coins: 999,
            fp: 7,
            maxFp: 12,
            frogCoins: 300,
            hiddenFound: 3,
            thingsHeld: 2,
            movesKnown: 2,
            toNextLevel: 18,
            levelStep: 32,
        });
    });

    it('SMRPG-15: the bag is all three of its lists, and an empty place is none', () => {
        const game = new FakeGame();
        game.put(0x7ff864, 37);
        game.put(0x7ff864 + 30, 96, 96);
        game.put(0x7ff864 + 60 + 14, 0);
        expect(stateOf(game).inventory).toEqual(['thing_37', 'thing_96', 'thing_0']);
    });

    it('SMRPG-15: the basket the game throws things away with is no thing he carries', () => {
        const game = new FakeGame();
        game.put(0x7ff864 + 30, 96, 160);
        expect(stateOf(game).inventory).toEqual(['thing_96']);
    });

    it('SMRPG-15: the marks of the story and the chests are the game’s own', () => {
        const game = new FakeGame();
        game.put(0x403040, 1);
        game.put(0x40309f, 128);
        game.put(0x4030a0, 5);
        game.put(0x403d80, 2);
        game.put(0x403d9f, 3);
        const { story, chestsFull } = need(stateOf(game).flagSets, 'none');
        expect([story?.length, story?.[0], story?.[95]]).toEqual([96, 1, 128]);
        expect([chestsFull?.length, chestsFull?.[0], chestsFull?.[31]]).toEqual([32, 2, 3]);
    });
});

describe('a look', () => {
    it.each<[string, (game: FakeGame) => void]>([
        ['walking', g => g.thing(0, { kind: 2, sprite: 0x106 })],
        ['a fight', g => [g.foe(0, 6, 9, 9), g.fight()]],
        ['a menu', g => g.page(1)],
    ])('SMRPG-16: is nothing at all when any of it can’t be read: %s', (_, set) => {
        const whole = new FakeGame();
        set(whole);
        stateOf(whole);
        const count = whole.reads.length;
        expect(count).toBeGreaterThan(9);
        for (let failing = 0; failing < count; failing++) {
            const game = new FakeGame();
            set(game);
            game.failing = failing;
            expect(game.look(), `read ${failing}`).toBeNull();
            expect(stateOf(game).phase).not.toBe('title');
        }
    });

    it('SMRPG-16: is taken again when the game moved on under it', () => {
        const game = new FakeGame();
        stateOf(game);
        const aLook = game.reads.length / 2;
        /* a new room, between two reads of the first look */
        for (let read = 0; read < aLook; read++) {
            const moving = new FakeGame();
            moving.onRead = n => {
                if (n !== read) return;
                moving.room(189);
                moving.at(0x402000, 90, 70);
                moving.member(0, { level: 1, hp: 5, maxHp: 20 });
            };
            expect(stateOf(moving), `read ${read}`).toMatchObject({
                position: { x: 90, roomId: 189 },
                counters: { member0_hp: 5 },
            });
        }
    });

    it('SMRPG-16: is nothing when the game never stands still', () => {
        const game = new FakeGame();
        game.onRead = n => game.word(0x402000, n);
        expect(game.look()).toBeNull();
    });

    it.each<[string, (game: FakeGame) => void]>([
        ['another part', g => g.put(0x7e0009, 0x55, 0x55, 0x55)],
        ['six in the party', g => g.put(0x3032, 6)],
        ['nobody we know in it', g => g.party(0, 5)],
    ])('SMRPG-16: is nothing where memory has what the game never puts there: %s', (_, spoil) => {
        const game = new FakeGame();
        spoil(game);
        expect(game.look()).toBeNull();
    });
});

describe('what is shown', () => {
    it('SMRPG-17: is only the groups that are on', () => {
        expect(new FakeGame(new Set()).look()).toBeNull();
        const place = stateOf(new FakeGame(new Set(['place'])));
        expect(place).toMatchObject({ locationId: 'marios-pad', position: null });
        expect([place.inventory, place.counters, place.flagSets]).toEqual([
            undefined,
            {},
            {},
        ]);
        const has: Record<string, (state: GameState) => unknown> = {
            position: ({ position }) => position,
            party: state => state.counters?.member0_level,
            gear: state => state.counters?.member0_weapon,
            coins: state => state.counters?.coins,
            frogCoins: state => state.counters?.frogCoins,
            bag: ({ inventory }) => inventory,
            story: state => state.flagSets?.story,
            hidden: state => state.counters?.hiddenFound,
            chests: state => state.flagSets?.chestsFull,
            around: ({ npcs }) => npcs,
        };
        /* every group but the one that all the others need, and the one that only a fight shows */
        expect(new Set(['place', 'foes', ...Object.keys(has)])).toEqual(ALL_GROUPS);
        const armed = (groups: typeof ALL_GROUPS): FakeGame => {
            const game = new FakeGame(groups);
            game.member(0, { level: 1, hp: 20, maxHp: 20, worn: [5, 37, 74] });
            return game;
        };
        for (const [group, of] of Object.entries(has)) {
            const most = new Set([...ALL_GROUPS].filter(g => g !== group));
            const state = stateOf(armed(most));
            for (const [other, value] of Object.entries(has))
                expect(value(state) === undefined || value(state) === null, `${other} without ${group}`).toBe(
                    other === group,
                );
            expect(of(stateOf(armed(ALL_GROUPS)))).toBeDefined();
        }
    });

    it('SMRPG-17: whom he fights is told only with its group on', () => {
        const fought = (groups: typeof ALL_GROUPS): GameState['enemies'] => {
            const game = new FakeGame(groups);
            game.foe(0, 6, 9, 9);
            game.fight();
            return stateOf(game).enemies;
        };
        expect(fought(ALL_GROUPS)).toHaveLength(1);
        expect(fought(new Set([...ALL_GROUPS].filter(g => g !== 'foes')))).toBeUndefined();
    });

    it('SMRPG-17: a count waits for everything it counts', () => {
        const without = (group: string): Record<string, number> =>
            counters(new FakeGame(new Set([...ALL_GROUPS].filter(g => g !== group))));
        for (const group of ['bag', 'gear']) expect(without(group)).not.toHaveProperty('thingsHeld');
        expect(without('party')).not.toHaveProperty('movesKnown');
        expect(without('coins')).toMatchObject({ thingsHeld: 0, movesKnown: 1 });
    });

    it('SMRPG-17: README.md names the run for each', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const proved = readme.slice(readme.indexOf('### What the runs proved'));
        expect(proved).toMatch(/^### What the runs proved/);
        const named = [...proved.matchAll(/^\| `(\w+)`/gm)].map(([, group]) => group);
        expect(new Set(named)).toEqual(TRACKED);
        expect(TRACKED).toBe(ALL_GROUPS);
        const game = new FakeGame();
        const shipped = need(source.createSession(game.memory)?.poll(), 'nothing told');
        const { provenance: _, ...told } = shipped;
        expect(stateOf(game)).toMatchObject(told);
    });

    it('SMRPG-17: README’s Caveats has a line for all that ships and no run saw the game change', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const [at, after] = ['\n## Caveats\n', '\n## Limitations\n'].map(h => readme.indexOf(h));
        const caveats = readme.slice(at, after);
        expect(at).toBeGreaterThan(0);
        expect(caveats).toContain('[Limitations](#limitations)');
        const lines = [...caveats.matchAll(/^- \*\*(.+) \(untested\):\*\* \S/gm)];
        expect(lines.map(([, what]) => what)).toEqual([
            'The story once Mallow has joined',
            'Side quests',
            'Chests',
            'Hidden chests',
            'Frog Coins',
            'Toadstool, Bowser and Geno',
            'A level above 2',
            'Shops past Bandit’s Way, and when each opens',
            'Things kept for later',
            'The story so far, who is who and Chat’s hints past Bandit’s Way',
            'Three of the eight ways he can face',
            'Enemies and people past Bandit’s Way',
            'Places past Bandit’s Way',
        ]);
        /* no bullet there goes without the word */
        expect(caveats.match(/^- /gm)).toHaveLength(lines.length);
    });
});
