import { EnemyActorSchema, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES } from './addresses.js';
import { ENEMIES, ENEMY_OF_KIND } from './enemy-list.js';
import { FakeGame, type FakeEnemy, type FakeGameOptions } from './running.fixtures.js';

const [GEEMER, GREY_GEEMER, RIPPER, SHAKTOOL, KRAID, BRAIN, LIFT] = [
    0xdcff, 0xdd3f, 0xd47f, 0xf07f, 0xe2bf, 0xec3f, 0xd73f,
];
const [PLAY, DOOR, PAUSED, LOADING] = [0x08, 0x0b, 0x0f, 0x1f];
const BAR = 'health';

const enemiesOf = (state: GameState | null) => need(state?.enemies, 'nobody is said to be there');
const seen = (enemies: readonly FakeEnemy[], options: FakeGameOptions = {}) =>
    enemiesOf(new FakeGame({ size: [2, 2], ...options, enemies }).state());

describe('who is in the room with her', () => {
    it('SMETROID-43: each where it is, on the area’s map, in the room’s own cell', () => {
        const [first, ...rest] = seen([{ kind: GEEMER, x: 300, y: 70, health: 15, slot: 31 }], {
            room: 0x9d19,
            at: [12, 3],
        });
        expect(rest).toEqual([]);
        expect(first).toEqual({
            id: 'enemy31',
            label: 'Geemer',
            notes: 'geemer',
            x: 12 * 256 + 300,
            y: 0,
            z: -(3 * 256 + 70),
            roomId: 0x9d19,
            cell: 'r9d19',
            health: { left: 15 },
        });
        expect(EnemyActorSchema.parse(first)).toEqual(first);
    });

    it('SMETROID-43: two that share a name each have their own page', () => {
        const both = seen([{ kind: GEEMER }, { kind: GREY_GEEMER }]);
        expect(both.map(e => [e.label, e.notes])).toEqual([
            ['Geemer', 'geemer'],
            ['Geemer', 'geemer-grey'],
        ]);
    });

    it.each<[string, FakeEnemy]>([
        ['a lift, and all that is no enemy', { kind: LIFT }],
        ['one that is gone', { kind: GEEMER, is: 0x2200 }],
        ['one not there yet', { kind: GEEMER, is: 0x2100 }],
        ['a second part of one', { kind: GEEMER, is: 0x2400 }],
        ['one that waits outside, to the right', { kind: GEEMER, x: 512 }],
        ['one that waits outside, below', { kind: GEEMER, y: 512 }],
        ['one that waits outside, above', { kind: GEEMER, y: 0xfff0 }],
        ['the other six parts of the one that digs', { kind: SHAKTOOL, part: 2 }],
    ])('SMETROID-43: not on the Map: %s', (_, enemy) => {
        expect(seen([enemy])).toEqual([]);
        expect(seen([enemy, { kind: RIPPER }]).map(e => e.label)).toEqual(['Ripper']);
    });

    it('SMETROID-43: the one that digs is there once, by its first part', () => {
        expect(seen([0, 2, 4].map(part => ({ kind: SHAKTOOL, part })))).toHaveLength(1);
    });

    it('SMETROID-44: a boss is the same mark as its pin, and is said even while it hides', () => {
        for (const is of [0x2000, 0x2500])
            expect(seen([{ kind: KRAID, is, health: 900 }], { room: 0xa59f })).toEqual([
                expect.objectContaining({ id: 'boss1-ra59f', label: 'Kraid', boss: true, health: { left: 900 } }),
            ]);
        /* it comes in from outside: a boss without a place is no mark, and nothing is made up */
        const [outside] = seen([{ kind: KRAID, y: 700 }]);
        expect(outside).toMatchObject({ boss: true });
        expect(outside).not.toHaveProperty('x');
        expect(outside).not.toHaveProperty('cell');
        expect(EnemyActorSchema.parse(outside)).toEqual(outside);
    });

    it('SMETROID-43: out of play nobody is said to be there', () => {
        for (const doing of [0x01, 0x06, 0x27])
            expect(new FakeGame({ doing, enemies: [{ kind: GEEMER }] }).state()).not.toHaveProperty('enemies');
    });

    it('SMETROID-43: no kind is on the list twice, nor a boss’s', () => {
        const kinds = [...ENEMIES.flatMap(e => e.kinds), ...BOSSES.map(b => b.being)];
        expect(new Set(kinds).size).toBe(kinds.length);
        expect(ENEMY_OF_KIND.size).toBeGreaterThan(60);
        expect(new Set(ENEMIES.map(e => e.key)).size).toBe(ENEMIES.length);
        expect(new Set(ENEMIES.map(e => e.name)).size).toBe(ENEMIES.length);
    });
});

