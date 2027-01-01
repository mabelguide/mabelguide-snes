import { describe, expect, it } from 'vitest';
import { actorLabelToSlug, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { BEING, RAM, SAVE } from './addresses.js';
import { BOSSES } from './bosses.js';
import { ENEMIES } from './enemy-list.js';
import { MET_SET } from './flags.js';
import { ENEMIES_REFERENCE, seenOne } from './enemy-reference.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

/* Who is near him, from a game made up: what the real one has is held in cartridge.test.ts and recorded.test.ts. */

const ALIVE = 9;
const BLUE_SOLDIER = 0x41;
const HARDHAT = 0x26;
const EYEGORE = 0x83;

interface Being {
    readonly kind: number;
    readonly x: number;
    readonly y: number;
    readonly health?: number;
    readonly state?: number;
    /** the bytes each kind keeps its own things in, by BEING's names */
    readonly more?: Partial<Record<keyof typeof BEING, number>>;
}

function gameWith(beings: readonly Being[], options: FakeGameOptions = {}): FakeGame {
    const game = new FakeGame({ x: 600, y: 700, ...options });
    game.word(RAM.screenX, 500);
    game.word(RAM.screenY, 600);
    beings.forEach(({ kind, x, y, health = 6, state = ALIVE, more = {} }, slot) => {
        const put = (offset: number, value: number) => {
            game.ram[offset + slot] = value;
        };
        put(BEING.kind, kind);
        put(BEING.state, state);
        put(BEING.health, health);
        put(BEING.xLow, x & 0xff);
        put(BEING.xHigh, x >> 8);
        put(BEING.yLow, y & 0xff);
        put(BEING.yHigh, y >> 8);
        put(BEING.mind, 2);
        for (const name of Object.keys(BEING) as Array<keyof typeof BEING>)
            if (more[name] !== undefined) put(BEING[name], more[name]);
    });
    return game;
}
const seen = (game: FakeGame) => need(game.state(), 'nothing read');
const near = (beings: readonly Being[], options?: FakeGameOptions) =>
    seen(gameWith(beings, options)).enemies ?? [];
const isMet = (condition: Condition, state: GameState) => evaluate(condition, state) === 'met';
const indexOf = (key: string) => ENEMIES.findIndex(e => e.key === key);

/* a room of a dungeon he is in, with the quarters of it he has been in */
const ROOM = 0x1b;
const inRoom = (quarters: number, room = ROOM): FakeGameOptions => ({
    module: 0x07,
    indoors: true,
    room,
    palace: 0x0c,
    quarters,
});
const column = (ROOM % 16) * 512;
const row = Math.floor(ROOM / 16) * 512;

describe('who is near him', () => {
    it('ALTTP-85: is marked where it stands, by name, with the health it has left', () => {
        expect(near([{ kind: BLUE_SOLDIER, x: 592, y: 760, health: 4 }])).toEqual([
            {
                id: 'enemy0',
                label: 'Soldier, blue',
                notes: 'soldier-blue',
                x: 600,
                y: 0,
                z: -768,
                roomId: 0,
                health: { left: 4, full: 6 },
            },
        ]);
    });

    it('ALTTP-85: isn’t one that is gone, dying or not there yet', () => {
        const states = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10];
        for (const state of states)
            expect(near([{ kind: BLUE_SOLDIER, x: 592, y: 760, state }]), `${state}`).toEqual([]);
        /* one stunned is still there */
        expect(near([{ kind: BLUE_SOLDIER, x: 592, y: 760, state: 11 }])).toHaveLength(1);
    });

    it('ALTTP-86: isn’t what a soldier sends out to look for him, which has his own kind', () => {
        const eyes = { kind: BLUE_SOLDIER, x: 592, y: 760, more: { c: 14 } };
        expect(near([eyes])).toEqual([]);
        expect(near([eyes, { kind: BLUE_SOLDIER, x: 592, y: 700 }]).map(e => e.id)).toEqual(['enemy1']);
    });

    it('ALTTP-85: isn’t a person, a thing or a trap', () => {
        const others = [0x73, 0x75, 0xe4, 0xeb, 0x6c, 0x8a];
        expect(near(others.map(kind => ({ kind, x: 592, y: 760 })))).toEqual([]);
    });

    it('ALTTP-85: says no full health where the kind has two, and none where nothing wears it down', () => {
        const healthOf = (kind: number, health: number) => near([{ kind, x: 592, y: 760, health }])[0]?.health;
        expect(healthOf(HARDHAT, 32)).toEqual({ left: 32, full: 32 });
        expect(healthOf(HARDHAT, 6)).toEqual({ left: 6 });
        expect(healthOf(0x15, 255)).toBeUndefined();
        /* more than its kind can have: only what is there is said */
        expect(healthOf(BLUE_SOLDIER, 40)).toEqual({ left: 40 });
    });

    it('ALTTP-87: in a dungeon, is told only of the parts of the room he has been in', () => {
        const inRight = { kind: BLUE_SOLDIER, x: column + 300, y: row + 40 };
        /* top left, then top right */
        expect(near([inRight], inRoom(0x8))).toEqual([]);
        expect(near([inRight], inRoom(0x4))).toHaveLength(1);
    });

    it('ALTTP-85: is told by the game’s own byte where one kind is two enemies', () => {
        const statue = { kind: EYEGORE, x: column + 40, y: row + 40, health: 16 };
        expect(near([{ ...statue, more: { b: 1 } }], inRoom(0xf))[0]?.notes).toBe('goriya');
        /* by what the game says of it, and not by the room */
        expect(near([statue], inRoom(0xf))[0]?.notes).toBe('eyegore');
        const other = 0x2b;
        const there = { ...statue, x: (other % 16) * 512 + 40, y: (other >> 4) * 512 + 40 };
        expect(near([there], inRoom(0xf, other))[0]?.notes).toBe('eyegore');
    });

    it('ALTTP-85: is nobody in a house, on the title, or as he goes from one place to another', () => {
        const one = [{ kind: BLUE_SOLDIER, x: 592, y: 760 }];
        expect(near(one, { module: 0x07, indoors: true, room: 0x104 })).toEqual([]);
        for (const module of [0x00, 0x01, 0x08, 0x11]) expect(near(one, { module })).toEqual([]);
        /* a far corner is play, but no place of the Map */
        expect(near(one, { module: 0x0b, area: 0x80 })).toEqual([]);
    });

    it('ALTTP-89: one he has never met isn’t marked until it has been on his screen', () => {
        const crab = { kind: 0x58, x: 480, y: 760, health: 2 };
        const game = gameWith([crab]);
        const session = game.session();
        const marks = () => need(session.poll(), 'nothing read').enemies ?? [];
        expect(marks()).toEqual([]);
        game.word(RAM.screenX, 400);
        expect(marks()).toHaveLength(1);
        game.word(RAM.screenX, 500);
        expect(marks()).toHaveLength(1);
    });

    it('ALTTP-97: says of one on a room’s other level that it is, and only in a room', () => {
        const one = (level: number) => ({ kind: BLUE_SOLDIER, x: column + 40, y: row + 40, more: { level } });
        const label = (theirs: number, his: number) => {
            const game = gameWith([one(theirs)], inRoom(0xf));
            game.ram[RAM.level] = his;
            return seen(game).enemies?.[0]?.label;
        };
        expect([label(0, 0), label(1, 1)]).toEqual(['Soldier, blue', 'Soldier, blue']);
        expect(label(1, 0)).toBe('Soldier, blue (on the level below)');
        expect(label(0, 1)).toBe('Soldier, blue (on the level above)');
        const out = { kind: BLUE_SOLDIER, x: 592, y: 760, more: { level: 1 } };
        expect(near([out])[0]?.label).toBe('Soldier, blue');
    });

    it('ALTTP-98: is another where the two worlds have two of a kind', () => {
        const one = [{ kind: 0x45, x: 592, y: 760, health: 8 }];
        expect(near(one, { area: 0x1b })[0]?.notes).toBe('soldier-hunting');
        expect(near(one, { area: 0x5b })[0]?.notes).toBe('taros-red');
        const pairs = [[0x41, 'soldier-blue', 'taros'], [0x00, 'crow', 'dacto'], [0x08, 'octorok', 'slarok'],
            [0x55, 'zora', 'ku'], [0xc4, 'thief', 'pikku']] as const;
        for (const [kind, light, dark] of pairs) {
            const two = [{ kind, x: 592, y: 760, health: 2 }];
            expect([0x1b, 0x5b].map(area => near(two, { area })[0]?.notes)).toEqual([light, dark]);
        }
        /* under a roof it is the first, whichever world is over it */
        const inside = { kind: BLUE_SOLDIER, x: column + 40, y: row + 40 };
        expect(near([inside], { ...inRoom(0xf), area: 0x5b })[0]?.notes).toBe('soldier-blue');
    });
});

