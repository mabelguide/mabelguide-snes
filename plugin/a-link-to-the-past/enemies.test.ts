import { describe, expect, it } from 'vitest';
import { actorLabelToSlug, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { BEING, RAM, SAVE } from './addresses.js';
import { BOSSES } from './bosses.js';
import { ENEMIES } from './enemy-list.js';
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
    readonly sentBy?: number;
}

function gameWith(beings: readonly Being[], options: FakeGameOptions = {}): FakeGame {
    const game = new FakeGame({ x: 600, y: 700, ...options });
    game.word(RAM.screenX, 500);
    game.word(RAM.screenY, 600);
    beings.forEach(({ kind, x, y, health = 6, state = ALIVE, sentBy = 0 }, slot) => {
        const put = (offset: number, value: number) => {
            game.ram[offset + slot] = value;
        };
        put(BEING.kind, kind);
        put(BEING.state, state);
        put(BEING.sentBy, sentBy);
        put(BEING.health, health);
        put(BEING.xLow, x & 0xff);
        put(BEING.xHigh, x >> 8);
        put(BEING.yLow, y & 0xff);
        put(BEING.yHigh, y >> 8);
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
        const eyes = { kind: BLUE_SOLDIER, x: 592, y: 760, sentBy: 14 };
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

    it('ALTTP-85: is told by the room where one kind is two enemies', () => {
        const statue = { kind: EYEGORE, x: column + 40, y: row + 40, health: 16 };
        expect(near([statue], inRoom(0xf))[0]?.notes).toBe('eyegore');
        const other = 0x2b;
        const there = { ...statue, x: (other % 16) * 512 + 40, y: (other >> 4) * 512 + 40 };
        expect(near([there], inRoom(0xf, other))[0]?.notes).toBe('goriya');
    });

    it('ALTTP-85: is nobody in a house, on the title, or as he goes from one place to another', () => {
        const one = [{ kind: BLUE_SOLDIER, x: 592, y: 760 }];
        expect(near(one, { module: 0x07, indoors: true, room: 0x104 })).toEqual([]);
        for (const module of [0x00, 0x01, 0x08, 0x0b, 0x11]) expect(near(one, { module })).toEqual([]);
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
