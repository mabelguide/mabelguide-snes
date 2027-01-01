import fs from 'node:fs';
import { Bytes, checkCatalogue, themeProblems, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf, madeUpCartridge } from './cartridge.fixtures.js';
import { finalFantasyViExtractor } from './extractor.js';
import { TRACKED } from './evidence.js';
import { FLAG_SETS } from './flags.js';
import { foesNear } from './foes-near.js';
import { wearable } from './held.js';
import { KINDS } from './kinds.js';
import { ESPER_NAMES, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { BATTLE, FakeGame, FIELD, MENU } from './running.fixtures.js';
import { isWholeSave } from './save.js';
import { source } from './source.js';

const stateOf = (game: FakeGame): GameState => need(game.state(), 'no state');

describe('a sample', () => {
    it('FFVI-20: is nothing at all when any of it cannot be read', () => {
        const whole = new FakeGame();
        whole.look();
        const first = whole.reads.length;
        whole.tick();
        expect(whole.look()).not.toBeNull();
        /* the clock, where he is, the save, the map's tiles and how they behave, the clock */
        expect(whole.reads.slice(first)).toEqual([0x21d, 0, 0x1503, 0x10000, 0x7600, 0x21d]);
        /* the last only says the rest are of one moment: failing, all is read again */
        for (const failing of [0, 1, 2, 3, 4]) {
            const game = new FakeGame();
            game.look();
            game.tick();
            game.failing = first + failing;
            expect(game.look(), `read ${failing}`).toBeNull();
            game.failing = -1;
            expect(game.state()).toMatchObject({ locationId: 'map-3-1-1' });
        }
    });

    it('FFVI-20: keeps nothing of a look the game moved on under', () => {
        const game = new FakeGame();
        stateOf(game);
        game.enter(7);
        game.look();
        game.isRunning = true;
        expect(game.look()).toBeNull();
        game.isRunning = false;
        game.ram[0x1503] = BATTLE;
        expect(stateOf(game).locationId).toBe('map-3-1-1');
    });

    it('FFVI-20: a second look keeps nothing of a first the game moved on under', () => {
        const game = new FakeGame();
        stateOf(game);
        game.enter(7);
        game.look();
        game.tick();
        /* a fight begins as the first look ends, five reads in */
        game.before.set(game.reads.length + 5, () => {
            game.tick();
            game.ram[0x1503] = BATTLE;
        });
        expect(game.look()?.locationId).toBe('map-3-1-1');
    });

    it('FFVI-21: says nothing of what no run has proved', () => {
        expect(new FakeGame(new Set()).state()).toBeNull();
        const place = stateOf(new FakeGame(new Set(['place'])));
        expect(place).toMatchObject({ locationId: 'map-3-1-1', position: null, counters: {} });
        expect(place.inventory).toBeUndefined();
        expect(place.flagSets).toEqual({});
    });

    it('FFVI-21: what ships is what README names a run for', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const proved = readme.slice(
            readme.indexOf('### What the runs proved'),
            readme.indexOf('Not seen in a run:'),
        );
        const named = [...proved.matchAll(/^\| `(\w+)`/gm)].map(([, group]) => group);
        expect(named.length).toBeGreaterThan(0);
        expect(new Set(named)).toEqual(TRACKED);
        /* and it is that set the shipped reader goes by */
        const game = withParty();
        const shipped = need(source.createSession(game.memory), 'no session');
        shipped.poll();
        game.tick();
        expect(shipped.poll()?.counters).toEqual(stateOf(withParty()).counters);
    });
});