/* what each kind throws has its number too: the byte that says so, and what the game puts there */
const THROWN: ReadonlyArray<readonly [what: string, kind: number, more: Being['more']]> = [
    ['a soldier’s eyes', 0x41, { c: 14 }],
    ['a bomb', 0x4a, { c: 1 }],
    ['a bomb going off', 0x4a, { c: 2 }],
    ['a Medusa’s fire', 0x55, { e: 1 }],
    ['a beam', 0x61, { c: 1 }],
    ['what a beam leaves as it hits', 0x61, { c: 2 }],
    ['a Wizzrobe’s magic', 0x9b, { c: 1 }],
    ['a red Goriya’s fire', 0xa5, { b: 0x21 }],
    ['the same of the other number', 0xa6, { b: 0x21 }],
    ['a bone', 0xa7, { a: 1 }],
    ['a Zirro’s bomb', 0xa8, { a: 1 }],
    ['the same of the blue one', 0xa9, { a: 1 }],
    ['a Gibo’s core', 0xc3, { b: 1 }],
    ['a piece of a Hokku-Bokku', 0xc7, { c: 1 }],
    ['the bat after the tower’s fight', 0xc9, { clock: 1 }],
    ['the last fight’s trident', 0xc9, { clock: 2 }],
    ['the last fight’s bats of fire', 0xc9, { clock: 5 }],
    ['a ripple', 0xcf, { mind: 0x80 }],
];
/* the kinds that hide, and how far their own routine is while nothing of them is drawn */
const UNSEEN: ReadonlyArray<readonly [what: string, kind: number, more: Being['more']]> = [
    ['an archer in the grass', 0x47, { mind: 0 }],
    ['a spear thrower in the grass', 0x49, { mind: 0 }],
    ['a Geldman under the sand', 0x4c, { mind: 0 }],
    ['a Geldman as the sand stirs', 0x4c, { mind: 1 }],
    ['a Toppo in the grass', 0x4d, { mind: 0 }],
    ['a Zora under water', 0x55, { mind: 0 }],
    ['a Zora that hasn’t leapt out', 0x56, { b: 0 }],
    ['a red Bari that waits', 0x23, { c: 0xff }],
    ['a blue Bari that waits', 0x24, { c: 0xff }],
    ['a Devalant under the sand', 0x64, { mind: 0 }],
    ['a Leever under the sand', 0x71, { mind: 0 }],
    ['a Zol under the floor', 0x8f, { mind: 0 }],
    ['a Stalfos Knight that hasn’t dropped', 0x91, { mind: 0 }],
    ['a Kyameron that has burst', 0x9a, { mind: 0 }],
    ['a Wizzrobe that isn’t there', 0x9b, { mind: 0 }],
    ['a Babasu in its hole', 0x9d, { mind: 1 }],
    ['a Stalfos still to drop', 0xa7, { e: 1 }],
    ['a Swamola in the bog', 0xcf, { mind: 0 }],
];