describe('how much of its health one has left', () => {
    const healthOf = (game: FakeGame) => enemiesOf(game.state()).map(e => e.health);
    const goInto = (game: FakeGame, room: number, enemies: readonly FakeEnemy[]) => {
        game.word(0x998, DOOR);
        game.state();
        game.word(0x79b, room);
        enemies.forEach((enemy, i) => game.enemy(enemy, i));
        game.word(0x998, PLAY);
    };

    it('SMETROID-45: a bar has its full length from a room she was seen to come into', () => {
        const game = new FakeGame({ enemies: [{ kind: GEEMER, health: 15 }] });
        /* Mabel was started in the middle of it: what one has may be what is left */
        expect(healthOf(game)).toEqual([{ left: 15 }]);
        goInto(game, 0x92fd, [{ kind: GEEMER, health: 30 }, { kind: RIPPER, health: 200 }]);
        expect(healthOf(game)).toEqual([{ left: 30, full: 30 }, { left: 200, full: 200 }]);
        game.enemy({ kind: GEEMER, health: 10 });
        expect(healthOf(game)).toEqual([{ left: 10, full: 30 }, { left: 200, full: 200 }]);
        game.enemy({ kind: GEEMER, health: 0 });
        expect(healthOf(game)[0]).toEqual({ left: 0, full: 30 });
        /* the next room's are no different */
        goInto(game, 0x96ba, [{ kind: GEEMER, health: 5 }, { kind: 0 }]);
        expect(healthOf(game)).toEqual([{ left: 5, full: 30 }]);
    });

    it('SMETROID-45: one already shot at the first look, or shot later, teaches no full health', () => {
        const game = new FakeGame();
        goInto(game, 0x92fd, [{ kind: GEEMER, health: 10, flash: 6 }]);
        expect(healthOf(game)).toEqual([{ left: 10 }]);
        /* it has stopped flashing, and is no less hurt */
        game.enemy({ kind: GEEMER, health: 10 });
        expect(healthOf(game)).toEqual([{ left: 10 }]);
        /* another of its kind, not hurt, tells for both */
        game.enemy({ kind: GEEMER, health: 15 }, 1);
        expect(healthOf(game)).toEqual([{ left: 10, full: 15 }, { left: 15, full: 15 }]);
        /* the same place in the next room is somebody else */
        goInto(game, 0x96ba, [{ kind: RIPPER, health: 200 }, { kind: 0 }]);
        expect(healthOf(game)).toEqual([{ left: 200, full: 200 }]);
    });

    it('SMETROID-45: what no weapon wears down has no health and no bar', () => {
        const kinds = ENEMIES.filter(e => e.outlasts).flatMap(e => e.kinds);
        expect(kinds).toHaveLength(5);
        const game = new FakeGame({ size: [2, 2] });
        goInto(game, 0x92fd, kinds.map(kind => ({ kind, health: 800 })));
        const there = enemiesOf(game.state());
        expect(there).toHaveLength(kinds.length);
        for (const enemy of there) expect(enemy).not.toHaveProperty(BAR);
    });

    it('SMETROID-45: a save loaded is a room come into; the pause screen is not', () => {
        const game = new FakeGame({ enemies: [{ kind: GEEMER, health: 7 }] });
        expect(healthOf(game)).toEqual([{ left: 7 }]);
        game.word(0x998, PAUSED);
        expect(healthOf(game)).toEqual([{ left: 7 }]);
        game.word(0x998, PLAY);
        expect(healthOf(game)).toEqual([{ left: 7 }]);
        game.word(0x998, LOADING);
        game.state();
        game.word(0x998, PLAY);
        expect(healthOf(game)).toEqual([{ left: 7, full: 7 }]);
    });

    it('SMETROID-45: another room with no door between, as a state loaded has it, tells nothing', () => {
        const game = new FakeGame({ enemies: [{ kind: GEEMER, health: 7 }] });
        game.state();
        game.word(0x79b, 0x92fd);
        expect(healthOf(game)).toEqual([{ left: 7 }]);
    });

    it('SMETROID-45: one with more than can be shot off has no health, and the last of all no full one', () => {
        const game = new FakeGame();
        goInto(game, 0x92fd, [{ kind: RIPPER, health: 0x7fff }, { kind: BRAIN, health: 3000 }]);
        const [endless, brain] = enemiesOf(game.state());
        expect(endless).not.toHaveProperty(BAR);
        expect(brain).toMatchObject({ health: { left: 3000 } });
        expect(brain?.health).not.toHaveProperty('full');
    });
});