describe('where he is', () => {
    it('FFVI-22: the room is the one the Map was built for, found from the running game', () => {
        const { assets } = finalFantasyViExtractor().listAssets(
            [fileOf(madeUpCartridge())],
            'folder',
        );
        const drawn = assets.flatMap(a => a.locations ?? []);
        const game = new FakeGame();
        const seen = [
            [3, 3],
            [9, 3],
            /* the doorway's own step, out in the dark */
            [3, 5],
        ].map(([x = 0, y = 0]) => {
            game.at(x, y);
            return stateOf(game).locationId;
        });
        expect(seen).toEqual(['map-3-1-1', 'map-3-8-2', 'map-3-1-1']);
        for (const id of seen) expect(drawn).toContain(id);
    });

    it.each([
        [0, 0],
        [1, 90],
        [2, 180],
        [3, 270],
    ])('FFVI-23: at the middle of his tile, facing %i as %i degrees', (facing, headingDeg) => {
        const game = new FakeGame();
        game.at(4, 3, facing);
        expect(stateOf(game).position).toEqual({ x: 72, y: 0, z: -56, headingDeg });
    });

    it('FFVI-24: a change to the tiles while he is there does not make it another room', () => {
        const game = new FakeGame();
        stateOf(game);
        /* a passage opens to the left */
        game.ram[0x10000 + 2 * 256] = 2;
        expect(stateOf(game).locationId).toBe('map-3-1-1');
        /* and is part of what is found when he comes again */
        game.ram[0x84] = 1;
        stateOf(game);
        game.ram[0x84] = 0;
        expect(stateOf(game).locationId).toBe('map-3-0-1');
    });

    it('FFVI-25: between two maps what was last so stands', () => {
        const game = new FakeGame();
        expect(stateOf(game).locationId).toBe('map-3-1-1');
        game.ram[0x84] = 1;
        game.at(9, 3);
        expect(stateOf(game).locationId).toBe('map-3-1-1');
        /* the save says the next map, and the tiles are still the last one's */
        game.ram[0x84] = 0;
        game.word(0x1f64, 7);
        expect(stateOf(game).locationId).toBe('map-3-1-1');
        game.word(0x82, 7);
        expect(stateOf(game).locationId).toBe('map-7-8-2');
        const early = new FakeGame();
        early.ram[0x84] = 1;
        expect(early.state()).toBeNull();
    });

    it('FFVI-52: keeps nothing of a map still being unpacked, while the clock stands still', () => {
        const game = new FakeGame();
        stateOf(game);
        /* its number and record are here, and the tiles are still the last map's, half made */
        game.enter(7);
        game.ram.fill(1, 0x10000, 0x10000 + 4 * 256);
        for (let looks = 0; looks < 5; looks++) expect(game.look()?.locationId).toBe('map-3-1-1');
        /* the last tiles come, and only then does the game go on */
        game.enter(7);
        expect(game.look()?.locationId).toBe('map-3-1-1');
        game.tick();
        expect(game.look()?.locationId).toBe('map-7-1-1');
        /* starting in the middle of it, there is nothing to say yet */
        const early = new FakeGame();
        expect(early.look()).toBeNull();
    });

    it.each([
        ['a fight', BATTLE],
        ['the menu', MENU],
    ])('FFVI-52: after %s too, his place waits for the clock', (_, part) => {
        const game = new FakeGame();
        stateOf(game);
        game.ram[0x1503] = part;
        stateOf(game);
        game.ram[0x1503] = FIELD;
        /* where he is isn't back yet */
        game.at(9, 3);
        expect(game.look()?.locationId).toBe('map-3-1-1');
        game.at(3, 3);
        game.tick();
        expect(game.look()).toMatchObject({ locationId: 'map-3-1-1', phase: 'in_stage' });
    });

    it('FFVI-52: a look the game moved on under isn’t the one that saw the clock before', () => {
        const game = new FakeGame();
        stateOf(game);
        game.enter(7);
        /* as the first look asks for the clock again, three reads in */
        game.before.set(game.reads.length + 3, () => game.tick());
        expect(game.look()?.locationId).toBe('map-3-1-1');
        game.tick();
        expect(game.look()?.locationId).toBe('map-7-1-1');
    });

    it('FFVI-52: once it has moved, two looks in one frame are both good', () => {
        const game = new FakeGame();
        stateOf(game);
        game.at(9, 3);
        expect(game.look()?.locationId).toBe('map-3-8-2');
    });

    it('FFVI-52: coming out into a world waits for the clock as well', () => {
        const game = new FakeGame();
        stateOf(game);
        game.walk(1, 1, 0);
        expect(game.look()?.locationId).toBe('map-3-1-1');
        game.walk(65, 77, 3);
        game.tick();
        expect(game.look()).toMatchObject({ locationId: 'world-1', position: { x: 1048 } });
    });

    it('FFVI-53: in the airship and on a chocobo the arrow goes where they go', () => {
        const game = new FakeGame();
        game.walk(65, 77, 3);
        expect(stateOf(game).position).toMatchObject({ x: 65 * 16 + 8, headingDeg: 270 });
        for (const vehicle of [1, 2]) {
            /* past the edge the world begins again: only 12 bits are of the place */
            game.ride(vehicle, 0x1000 | (200 * 16 + 3), 30 * 16 + 5, 0);
            expect(stateOf(game).position).toEqual({ x: 3203, y: 0, z: -485, headingDeg: 0 });
            /* the game counts its turns the other way round from a compass */
            game.ride(vehicle, 200 * 16 + 3, 30 * 16 + 5, 90);
            expect(stateOf(game).position?.headingDeg).toBe(270);
            game.ride(vehicle, 200 * 16 + 3, 30 * 16 + 5, 359);
            expect(stateOf(game).position?.headingDeg).toBe(1);
        }
        game.walk(200, 30, 1);
        expect(stateOf(game).position).toMatchObject({ x: 200 * 16 + 8, headingDeg: 90 });
    });

    it('FFVI-26: out in a world he is on that world’s map, by his tile', () => {
        const game = new FakeGame();
        game.walk(65, 77, 3);
        expect(stateOf(game)).toMatchObject({
            locationId: 'world-1',
            position: { x: 65 * 16 + 8, y: 0, z: -(77 * 16 + 8), headingDeg: 270 },
        });
        game.word(0x1f64, 1);
        expect(stateOf(game).locationId).toBe('world-2');
        /* the current between them has no map */
        game.word(0x1f64, 2);
        expect(stateOf(game).locationId).toBe('world-2');
    });

    it('FFVI-27: a fight keeps the place, the menu is a pause, and the title says nothing', () => {
        const game = new FakeGame();
        const before = stateOf(game);
        game.word(0x82, 0x1234);
        game.ram[0x1503] = BATTLE;
        expect(stateOf(game)).toEqual(before);
        game.ram[0x1503] = MENU;
        expect(stateOf(game)).toEqual({ ...before, phase: 'paused' });
        game.ram[0x1503] = 0x7e;
        expect(stateOf(game)).toMatchObject({ phase: 'title', locationId: 'menus', flags: {} });
        expect(stateOf(game).counters).toBeUndefined();
        /* the list of saves, before any was begun */
        game.ram[0x1503] = MENU;
        expect(stateOf(game)).toMatchObject({ phase: 'title', locationId: 'menus' });
    });
});