/* a room with Eyegores: those of ROOM copy him */
const HALL = 0xa9;

/* those that pass for a thing until they move, and what says they have */
const DISGUISED: ReadonlyArray<readonly [what: string, kind: number, room: number | undefined, woken: Being['more']]> = [
    ['a Hoarder under its bush', 0x17, undefined, { graphics: 3 }],
    ['a Hoarder under its stone', 0x3e, undefined, { graphics: 3 }],
    ['an Armos among statues', 0x51, undefined, { mind: 1 }],
    ['a green Eyegore asleep', 0x83, HALL, { mind: 1 }],
    ['a red Eyegore asleep', 0x84, HALL, { mind: 1 }],
    ['a Freezor in the wall', 0xa1, ROOM, { mind: 1 }],
    ['a Stal on the ground', 0xd3, undefined, { mind: 1 }],
];

describe('one that passes for a thing', () => {
    it.each(DISGUISED)('ALTTP-89: %s has no mark and isn’t met until it moves, nor once its kind is met', (_, kind, room, woken) => {
        const place = room === undefined ? { x: 592, y: 760 } : { x: (room % 16) * 512 + 40, y: (room >> 4) * 512 + 40 };
        const options = room === undefined ? {} : inRoom(0xf, room);
        const asleep = { kind, ...place, health: 2, more: { mind: 0 } };
        const awake = { ...asleep, x: asleep.x + 20, more: { mind: 0, ...woken } };
        const state = seen(gameWith([asleep], options));
        expect(state.enemies).toEqual([]);
        expect(need(state.flagSets?.[MET_SET], 'nobody is told of').every(byte => byte === 0)).toBe(true);
        expect(near([asleep, awake], options).map(e => e.id)).toEqual(['enemy1']);
    });

    it('ALTTP-89: an Eyegore that shuts its eye keeps its mark, and a Goriya has one at once', () => {
        const at = { x: (HALL % 16) * 512 + 40, y: (HALL >> 4) * 512 + 40, health: 8 };
        expect(near([{ kind: 0x84, ...at, more: { mind: 0, moved: 9 } }], inRoom(0xf, HALL))).toHaveLength(1);
        const there = { x: column + 40, y: row + 40, health: 8 };
        expect(near([{ kind: 0x84, ...there, more: { mind: 0, b: 1 } }], inRoom(0xf))[0]?.notes).toBe('goriya-red');
    });
});

