import { ActorNotesFileSchema, findPinPicture, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { foeKey, personKey } from './actor-keys.js';
import { fileOf, MACK, madeUpCartridge, SOMEBODY, SPIKEY } from './cartridge.fixtures.js';
import { superMarioRpgExtractor } from './extractor.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';

const stateOf = (game: FakeGame): GameState => need(game.look(), 'no state');
const labels = (actors: GameState['enemies']): string[] => (actors ?? []).map(({ label }) => label);
const GOOMBA = { kind: 2, sprite: 0x106 } as const;
const TOAD = { kind: 0, starts: 1, event: 300, sprite: 0x40 } as const;

describe('who is about', () => {
    it('SMRPG-29: an enemy stands where the game has it, as high as it floats, and faces its way', () => {
        const game = new FakeGame();
        game.thing(0, TOAD);
        game.thing(1, { ...GOOMBA, x: 400, y: 300, height: 20, way: 4 });
        expect(stateOf(game).enemies).toEqual([
            {
                id: 'about-1',
                label: 'Goomba',
                notes: 'foe-6',
                x: 400,
                y: 0,
                z: -280,
                headingDeg: 270,
                roomId: 16,
            },
        ]);
    });

    it.each<[string, number, string, number?]>([
        ['one drawn as in a fight', 0x101, 'Spikey'],
        ['a small drawing of its own', 126, 'Chomp'],
        ['the small one of a second colour', 175, 'Chomp Chomp'],
        ['a flame', 0x115, 'Sparky', 18],
        ['the flame of the volcano, which looks the same', 0x115, 'Pyrosphere', 106],
    ])('SMRPG-29: is told by its picture: %s', (_, sprite, label, pack = 0) => {
        const game = new FakeGame();
        game.thing(0, { kind: 2, sprite, pack });
        expect(labels(stateOf(game).enemies)).toEqual([label]);
    });

    it('SMRPG-29: nobody the game doesn’t draw is marked: beaten, or not come yet', () => {
        const game = new FakeGame();
        game.thing(0, { ...GOOMBA, isShown: false });
        game.thing(1, { ...TOAD, isShown: false });
        expect(stateOf(game)).toMatchObject({ enemies: [], npcs: [] });
    });

    it('SMRPG-29: one that starts a fight as he touches it is an enemy, though the game lists it with the people', () => {
        const at = (event: number, starts: number): string[] => {
            const game = new FakeGame();
            game.thing(0, { sprite: 0x106, event, starts });
            return labels(stateOf(game).enemies);
        };
        expect(at(1428, 9)).toEqual(['Goomba']);
        /* the same one where he would only talk to it, and one that does something else */
        expect(at(1428, 1)).toEqual([]);
        expect(at(1429, 9)).toEqual([]);
    });

    it('SMRPG-29: a boss in his room, and what has no picture of an enemy, isn’t told', () => {
        const game = new FakeGame();
        game.thing(0, { kind: 2, sprite: 0x100 + 224 });
        game.thing(1, { kind: 2, sprite: 0x3ff });
        game.thing(2, { kind: 1, sprite: 0x106 });
        /* nobody has this place among the pictures */
        game.thing(3, GOOMBA);
        game.put(0x4022a0 + 3 * 0x60 + 0x20, 200);
        expect(stateOf(game)).toMatchObject({ enemies: [], npcs: [] });
    });

    it('SMRPG-31: who can be talked to has a name, his own where the game gives it', () => {
        const game = new FakeGame();
        game.thing(0, TOAD);
        game.thing(1, { ...TOAD, sprite: 0x41, event: 308 });
        game.thing(2, { ...TOAD, sprite: 0x41 });
        game.thing(3, { ...TOAD, sprite: 0x106 });
        const state = stateOf(game);
        expect(labels(state.npcs)).toEqual(['Toad', 'Raz', 'Toad', 'Goomba']);
        expect(state.npcs?.[1]?.notes).toBe('person-65');
        expect(state.enemies).toEqual([]);
    });

    it('SMRPG-31: a sign, one with nothing to say, and one who only walks by are nobody to talk to', () => {
        const game = new FakeGame();
        game.thing(0, { ...TOAD, sprite: 0xdc });
        game.thing(1, { ...TOAD, event: 256 });
        game.thing(2, { ...TOAD, event: 0 });
        game.thing(3, { ...TOAD, starts: 0 });
        game.thing(4, { ...TOAD, starts: 9 });
        expect(stateOf(game).npcs).toEqual([]);
    });

    it('SMRPG-29: a menu leaves everybody where they were', () => {
        const game = new FakeGame();
        game.thing(0, GOOMBA);
        game.thing(1, TOAD);
        const before = stateOf(game);
        game.page(1);
        game.fill(0x4022a0, 0xc0, 0x77);
        const now = stateOf(game);
        expect([now.enemies, now.npcs]).toEqual([before.enemies, before.npcs]);
        expect(now.enemies).toHaveLength(1);
        /* and the map of the world has none */
        game.page(2);
        expect(stateOf(game)).not.toHaveProperty('enemies');
    });

    it('SMRPG-16: a list longer than the game ever makes is no list', () => {
        const game = new FakeGame();
        game.put(0x3100, 29);
        expect(game.look()).toBeNull();
        game.put(0x3100, 28);
        expect(stateOf(game).npcs).toEqual([]);
    });
});

describe('whom he fights', () => {
    const fighting = (isSetUp = true): FakeGame => {
        const game = new FakeGame();
        game.thing(0, GOOMBA);
        game.foe(0, 1, 7, 20);
        game.foe(1, 1, 0, 20, 0x40);
        game.foe(2, 224, 300, 480);
        game.foe(3, 171, 5, 16);
        game.foe(4, 19, 0, 0);
        game.foe(5, 6, 16, 16, 0x80);
        game.fight(isSetUp);
        return game;
    };

    it('SMRPG-30: only those who still stand, in a row before him, with HP', () => {
        const state = stateOf(fighting());
        expect(state.enemies?.map(({ label, health, boss }) => [label, health, boss])).toEqual([
            ['Spikey', { left: 7, full: 20 }, undefined],
            ['Mack', { left: 300, full: 480 }, true],
            /* one of a lesson */
            ['Goomba', { left: 5, full: 16 }, undefined],
            /* one that blows do nothing to */
            ['Dry Bones', undefined, undefined],
        ]);
        expect(state.enemies?.map(({ notes }) => notes)).toEqual(['foe-1', 'foe-224', undefined, 'foe-19']);
        const { x, z } = need(state.position, 'no spot');
        expect(state.enemies?.map(e => [(e.x ?? 0) - x, (e.z ?? 0) - z])).toEqual([
            [-60, 48],
            [-20, 48],
            [20, 48],
            [60, 48],
        ]);
        expect(state).not.toHaveProperty('npcs');
    });

    it('SMRPG-30: one the cartridge has no name for is an enemy', () => {
        const game = new FakeGame();
        game.foe(0, 160, 5, 9);
        game.fight();
        expect(labels(stateOf(game).enemies)).toEqual(['Enemy']);
    });

    it('SMRPG-30: nobody until the fighters are up', () => {
        expect(stateOf(fighting(false))).not.toHaveProperty('enemies');
    });
});

describe('their cards', () => {
    const build = (id: string) => superMarioRpgExtractor().buildAsset(id, [fileOf(madeUpCartridge())]);
    const [file] = build('enemies');
    const { actors } = ActorNotesFileSchema.parse(JSON.parse(file?.kind === 'notes' ? file.json : 'null'));

    it('SMRPG-33: have the picture the cartridge has of each, and none where it has none', () => {
        const ids = ['enemy-pictures', 'people-pictures'].flatMap(build).map(output => {
            expect(output).toMatchObject({ kind: 'image', purpose: 'actor' });
            return output.kind === 'image' ? output.id : '';
        });
        expect(ids).toEqual([foeKey(SPIKEY), personKey(SOMEBODY)]);
        const shown = Object.entries(actors).flatMap(([key, { picture }]) =>
            picture === undefined ? [] : [[key, picture]],
        );
        expect(shown).toEqual([
            [`foe-${SPIKEY}`, ids[0]],
            [`person-${SOMEBODY}`, ids[1]],
        ]);
        /* a person is not in the list of enemies */
        expect(actors[`person-${SOMEBODY}`]).not.toHaveProperty('name');
    });

    describe('SMRPG-49: a mark on the Map', () => {
        const ids = ['enemy-pictures', 'people-pictures']
            .flatMap(build)
            .flatMap(output => (output.kind === 'image' ? [output.id] : []));
        const art = { actors: new Set(ids), icons: new Set<string>(), actorNotes: actors };
        const drawnIn = (state: GameState, kind: 'enemy' | 'npc'): Array<string | undefined> =>
            ((kind === 'enemy' ? state.enemies : state.npcs) ?? []).map(
                ({ label, notes }) =>
                    findPinPicture({ id: 'about', kind, label, notes }, art, {
                        pinRules: pack.catalogue.pinRules,
                        locationId: state.locationId,
                    })?.id,
            );

        it('of an enemy, in the field and in a fight, and of somebody to talk to, is their own picture', () => {
            const game = new FakeGame();
            game.thing(0, { kind: 2, sprite: 0x100 + SPIKEY });
            game.thing(1, { ...TOAD, sprite: SOMEBODY });
            expect(drawnIn(stateOf(game), 'enemy')).toEqual([foeKey(SPIKEY)]);
            expect(drawnIn(stateOf(game), 'npc')).toEqual([personKey(SOMEBODY)]);
            game.foe(0, SPIKEY, 7, 20);
            game.fight();
            expect(drawnIn(stateOf(game), 'enemy')).toEqual([foeKey(SPIKEY)]);
        });

        it('stays plain for one with no picture, and for one of a lesson, who has no card', () => {
            const game = new FakeGame();
            game.foe(0, 147, 5, 9);
            game.foe(1, 171, 5, 16);
            game.fight();
            expect(drawnIn(stateOf(game), 'enemy')).toEqual([undefined, undefined]);
        });

        /* who stands about is in Ref by then: cartridge.test.ts asks every room of it */
        it('is of no boss who waits in his room', () => {
            const game = new FakeGame();
            game.thing(0, { kind: 2, sprite: 0x100 + MACK });
            expect(drawnIn(stateOf(game), 'enemy')).toEqual([]);
        });
    });
});