/** Two people in the party now, one in another, and a guest in the record of one who joins later. */
function withParty(): FakeGame {
    const game = new FakeGame();
    const person = (i: number, who: number, standing: number, level: number): void => {
        const at = 0x1600 + i * 37;
        game.ram[at] = who;
        game.ram[at + 8] = level;
        game.word(at + 9, 100 + i);
        game.word(at + 13, 20 + i);
        game.ram[0x1850 + i] = standing;
    };
    person(0, 0, 0xc0 | 0x08 | 1, 7);
    person(1, 1, 0xc0 | 0x00 | 1, 8);
    person(2, 2, 0x40 | 0x10 | 2, 9);
    person(13, 28, 0xc0 | 0x18 | 1, 10);
    /* 800, a quarter more by what is worn; 9000 and half again is past the most there is */
    game.word(0x1600 + 11, 800 | (1 << 14));
    game.word(0x1600 + 37 + 11, 9000 | (2 << 14));
    game.word(0x1600 + 15, 80 | (3 << 14));
    game.word(0x1600 + 37 + 15, 50);
    game.ram[0x1a6d] = 1;
    return game;
}

/** A fight, with the guest and the first two each in a place of its own. */
function withFight(): FakeGame {
    const game = withParty();
    stateOf(game);
    game.ram[0x1503] = BATTLE;
    const stands = (place: number, who: number, record: number, now: readonly number[]): void => {
        game.ram.set([who, record], 0x3ed8 + place * 2);
        for (const [i, list] of [0x3bf4, 0x3c1c, 0x3c08, 0x3c30].entries())
            game.word(list + place * 2, now[i] ?? 0);
    };
    stands(0, 1, 1, [33, 9999, 0, 0]);
    stands(1, 0, 0, [44, 1000, 5, 90]);
    stands(2, 28, 13, [55, 300, 0, 0]);
    stands(3, 0xff, 0xff, [0, 0, 0, 0]);
    return game;
}