describe('what has an enemy’s number and isn’t it, or isn’t to be seen', () => {
    const at = { x: 592, y: 760, health: 1 };
    const metBy = (being: Being) =>
        need(seen(gameWith([being])).flagSets?.[MET_SET], 'nobody is told of').some(byte => byte !== 0);

    it.each(THROWN)('ALTTP-86: %s has no mark and isn’t met', (_, kind, more) => {
        expect(near([{ kind, ...at, more }])).toEqual([]);
        expect(metBy({ kind, ...at, more })).toBe(false);
    });

    it.each(UNSEEN)('ALTTP-96: %s has no mark and isn’t met', (_, kind, more) => {
        expect(near([{ kind, ...at, more }])).toEqual([]);
        expect(metBy({ kind, ...at, more })).toBe(false);
    });

    it('ALTTP-85, ALTTP-96: every one of those kinds is an enemy once it is there', () => {
        /* the walking Zora says by another byte that it has leapt out */
        const out = (kind: number) => (kind === 0x56 ? { b: 1 } : {});
        for (const [what, kind] of [...THROWN, ...UNSEEN]) {
            expect(near([{ kind, ...at, more: out(kind) }]), what).toHaveLength(1);
            expect(metBy({ kind, ...at, more: out(kind) }), what).toBe(true);
        }
    });

    it('ALTTP-85: no health is said of a Gibo’s jelly, whose core has it', () => {
        expect(near([{ kind: 0xc3, ...at }])[0]).not.toHaveProperty('health');
    });
});

