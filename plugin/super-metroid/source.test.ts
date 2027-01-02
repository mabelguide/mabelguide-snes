import { checkCatalogue, createEvaluationContext, evaluate, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { exploredBit } from './addresses.js';
import { bossBeaten, doorOpened, itemTaken, mapGiven, roomSeen } from './flags.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const stateOf = (options: FakeGameOptions = {}): GameState =>
    need(new FakeGame(options).state(), 'no state');

describe('a sample', () => {
    it('SMETROID-20: is nothing at all when any of it cannot be read', () => {
        const whole = new FakeGame();
        expect(whole.state()).not.toBeNull();
        /* the count, the room, what she has, where she is, who is there, the other maps, the save, the count */
        expect(whole.reads).toEqual([0x5b6, 0x79b, 0x998, 0xa1e, 0xf78, 0xcd52, 0xd820, 0x5b6]);
        for (const failing of [0, 1, 2, 3, 4, 5, 6]) {
            const game = new FakeGame();
            game.failing = failing;
            expect(game.state(), `read ${failing}`).toBeNull();
            game.failing = -1;
            expect(game.state()).toMatchObject({ counters: { energy: 99 } });
        }
    });

    it.each([0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x10, 0x11, 0x12])(
        'SMETROID-21: between two rooms or two screens (%i) what was last so stands',
        doing => {
            const game = new FakeGame({ x: 100 });
            const before = need(game.state(), 'no state');
            game.word(0x998, doing);
            game.word(0x79f, 3);
            game.word(0xaf6, 7);
            expect(game.state()).toEqual(before);
            game.word(0x998, 0x08);
            expect(game.state()).toMatchObject({ locationId: 'wrecked-ship' });
            expect(new FakeGame({ doing }).state()).toBeNull();
        },
    );

    it.each([
        ['title', [0x00, 0x01, 0x02, 0x04, 0x05, 0x1a, 0x28, 0x29, 0x2a, 0x2b, 0x2c]],
        ['loading', [0x06, 0x1f]],
        ['cutscene', [0x1e, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27]],
    ])('SMETROID-22: out of play nothing of the save is said: %s', (phase, all) => {
        for (const doing of all) {
            const { provenance: _, ...said } = stateOf({ doing, words: { 0x9a4: 0xffff } });
            expect(said).toEqual({
                phase,
                locationId: 'menus',
                position: null,
                objectives: {},
                flags: {},
            });
        }
    });

    it('SMETROID-22: an area the game has and nobody can reach is no place', () => {
        expect(stateOf({ area: 7 }).locationId).toBe('menus');
    });

    it('SMETROID-22: she is in play on the pause screen, dying, and as the reserve fills her', () => {
        expect(stateOf({ doing: 0x0f }).phase).toBe('paused');
        for (const doing of [0x07, 0x08, 0x13, 0x19, 0x1b])
            expect(stateOf({ doing })).toMatchObject({ phase: 'in_stage', locationId: 'crateria' });
    });
});

describe('where she is', () => {
    it.each([
        [0, 'crateria'],
        [1, 'brinstar'],
        [2, 'norfair'],
        [3, 'wrecked-ship'],
        [4, 'maridia'],
        [5, 'tourian'],
        [6, 'ceres'],
    ])('SMETROID-04: in area %i, on the map of %s', (area, id) => {
        expect(stateOf({ area }).locationId).toBe(id);
    });

    it.each([
        [4, 270],
        [8, 90],
        [0, 180],
    ])('SMETROID-04: on the area’s map, by the room’s place in it; facing %i is %i', (facing, deg) => {
        const { position } = stateOf({ room: 0x9d19, at: [12, 3], x: 300, y: 70, facing });
        expect(position).toEqual({
            x: 12 * 256 + 300,
            y: 0,
            z: -(3 * 256 + 70),
            roomId: 0x9d19,
            headingDeg: deg,
        });
    });
});

describe('what she has', () => {
    const inventory = (items: number, beams: number) =>
        stateOf({ words: { 0x9a4: items, 0x9a8: beams } }).inventory;

    it.each([
        [0x0001, 'varia_suit'],
        [0x0002, 'spring_ball'],
        [0x0004, 'morph_ball'],
        [0x0008, 'screw_attack'],
        [0x0020, 'gravity_suit'],
        [0x0100, 'hi_jump_boots'],
        [0x0200, 'space_jump'],
        [0x1000, 'bombs'],
        [0x2000, 'speed_booster'],
        [0x4000, 'grappling_beam'],
        [0x8000, 'x_ray_scope'],
    ])('SMETROID-23: item bit %i is %s', (bit, id) => {
        expect(inventory(bit, 0)).toEqual([id]);
        expect(inventory(0xffff & ~bit, 0)).not.toContain(id);
    });

    it.each([
        [0x0001, 'wave_beam'],
        [0x0002, 'ice_beam'],
        [0x0004, 'spazer'],
        [0x0008, 'plasma_beam'],
        [0x1000, 'charge_beam'],
    ])('SMETROID-23: beam bit %i is %s', (bit, id) => {
        expect(inventory(0, bit)).toEqual([id]);
    });

    it('SMETROID-24: counts what she has, and says nothing of a kind she has none of yet', () => {
        expect(stateOf().counters).toEqual({ energy: 99, energyMax: 99, itemPercent: 0 });
        const words = {
            0x9c2: 250,
            0x9c4: 399,
            0x9c6: 4,
            0x9c8: 15,
            0x9ca: 0,
            0x9cc: 5,
            0x9ce: 6,
            0x9d0: 10,
            0x9d4: 200,
            0x9d6: 120,
        };
        expect(stateOf({ words }).counters).toEqual({
            energy: 250,
            energyMax: 399,
            missiles: 4,
            missilesMax: 15,
            superMissiles: 0,
            superMissilesMax: 5,
            powerBombs: 6,
            powerBombsMax: 10,
            reserve: 120,
            reserveMax: 200,
            /* three tanks and two in reserve, three, one and two lots of five */
            itemPercent: 11,
        });
    });

    it('is a catalogue with nothing amiss, and the chat is told the counts', () => {
        expect(checkCatalogue(pack.catalogue)).toEqual([]);
        const state = stateOf({ words: { 0x9c6: 4, 0x9c8: 15 } });
        expect(pack.describeState?.(state)).toEqual(['99 of 99 energy', '4 of 15 Missiles']);
        expect(pack.describeState?.(stateOf({ doing: 1 }))).toEqual([]);
    });
});

describe('what she has done', () => {
    const met = (when: Parameters<typeof evaluate>[0], options: FakeGameOptions) => {
        const state = stateOf(options);
        return evaluate(when, state, createEvaluationContext(pack.catalogue, state));
    };

    it('SMETROID-08, SMETROID-09, SMETROID-10, SMETROID-12: each bit is its own, in its own list', () => {
        const all = {
            item: itemTaken(13),
            door: doorOpened(13),
            boss: bossBeaten(2, 2),
            map: mapGiven(2),
        };
        const bytes = { item: 0xd871, door: 0xd8b1, boss: 0xd82a, map: 0xd90a };
        const values = { item: 0x20, door: 0x20, boss: 0x02, map: 0xff };
        for (const set of ['item', 'door', 'boss', 'map'] as const)
            for (const asked of ['item', 'door', 'boss', 'map'] as const)
                expect(
                    met(all[asked], { bytes: { [bytes[set]]: values[set] } }),
                    `${set}, ${asked}`,
                ).toBe(set === asked ? 'met' : 'unmet');
    });

    /* by the port's own words for it: a row down, and the right half of the map apart */
    it.each([
        [0, 0, 4, 0x80],
        [9, 3, 17, 0x40],
        [31, 0, 7, 0x01],
        [32, 0, 132, 0x80],
        [45, 10, 173, 0x04],
    ])('SMETROID-05: the screen at %i, %i of a map is byte %i, bit %i', (x, y, index, mask) => {
        expect(exploredBit(x, y)).toEqual({ index, mask });
    });

    it('SMETROID-05: a room is seen on any of its screens: from this area’s map, or as she left it', () => {
        const room = { id: 0x9999, area: 1 };
        const seen = roomSeen(room, [
            { column: 9, row: 3 },
            { column: 10, row: 3 },
        ]);
        expect(met(seen, { area: 1 })).toBe('unmet');
        expect(met(seen, { area: 1, bytes: { [0x7f7 + 17]: 0x20 } })).toBe('met');
        expect(met(seen, { area: 1, bytes: { [0x7f7 + 17]: 0x10 } })).toBe('unmet');
        /* the same screen of another area's map */
        expect(met(seen, { area: 2, bytes: { [0x7f7 + 17]: 0x20 } })).toBe('unmet');
        expect(met(seen, { area: 2, bytes: { [0xcd52 + 0x100 + 17]: 0x40 } })).toBe('met');
        /* in it now, whatever the map says */
        expect(met(seen, { area: 1, room: 0x9999 })).toBe('met');
    });

    it('SMETROID-13: an area is known once she has been in it', () => {
        const flags = stateOf({ area: 2, bytes: { [0xcd52 + 0x400 + 9]: 1 } }).flags;
        const known = Object.entries(flags).filter(([flag, is]) => is && flag.startsWith('been-in-'));
        expect(known.map(([flag]) => flag)).toEqual(['been-in-2', 'been-in-4']);
    });
});