describe('a fight', () => {
    it('FFVI-56: HP and MP are what the fight has, and never the old ones as it ends', () => {
        const game = withFight();
        const { counters, position } = stateOf(game);
        expect(position).not.toBeNull();
        expect(counters).toMatchObject({
            person1_hp: 33,
            person1_maxHp: 9999,
            /* whoever knows no spell has none in the fight: theirs are as they were */
            person1_mp: 21,
            person0_hp: 44,
            person0_mp: 5,
            person0_maxMp: 90,
            person28_hp: 55,
            person28_maxHp: 300,
            person0_level: 7,
        });
        /* its lists are cleared, then made again: nothing is lost of who it is about */
        const lists = game.ram.slice(0x3bf4, 0x3ee0);
        game.ram.fill(0, 0x3bf4, 0x3ee0);
        expect(stateOf(game).counters).not.toHaveProperty('person0_hp');
        game.ram.set(lists, 0x3bf4);
        expect(stateOf(game).counters).toMatchObject({ person0_hp: 44, person1_mp: 21 });
        /* the room is put together again: the HP from before the fight doesn't come back */
        game.ram[0x1503] = FIELD;
        expect(game.look()?.counters).toMatchObject({ person1_hp: 33 });
        /* the game writes them to the save as the fight ends */
        game.word(0x1600 + 37 + 9, 33);
        expect(stateOf(game).counters).toMatchObject({ person1_hp: 33 });
    });

    it.each<[string, (game: FakeGame) => void]>([
        ['its lists are not made yet', game => game.ram.fill(0, 0x3bf4, 0x3ee0)],
        ['they hold something else', game => game.ram.fill(0x55, 0x3bf4, 0x3ee0)],
        ['more HP than there can be', game => game.word(0x3bf4 + 2, 1001)],
        ['another stands in the place', game => game.ram.set([0, 5], 0x3ed8 + 2)],
    ])('FFVI-56: gives no HP rather than an old one when %s', (_, change) => {
        const game = withFight();
        change(game);
        const { counters = {} } = stateOf(game);
        expect(Object.keys(counters).filter(k => /^person0_(hp|maxHp|mp|maxMp)$/.test(k))).toEqual(
            [],
        );
        expect(counters).toMatchObject({ person0_level: 7 });
    });

    it('FFVI-20, FFVI-56: a fight that can’t be read gives no sample', () => {
        const game = withFight();
        const first = game.reads.length;
        stateOf(game);
        /* two looks: the clock, where he is, the save, the fight, its enemies, the clock */
        expect(game.reads.slice(first, first + 8)).toEqual([
            0x21d, 0, 0x1503, 0x3bf4, 0x2001, 0x3a75, 0x2001, 0x21d,
        ]);
        game.failing = game.reads.length + 3;
        expect(game.look()).toBeNull();
    });

    it('says nothing when Mabel came in the middle of one', () => {
        const game = new FakeGame();
        game.ram[0x1503] = BATTLE;
        expect(game.state()).toBeNull();
    });
});