describe('a boss', () => {
    const [boss] = BOSSES.filter(b => b.name === 'Moldorm');
    const { room, kind } = need(boss, 'no Moldorm');
    const at = { kind, x: (room % 16) * 512 + 100, y: (room >> 4) * 512 + 100 };

    it('ALTTP-88: is one with its mark on the Map, whose card is found by its name', () => {
        const [actor, ...others] = near([{ ...at, health: 9 }], inRoom(0xf, room));
        expect(others).toEqual([]);
        expect(actor).toMatchObject({
            id: `boss-${room}`,
            label: 'Moldorm',
            boss: true,
            health: { left: 9, full: 12 },
        });
        expect(actorLabelToSlug(actor?.label ?? '')).toBe('moldorm');
    });

    it('ALTTP-88: of several has one mark, and no one’s health for the fight’s', () => {
        const knights = need(BOSSES.find(b => b.name === 'Armos Knights'), 'no knights');
        const corner = { x: (knights.room % 16) * 512, y: (knights.room >> 4) * 512 };
        const six = Array.from({ length: 6 }, (_, i) => ({
            kind: knights.kind,
            x: corner.x + 40 + i * 20,
            y: corner.y + 40,
            health: 48,
        }));
        const actors = near(six, inRoom(0xf, knights.room));
        expect(actors).toHaveLength(1);
        expect(actors[0]?.health).toBeUndefined();
        /* nor where each has what the fight's own has: a picture of it, or its second body */
        const twice = near([{ ...at, health: 9 }, { ...at, health: 9 }], inRoom(0xf, room));
        expect(twice).toHaveLength(1);
        expect(twice[0]?.health).toBeUndefined();
    });

    it('ALTTP-88: keeps his mark in the last fight while a hit gives him another number', () => {
        const { room } = need(BOSSES.find(b => b.name === 'Ganon'), 'no last fight');
        const marks = (kind: number) => near([{ kind, x: 100, y: 100 }], inRoom(0xf, room)).map(e => e.label);
        expect([marks(0xd6), marks(0xd7)]).toEqual([['Ganon'], ['Ganon']]);
    });

    it('ALTTP-88: is himself, and not his image, his head or his fire', () => {
        const false_ = [
            ['Agahnim', { clock: 1 }],
            ['Blind', { a: 2 }],
            ['Blind', { a: 0x80 }],
            ['Ganon', { mind: 0xff }],
        ] as const;
        for (const [name, more] of false_) {
            const own = need(BOSSES.find(b => b.name.includes(name)), name);
            const corner = { x: (own.room % 16) * 512, y: (own.room >> 4) * 512 };
            const sent = { kind: own.kind, x: corner.x + 40, y: corner.y + 40, more };
            const himself = { kind: own.kind, x: corner.x + 90, y: corner.y + 90 };
            const actors = near([sent, himself], inRoom(0xf, own.room));
            expect(actors, name).toHaveLength(1);
            expect(actors[0]?.x, name).toBe(himself.x + 8);
            expect(near([sent], inRoom(0xf, own.room)), name).toEqual([]);
        }
    });
});

describe('whom he has met', () => {
    const crab = { kind: 0x58, x: 592, y: 760, health: 2 };
    const name = seenOne(indexOf('crab'));

    it('ALTTP-89: is whoever was on the screen, until the title comes up', () => {
        const game = gameWith([crab]);
        const session = game.session();
        const poll = () => need(session.poll(), 'nothing read');
        expect(isMet(name, poll())).toBe(true);
        expect(isMet(seenOne(indexOf('crow')), poll())).toBe(false);
        game.ram[BEING.state] = 0;
        expect(isMet(name, poll())).toBe(true);
        game.ram[RAM.module] = 0x01;
        poll();
        game.ram[RAM.module] = 0x09;
        expect(isMet(name, poll())).toBe(false);
    });

    it('ALTTP-89: is whoever was there in a far corner too', () => {
        expect(isMet(name, seen(gameWith([crab], { module: 0x0b, area: 0x80 })))).toBe(true);
    });

    it('ALTTP-89: isn’t one just off the screen', () => {
        expect(isMet(name, seen(gameWith([{ ...crab, x: 480 }])))).toBe(false);
        expect(isMet(name, seen(gameWith([{ ...crab, y: 830 }])))).toBe(false);
    });
});

describe('the list in Ref', () => {
    it('ALTTP-90: names a place for its filter once he has been there', () => {
        const places = need(ENEMIES_REFERENCE.filters?.find(f => f.id === 'area'), 'no filter').choices;
        const named = (options: FakeGameOptions) =>
            places
                .filter(c => !c.revealWhen || isMet(c.revealWhen, seen(new FakeGame(options))))
                .map(c => c.label);
        expect(named({})).toEqual(['Light World', 'Houses and caves']);
        expect(named({ rooms: { [0xc9]: 0x01 }, save: { [SAVE.dark]: 0x40 } })).toEqual([
            'Light World',
            'Dark World',
            'Houses and caves',
            'Eastern Palace',
        ]);
    });

    it('ALTTP-90: has each enemy once, with a tip that names nothing he may not have', () => {
        expect(new Set(ENEMIES.map(e => e.key)).size).toBe(ENEMIES.length);
        expect(new Set(ENEMIES.map(e => e.name)).size).toBe(ENEMIES.length);
        const finds = /hookshot|fire rod|ice rod|hammer|boomerang|cane|cape|mirror|medallion|byrna|somaria|silver/i;
        expect(ENEMIES.filter(e => finds.test(e.tip)).map(e => e.key)).toEqual([]);
    });
});
