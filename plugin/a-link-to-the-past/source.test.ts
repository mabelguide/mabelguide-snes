import { createEvaluationContext, evaluate, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';
import { source } from './source.js';

const stateOf = (options: FakeGameOptions = {}): GameState =>
    need(new FakeGame(options).state(), 'no state');
const saved = (save: Record<number, number>) => stateOf({ save });

/* bytes of the save, by the public RAM maps' offsets: written out, so a slip in the plugin's own
 * table shows */
const BOW = 0x340;
const BOMBS = 0x343;
const SWORD = 0x359;
const SHIELD = 0x35a;
const MAIL = 0x35b;
const BOTTLES = 0x35c;
const RUPEE_GOAL = 0x360;
const RUPEES = 0x362;
const HEART_PIECES = 0x36b;
const MAGIC = 0x36e;
const KEYS = 0x36f;
const PENDANTS = 0x374;
const ARROWS = 0x377;
const CRYSTALS = 0x37a;

describe('a sample', () => {
    it('ALTTP-20: is nothing at all when what is on the screen, or the save, cannot be read', () => {
        const whole = new FakeGame();
        expect(whole.state()).not.toBeNull();
        /* the frame count, the screen, the room, the way he went in by, who is near, the save, and the count */
        expect(whole.reads).toEqual([0x1a, 0x10, 0x400, 0xc148, 0xd00, 0xf000, 0x1a]);
        for (const failing of [0, 1, 2, 3, 4, 5]) {
            const game = new FakeGame();
            const session = need(source.createSession(game.memory), 'no session');
            game.failing = failing;
            expect(session.poll()).toBeNull();
            game.failing = -1;
            expect(session.poll()).toMatchObject({ counters: { hearts: 2.5 } });
        }
    });

    it('ALTTP-20: is taken again when the game moved on while it was read', () => {
        const game = new FakeGame();
        const read = (address: bigint, length: number) => game.memory.read(address, length);
        let turns = 0;
        const memory = {
            ...game.memory,
            read: (address: bigint, length: number) => {
                /* a frame passes during the first try, and half the save is the next one's */
                if (Number(address) === 0x7ef000 && turns++ === 0) {
                    const torn = read(address, length);
                    game.ram[0x1a] = 7;
                    game.ram[0xf36d] = 8;
                    return torn;
                }
                return read(address, length);
            },
        };
        expect(source.createSession(memory)?.poll()?.counters?.hearts).toBe(1);
    });
});

describe('where Link is', () => {
    it('ALTTP-03: is his place in the world he is in, and the way he faces', () => {
        expect(stateOf({ area: 0x1b, x: 0x812, y: 0x634, facing: 6 })).toMatchObject({
            phase: 'in_stage',
            locationId: 'light-world',
            position: { x: 0x812 + 8, y: 0, z: -(0x634 + 16), headingDeg: 90, roomId: 0 },
        });
        expect(stateOf({ area: 0x5b, facing: 0 })).toMatchObject({
            locationId: 'dark-world',
            position: { headingDeg: 0, roomId: 0x40 },
        });
        expect([2, 4].map(facing => stateOf({ facing }).position?.headingDeg)).toEqual([180, 270]);
    });

    it('ALTTP-05: is his world with no place in it, where there is no map', () => {
        for (const [dark, locationId] of [
            [0, 'light-world'],
            [0x40, 'dark-world'],
        ] as const)
            for (const options of [{ indoors: true }, { area: 0x80 }, { facing: 1 }]) {
                const state = stateOf({ ...options, save: { 0x3ca: dark } });
                expect(state).toMatchObject({ locationId, position: null });
                /* what he carries still is */
                expect(state.counters?.hearts).toBe(2.5);
            }
    });
});

describe('under a roof', () => {
    const SWAMP = 0x0a;
    it('ALTTP-31: is his place in the dungeon he is in, by its room', () => {
        const inside = { indoors: true, palace: SWAMP, room: 0x28, x: 0x1034, y: 0x456, facing: 4 };
        expect(stateOf(inside)).toMatchObject({
            locationId: 'dungeon-6',
            position: { x: 0x1034 + 8, z: -(0x456 + 16), headingDeg: 270, roomId: 0x28 },
        });
        expect(stateOf({ ...inside, facing: 1 })).toMatchObject({
            locationId: 'dungeon-6',
            position: null,
        });
        expect(stateOf(inside).flagSets?.here).toEqual([0x28, 0, 0xff]);
        /* out in the open, the area instead */
        expect(stateOf({ room: 0x28, area: 0x5b }).flagSets?.here).toEqual([0xff, 0xff, 0x5b]);
    });

    it('ALTTP-32: is the door he went in by, in a house or a cave', () => {
        const game = new FakeGame({ indoors: true, room: 0x104, x: 9, y: 9 });
        game.word(0xc148, 0x0a00);
        game.word(0xc14a, 0x0810);
        game.word(0xc14c, 0x2c);
        const light = { locationId: 'light-world', position: { x: 0x818, z: -0xa10, roomId: 0 } };
        expect(game.state()).toMatchObject(light);
        game.word(0xc14c, 0x6c);
        expect(game.state()).toMatchObject({
            locationId: 'dark-world',
            position: { roomId: 0x40 },
        });
        /* one of the far corners, which are on no map */
        game.word(0xc14c, 0x80);
        expect(game.state()).toMatchObject({ locationId: 'light-world', position: null });
    });

    it('ALTTP-33: says what he did in this room before the save does', () => {
        const ROOM = 0x28;
        const wordOf = (game: FakeGame) => {
            const rooms = need(game.state()?.flagSets?.rooms, 'no rooms');
            return (rooms[ROOM * 2] ?? 0) | ((rooms[ROOM * 2 + 1] ?? 0) << 8);
        };
        const game = new FakeGame({
            indoors: true,
            palace: SWAMP,
            room: ROOM,
            rooms: { [ROOM]: 0x0014 },
        });
        /* a door, the second chest and the first quarter; other bits there are no part of it */
        game.word(0x400, 0x4fff);
        game.word(0x402, 0x020f);
        game.word(0x408, 0xfff8);
        /* the room is still being loaded: those are the last room's */
        game.word(0x48e, 0x29);
        expect(wordOf(game)).toBe(0x0014);
        game.word(0x48e, ROOM);
        expect(wordOf(game)).toBe(0x403c);
        game.ram[0x1b] = 0;
        expect(wordOf(game)).toBe(0x0014);
    });
});

describe('what he carries', () => {
    it('ALTTP-10: is counted as the game counts it', () => {
        const { counters } = saved({
            [BOMBS]: 7,
            [RUPEE_GOAL]: 99,
            [RUPEES]: 0x2c,
            [RUPEES + 1]: 0x01,
            [HEART_PIECES]: 3,
            [MAGIC]: 64,
            [KEYS]: 2,
            [ARROWS]: 30,
        });
        expect(counters).toEqual({
            hearts: 2.5,
            heartsMax: 3,
            magic: 64,
            rupees: 300,
            bombs: 7,
            arrows: 30,
            heartPieces: 3,
            keys: 2,
            heartPiecesFound: 0,
            bombBag: 0,
            quiver: 0,
        });
    });

    it('ALTTP-10: has no count of keys where the game keeps none', () => {
        expect(saved({ [KEYS]: 0 }).counters).toHaveProperty('keys', 0);
        expect(saved({ [KEYS]: 0xff }).counters).not.toHaveProperty('keys');
    });

    it.each([
        [BOW, 1, 'bow'],
        [BOW, 2, 'bow'],
        [BOW, 3, 'silver_bow'],
        [BOW, 4, 'silver_bow'],
        [0x341, 2, 'magical_boomerang'],
        [0x342, 1, 'hookshot'],
        [0x344, 1, 'mushroom'],
        [0x344, 2, 'magic_powder'],
        [0x345, 1, 'fire_rod'],
        [0x346, 1, 'ice_rod'],
        [0x347, 1, 'bombos'],
        [0x348, 1, 'ether'],
        [0x349, 1, 'quake'],
        [0x34a, 1, 'lamp'],
        [0x34b, 1, 'magic_hammer'],
        [0x34c, 1, 'shovel'],
        [0x34c, 2, 'flute'],
        [0x34c, 3, 'flute'],
        [0x34d, 1, 'bug_net'],
        [0x34e, 1, 'book_of_mudora'],
        [0x350, 1, 'cane_of_somaria'],
        [0x351, 1, 'cane_of_byrna'],
        [0x352, 1, 'magic_cape'],
        [0x353, 2, 'magic_mirror'],
        [0x354, 1, 'power_glove'],
        [0x354, 2, 'titans_mitt'],
        [0x355, 1, 'pegasus_boots'],
        [0x356, 1, 'flippers'],
        [0x357, 1, 'moon_pearl'],
        [SWORD, 1, 'fighters_sword'],
        [SWORD, 4, 'golden_sword'],
        [SHIELD, 3, 'mirror_shield'],
    ])('ALTTP-11: byte %i at %i is the %s, and nothing else', (at, level, id) => {
        expect(saved({}).inventory).toEqual(['green_mail']);
        expect(saved({ [at]: level }).inventory?.sort()).toEqual([id, 'green_mail'].sort());
        expect(pack.catalogue.items.map(i => i.id)).toContain(id);
    });

    it('ALTTP-11: is no sword while the smiths have it, and the mail he wears', () => {
        expect(saved({ [SWORD]: 0xff }).inventory).toEqual(['green_mail']);
        expect(saved({ [MAIL]: 2 }).inventory).toEqual(['red_mail']);
    });

    it('ALTTP-11: is one place for a thing and the better one it becomes', () => {
        const slots = pack.catalogue.inventoryLayouts.flatMap(l =>
            l.kind === 'slotGrid' ? l.slots : [],
        );
        expect(slots).toContainEqual({ chain: ['bow', 'silver_bow'] });
        expect(slots).toContainEqual({ chain: ['shovel', 'flute'] });
        expect(slots).toContainEqual({ chain: ['green_mail', 'blue_mail', 'red_mail'] });
    });

    it('ALTTP-12: is each bottle by what is in it', () => {
        const { inventory, counters } = saved({
            [BOTTLES]: 3,
            [BOTTLES + 1]: 6,
            [BOTTLES + 2]: 3,
            [BOTTLES + 3]: 2,
        });
        expect(inventory).toEqual(['green_mail', 'red_potion', 'bottled_fairy', 'empty_bottle']);
        expect(counters).toMatchObject({
            red_potion_count: 2,
            bottled_fairy_count: 1,
            empty_bottle_count: 1,
        });
    });

    it('ALTTP-13: is each pendant by its bit, and the crystals by their number', () => {
        const pendants = (bits: number) => saved({ [PENDANTS]: bits }).inventory?.slice(1);
        expect([4, 2, 1].map(pendants)).toEqual([
            ['pendant_of_courage'],
            ['pendant_of_power'],
            ['pendant_of_wisdom'],
        ]);
        expect(saved({ [CRYSTALS]: 0b1010001 }).counters?.crystals).toBe(3);
        /* ALTTP-22: no count before the first */
        expect(saved({ [CRYSTALS]: 0x80 }).counters).not.toHaveProperty('crystals');
    });
});

describe('what he has of the dungeon he is in', () => {
    /* the third dungeon's bit, in the high byte of each word */
    const [MAPS, COMPASSES, BIG_KEYS] = [0x369, 0x365, 0x367];
    const THIRD = 0x80 >> 2;
    const save = { [MAPS]: THIRD, [COMPASSES]: THIRD, [BIG_KEYS]: THIRD, [KEYS]: 2 };
    const has = (options: FakeGameOptions) =>
        stateOf(options).inventory?.filter(id => id !== 'green_mail');

    it('ALTTP-14: is its map, its compass, its big key and its small keys', () => {
        const inside = { indoors: true, palace: 4 };
        expect(has({ ...inside, save })).toEqual([
            'dungeon_map',
            'compass',
            'big_key',
            'small_key',
        ]);
        expect(has({ ...inside, save: { ...save, [MAPS]: 0, [KEYS]: 0 } })).toEqual([
            'compass',
            'big_key',
        ]);
        expect(stateOf({ ...inside, save }).flags).toMatchObject({ inDungeon: true });
    });

    it('ALTTP-14: is nothing of another dungeon, nor of any in a house or outside', () => {
        const others = { ...save, [KEYS]: 0xff };
        expect(has({ indoors: true, palace: 6, save: others })).toEqual([]);
        expect(has({ indoors: true, palace: 0xff, save: others })).toEqual([]);
        /* outside, the game keeps the number of the dungeon he left */
        const outside = { indoors: false, palace: 4, save: others };
        expect(has(outside)).toEqual([]);
        expect(stateOf(outside).flags).toMatchObject({ inDungeon: false });
    });
});

describe('out of play', () => {
    const everything = Object.fromEntries(Array.from({ length: 0x3d0 }, (_, i) => [i, 1]));
    it.each([
        ['title', [0x00, 0x01, 0x02, 0x03, 0x04, 0x14, 0x17]],
        ['loading', [0x05, 0x06, 0x08, 0x0a, 0x1b, 0x77]],
        ['cutscene', [0x19, 0x1a]],
    ])('ALTTP-21: nothing of the save is said: %s', (phase, modules) => {
        for (const module of modules) {
            const { provenance: _, ...said } = stateOf({ module, save: everything });
            expect(said).toEqual({
                phase,
                locationId: 'menus',
                position: null,
                objectives: {},
                flags: {},
            });
        }
    });

    it('ALTTP-21: no list of things is known to be safe to show', () => {
        const shown = (state: GameState) =>
            pack.catalogue.inventoryLayouts.filter(
                l =>
                    l.revealWhen === undefined ||
                    evaluate(
                        l.revealWhen,
                        state,
                        createEvaluationContext(pack.catalogue, state),
                    ) === 'met',
            );
        expect(shown(stateOf({ module: 0x01, save: everything }))).toEqual([]);
        expect(shown(stateOf()).map(l => l.id)).toEqual(['carried', 'in-dungeon', 'worn']);
    });

    it('is play with the menu or a message up, where he stands', () => {
        expect(stateOf({ module: 0x0e })).toMatchObject({
            phase: 'paused',
            locationId: 'light-world',
        });
    });
});