/** Puts an enemy in one of the fight's six places. */
function foe(game: FakeGame, place: number, number: number, left: number, full: number): void {
    game.word(0x2001 + place * 2, number);
    game.word(0x3bfc + place * 2, left);
    game.word(0x3c24 + place * 2, full);
}
const IRON_FIST = 108;
const MIND_CANDY = 140;
/** As the first fight of our own run began: two and two, and nobody in the last places. */
function withFoes(): FakeGame {
    const game = withFight();
    foe(game, 0, IRON_FIST, 333, 333);
    foe(game, 1, IRON_FIST, 93, 333);
    foe(game, 2, MIND_CANDY, 290, 290);
    foe(game, 3, MIND_CANDY, 290, 290);
    foe(game, 4, 0xffff, 0, 0);
    foe(game, 5, 0xffff, 0, 0);
    game.ram[0x3a75] = 0b001111;
    return game;
}
const seen = (game: FakeGame) =>
    (stateOf(game).enemies ?? []).map(({ id, label, health }) => [id, label, health?.left]);

describe('whom he fights', () => {
    it('FFVI-69: are marked before him, each by name with the HP it has', () => {
        const game = withFoes();
        const { enemies = [], position } = stateOf(game);
        expect(enemies.map(e => [e.id, e.label, e.notes, e.health])).toEqual([
            ['foe-0', 'Iron Fist', 'iron_fist-108', { left: 333, full: 333 }],
            ['foe-1', 'Iron Fist', 'iron_fist-108', { left: 93, full: 333 }],
            ['foe-2', 'Mind Candy', 'mind_candy-140', { left: 290, full: 290 }],
            ['foe-3', 'Mind Candy', 'mind_candy-140', { left: 290, full: 290 }],
        ]);
        const at = enemies.map(({ x = 0 }) => x - need(position, 'no place').x);
        expect(at).toEqual([-60, -20, 20, 60]);
        expect(enemies.every(e => e.z === need(position, 'no place').z + 48)).toBe(true);
        expect(enemies.some(e => e.boss)).toBe(false);
    });

    it.each<[string, { x: number; z: number }, { xs: number[]; z: number }]>([
        ['in the open', { x: 2000, z: -2000 }, { xs: [1820, 2180], z: -1700 }],
        ['by its west edge', { x: 10, z: -2000 }, { xs: [180, 540], z: -1700 }],
        ['by its east edge', { x: 4090, z: -2000 }, { xs: [3556, 3916], z: -1700 }],
        ['by its north edge', { x: 2000, z: -200 }, { xs: [1820, 2180], z: -500 }],
    ])('FFVI-69: on a world’s map they stand far enough apart to be told apart, %s', (_, at, row) => {
        const one = { foe: IRON_FIST, left: 1, full: 333 };
        const fighters = [{ ...one, place: 0 }, { ...one, place: 1 }];
        const { enemies = [] } = foesNear(fighters, {
            position: { ...at, y: 0, headingDeg: 0 },
            locationId: 'world-2',
        });
        expect(enemies.map(e => e.x)).toEqual(row.xs);
        expect(enemies.map(e => e.z)).toEqual([row.z, row.z]);
    });

    it('FFVI-69: leave out the fallen, and who is not there yet', () => {
        const game = withFoes();
        /* its HP is gone before the game takes it off its list */
        foe(game, 1, IRON_FIST, 0, 333);
        game.ram[0x3a75] = 0b001011;
        expect(seen(game)).toEqual([
            ['foe-0', 'Iron Fist', 333],
            ['foe-3', 'Mind Candy', 290],
        ]);
    });

    it('FFVI-70: when the fight changes all of them, only the new ones are there, as new', () => {
        const game = withFoes();
        expect(seen(game)).toHaveLength(4);
        /* 267 is a boss of the story */
        foe(game, 0, 267, 3276, 3276);
        for (const place of [1, 2, 3]) foe(game, place, 0xffff, 0, 0);
        game.ram[0x3a75] = 1;
        const { enemies, flagSets = {} } = stateOf(game);
        expect(enemies).toHaveLength(1);
        expect(enemies?.[0]).toMatchObject({
            id: 'foe-0',
            label: 'Number 128',
            boss: true,
            health: { left: 3276, full: 3276 },
        });
        const fought = (flagSets.foes ?? []).flatMap((byte, i) =>
            [0, 1, 2, 3, 4, 5, 6, 7].filter(b => (byte >> b) & 1).map(b => i * 8 + b),
        );
        expect(fought).toEqual([267]);
        /* and one that leaves its place empty is gone */
        foe(game, 0, 0xffff, 0, 0);
        expect(stateOf(game)).not.toHaveProperty('enemies');
    });

    it('FFVI-70: says nothing when they change between who they are and the HP they have', () => {
        const game = withFoes();
        stateOf(game);
        const first = game.reads.length;
        game.look();
        const list = game.reads.slice(first).lastIndexOf(0x2001);
        expect(game.reads[first + list - 1]).toBe(0x3a75);
        game.before.set(game.reads.length + list, () => foe(game, 0, 267, 3276, 3276));
        expect(game.look()).toBeNull();
        expect(seen(game)[0]).toEqual(['foe-0', 'Number 128', 3276]);
    });

    it('FFVI-69: are gone with the fight, and from no list kept after it', () => {
        const game = withFoes();
        expect(seen(game)).toHaveLength(4);
        game.ram[0x1503] = FIELD;
        /* the map is put together again: the last of the fight still stands, without them */
        const between = game.look();
        expect(between).not.toBeNull();
        expect(between).not.toHaveProperty('enemies');
        expect(stateOf(game)).not.toHaveProperty('enemies');
        expect(stateOf(game).flagSets?.foes?.some(byte => byte !== 0)).toBe(false);
    });

    it('FFVI-20, FFVI-69: any of their lists that can’t be read gives no sample', () => {
        const game = withFoes();
        stateOf(game);
        const first = game.reads.length;
        game.look();
        const reads = game.reads.slice(first);
        const theirs = reads.flatMap((at, i) => (at === 0x2001 || at === 0x3a75 ? [i] : []));
        expect(theirs).toHaveLength(3);
        for (const i of theirs) {
            game.failing = game.reads.length + i;
            expect(game.look(), `read ${i}`).toBeNull();
            game.failing = -1;
            expect(seen(game)).toHaveLength(4);
        }
    });
});

describe('what he has', () => {
    it('FFVI-30: the party as it stands, each with their own level, HP and MP', () => {
        const { counters = {} } = stateOf(withParty());
        expect(counters).toMatchObject({
            who: 1,
            member2Who: 0,
            person1_level: 8,
            person1_hp: 101,
            person1_maxHp: 9999,
            person1_mp: 21,
            person1_maxMp: 50,
            person0_maxHp: 1000,
            person0_maxMp: 90,
        });
        /* nothing of the other party's */
        expect(Object.keys(counters).filter(k => /^(member4|person2_)/.test(k))).toEqual([]);
    });

    it('FFVI-55: a guest is shown as who they are, not as whose record they stand in', () => {
        const { counters = {}, inventory } = stateOf(withParty());
        expect(counters).toMatchObject({ member3Who: 28, person28_level: 10, person28_hp: 113 });
        expect(Object.keys(counters).filter(k => k.startsWith('person13_'))).toEqual([]);
        expect(inventory).toEqual(['person_1', 'person_0', 'person_28']);
        const { items, counters: labels = [], inventoryLayouts } = pack.catalogue;
        const label = (id: string): unknown => items.find(i => i.id === id)?.label;
        expect(['person_28', 'person_13'].map(label)).toEqual(['Mog', 'Umaro']);
        expect(labels.find(c => c.id === 'member3Who')?.display?.['28']).toBe('Mog');
        expect(inventoryLayouts.find(l => l.id === 'worn-by-28')?.title).toBe('Mog');
    });

    it('FFVI-60: whoever the menu lets choose has a name for all they can put on', () => {
        const kinds = (...ids: readonly string[]): number[] =>
            KINDS.filter(({ id }) => ids.includes(id)).flatMap(({ things }) => things);
        const inHand = kinds('weapons', 'shields');
        for (const who of PEOPLE.keys()) {
            const names = (place: Parameters<typeof wearable>[1]): number[] =>
                Object.keys(wearable(who, place)).map(Number);
            expect(names('relic')).toEqual(kinds('relics'));
            expect(names('relic2')).toEqual(kinds('relics'));
            if (PEOPLE[who] === 'Umaro') continue;
            expect(names('hand')).toEqual(inHand);
            expect(names('otherHand')).toEqual(inHand);
            expect(names('head')).toEqual(kinds('helmets'));
            expect(names('body')).toEqual(kinds('armor'));
            expect(names('esper')).toEqual([...ESPER_NAMES.keys()]);
        }
    });

    it('FFVI-60: what the core waits for as it loads the plugin stays small', () => {
        /* it loads in a tenth of the time the core gives it: 250 ms of 3 s, 2027-01-01 */
        const MOST_LETTERS = 490 * 1024;
        expect(JSON.stringify(pack.catalogue).length).toBeLessThan(MOST_LETTERS);
    });

    it('FFVI-55: somebody the pack has no name for is left out', () => {
        const game = withParty();
        game.ram[0x1600 + 13 * 37] = 41;
        const { counters = {}, inventory } = stateOf(game);
        expect(Object.keys(counters).filter(k => /^(member3|person(13|41)_)/.test(k))).toEqual([]);
        expect(inventory).toEqual(['person_1', 'person_0']);
    });

    it('FFVI-77: how far whoever leads is from the next level', () => {
        const game = withParty();
        /* the second record leads: level 8 begins at 1,552, and the next takes 632 more */
        game.word(0x1600 + 37 + 17, 2000);
        expect(stateOf(game).counters).toMatchObject({
            leaderLevel: 8,
            toNextLevel: 184,
            levelStep: 632,
        });
        game.ram[0x1600 + 37 + 8] = 99;
        const { counters } = stateOf(game);
        expect(counters).toMatchObject({ leaderLevel: 99, toNextLevel: 0 });
        expect(counters).not.toHaveProperty('levelStep');
    });

    it('FFVI-31: the GP, the time, the bag and the espers', () => {
        const game = new FakeGame();
        game.ram.set([0x40, 0xe2, 0x01], 0x1860);
        game.ram.set([232, 0xff, 0, 1], 0x1869);
        game.ram.set([5, 9, 2, 0], 0x1969);
        game.ram.set([1, 0, 0, 4], 0x1a69);
        const { counters, inventory } = stateOf(game);
        expect(counters).toMatchObject({
            gil: 123456,
            playtimeMs: 9_005_000,
            item_232: 5,
            item_0: 2,
        });
        expect(inventory).toEqual(['item_232', 'item_0', 'esper_0', 'esper_26']);
    });

    it('FFVI-34, FFVI-57: what each wears; held is what anybody has on who ever joined', () => {
        const game = withParty();
        const wears = (record: number, gear: readonly number[]): void =>
            game.ram.set(gear, 0x1600 + record * 37 + 0x1e);
        wears(0, [3, 0, 0xff, 105, 0xff, 0xff, 176]);
        wears(1, [0xff, 1, 0xff, 0xff, 0xff, 0xff, 0xff]);
        wears(2, [0xff, 7, 7, 7, 7, 7, 7]);
        wears(13, [0xff, 9, 0xff, 0xff, 0xff, 0xff, 0xff]);
        /* the first two have joined, and one who isn't with him now; not the one at rest */
        game.ram[0x1e80 + 0x5c] = 0b0010_0011;
        /* nor the guest, though the one whose record it is has */
        game.ram[0x1e80 + 0x5d] = 0b0010_0000;
        game.ram[0x1600 + 5 * 37] = 5;
        wears(5, [0xff, 11, 0xff, 0xff, 0xff, 0xff, 0xff]);
        const { counters = {}, flagSets } = stateOf(game);
        expect(counters).toMatchObject({
            thingsHeld: 5,
            person0_esper: 3,
            person0_hand: 0,
            person0_head: 105,
            person0_relic2: 176,
        });
        /* an empty hand says nothing, not a thing with a number of its own */
        expect(counters).not.toHaveProperty('person0_otherHand');
        const worn = need(flagSets?.worn, 'nothing worn');
        const isOn = (item: number): boolean => (((worn[item >> 3] ?? 0) >> (item & 7)) & 1) === 1;
        expect([0, 1, 11, 105, 176].filter(isOn)).toEqual([0, 1, 11, 105, 176]);
        expect(Object.keys(counters).filter(k => k.startsWith('person5_'))).toEqual([]);
        /* the esper's number is no thing's, the third person never joined, the last is a guest */
        expect([3, 7, 9].filter(isOn)).toEqual([]);
    });

    it('FFVI-34: how many espers, spells and kinds of things, those worn counted in', () => {
        const none = stateOf(new FakeGame()).counters;
        expect(none).toMatchObject({ spellsKnown: 0 });
        expect(none).not.toHaveProperty('espersHeld');
        const game = new FakeGame();
        game.ram.set([1, 0, 0, 4], 0x1a69);
        /* the second learner has the third spell, and half of the fourth */
        game.ram.set([0xff, 50], 0x1600 + 0x46e + 54 + 2);
        const state = stateOf(game);
        expect(state.counters).toMatchObject({ espersHeld: 2, spellsKnown: 1 });
        expect(state.flagSets?.spells).toEqual([4, 0, 0, 0, 0, 0, 0]);
    });

    it('FFVI-32: the battles fought are the save’s own marks', () => {
        const game = new FakeGame();
        game.ram[0x1600 + 0x7dd + 5] = 0x21;
        const met = stateOf(game).flagSets?.met;
        expect([met?.length, met?.[5]]).toEqual([64, 0x21]);
    });

    it('FFVI-32: the marks of chests and of the story, as the save has them', () => {
        const game = new FakeGame();
        game.ram[0x1e40 + 1] = 2;
        game.ram[0x1e80 + 0x21] = 8;
        const { flagSets = {} } = stateOf(game);
        expect(Object.keys(flagSets)).toEqual(FLAG_SETS);
        expect([flagSets.chests?.length, flagSets.events?.length]).toEqual([64, 224]);
        expect([flagSets.chests?.[1], flagSets.events?.[0x21]]).toEqual([2, 8]);
    });

    it('a save is whole when its sum is right', () => {
        const bytes = new Uint8Array(0xa00).fill(3);
        const sum = (3 * 0x9fe) & 0xffff;
        bytes.set([sum & 0xff, sum >> 8], 0x9fe);
        expect(isWholeSave(new Bytes(bytes))).toBe(true);
        bytes[7] = 4;
        expect(isWholeSave(new Bytes(bytes))).toBe(false);
    });
});

describe('its pages', () => {
    it('fit together, and name every number the reader gives', () => {
        expect(checkCatalogue(pack.catalogue)).toEqual([]);
        expect(themeProblems(pack.theme ?? {})).toEqual([]);
        const known = new Set(pack.catalogue.counters?.map(c => c.id));
        const given = Object.keys(stateOf(withParty()).counters ?? {});
        expect(given.length).toBeGreaterThan(10);
        expect(given.filter(id => !known.has(id))).toEqual([]);
    });

    it('FFVI-33: an esper isn’t named before it is held', () => {
        const isGated = (id: string) =>
            pack.catalogue.items.filter(i => i.id.startsWith(id)).every(i => i.revealWhen);
        expect([isGated('item_'), isGated('esper_')]).toEqual([true, false]);
    });

    it('says who leads and their health, and nothing on the title', () => {
        const state = stateOf(withParty());
        expect(pack.ui?.statusStrip?.(state)).toMatchObject({
            detail: 'Locke 101/9999 HP',
            tone: 'warning',
        });
        expect(pack.describeState?.(state)).toContain('led by Locke, 101/9999 HP');
        expect(pack.ui?.statusStrip?.({ ...state, locationId: 'menus' })).toBeNull();
        expect(pack.describeState?.({ ...state, locationId: 'menus' })).toEqual([]);
    });
});
