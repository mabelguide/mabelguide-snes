import { ActorNotesFileSchema, findPinPicture, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { foeKey, personKey } from './actor-keys.js';
import { FIGHT_SET, fightBytes, FOUGHT } from './boss-fights.js';
import { COLOURS, fileOf, madeUpCartridge, SOMEBODY } from './cartridge.fixtures.js';
import { secretOfManaExtractor } from './extractor.js';
import { FOE_NAMES } from './foe-names.js';
import { DOUBLES, FIRST_BOSS, FIRST_HERO } from './foe-places.js';
import { pack } from './pack.js';
import { PEOPLE, personName } from './people.js';
import { FakeGame } from './running.fixtures.js';

const stateOf = (game: FakeGame): GameState => need(game.look(), 'no state');
const names = (actors: GameState['enemies']): string[] => (actors ?? []).map(({ label }) => label);
const RABITE = 0;
const MANTIS = 87;
const BRAMBLER = 103;
const BITING_LIZARD = 122;
/* a map in no place: scenes alone */
const NOWHERE = 500;

describe('who is near', () => {
    it('MANA-60: an enemy stands where the game has it, faces its way, and shows its HP', () => {
        const game = new FakeGame();
        game.near(1, { kind: RABITE, x: 282, y: 508, facing: 0x82, left: 7, full: 20 });
        expect(stateOf(game).enemies).toEqual([
            {
                id: 'near-1',
                label: 'Rabite',
                notes: 'foe-0',
                x: 282,
                y: 0,
                z: -508,
                roomId: 128,
                headingDeg: 270,
                health: { left: 7, full: 20 },
            },
        ]);
    });

    it('MANA-60: one that is beaten, out of play, not drawn or only a chest is no enemy', () => {
        const game = new FakeGame();
        for (const i of [0, 1, 2, 3, 4, 5]) game.near(i, { kind: RABITE });
        game.near(0, { kind: RABITE, left: 0 });
        game.ram[0xe800] = 0x81;
        game.ram[0xea0e] = 0x80;
        game.near(3, { kind: 0xf9 });
        /* a crystal orb stands among the enemies */
        game.near(4, { kind: 85 });
        expect(stateOf(game).enemies).toMatchObject([{ id: 'near-5' }]);
    });

    it('MANA-60: in a map with room for three, what lies behind them is nobody', () => {
        const game = new FakeGame();
        for (const i of [0, 2, 3, 8]) game.near(i, { kind: RABITE });
        expect(stateOf(game).enemies).toHaveLength(4);
        game.ram[0xed] = 0x80;
        expect(stateOf(game).enemies?.map(({ id }) => id)).toEqual(['near-0', 'near-2']);
    });

    it('MANA-61: no boss and no double is told of before the fight with them is on', () => {
        const all = [...Array(FIRST_HERO - FIRST_BOSS).keys()].map(i => i + FIRST_BOSS);
        for (const kind of all.filter(one => one !== BITING_LIZARD))
            for (const boss of [kind, ...DOUBLES]) {
                const game = new FakeGame();
                game.near(0, { kind: boss, left: 500, full: 500 });
                expect(stateOf(game)).toMatchObject({ enemies: [], npcs: [] });
                game.near(0, { kind: boss, left: 499, full: 500 });
                expect(names(stateOf(game).enemies)).toEqual([FOE_NAMES[boss]]);
            }
    });

    it('MANA-61: the one another turns into is told of at once, with all his HP', () => {
        const game = new FakeGame();
        game.near(0, { kind: BITING_LIZARD, left: 350, full: 350 });
        expect(names(stateOf(game).enemies)).toEqual(['Biting Lizard']);
    });

    it('MANA-92: a room of everybody at once names nobody of a fight, on the Map or for Ref, before the first blow', () => {
        const kinds = [...FOUGHT.keys()].filter(kind => kind !== BITING_LIZARD);
        expect(kinds).toHaveLength(40);
        for (const kind of kinds) {
            const game = new FakeGame();
            const places = [0, 1, 2];
            for (const i of places) game.near(i, { kind, left: 9, full: 9 });
            expect(stateOf(game).enemies).toEqual([]);
            expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([]));
            game.near(2, { kind, left: 8, full: 9 });
            /* then the others of that kind too, hurt or not: the name is out */
            expect(stateOf(game).enemies).toMatchObject(
                places.map(i => ({ id: `near-${i}`, notes: foeKey(kind) })),
            );
            expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([kind]));
        }
    });

    it('MANA-92: one told of stays so on that map: at no HP, and brought back with all of it', () => {
        const EYE = 108;
        const game = new FakeGame();
        game.near(0, { kind: EYE, left: 100, full: 300 });
        game.near(1, { kind: EYE, left: 300, full: 300 });
        const told = () => stateOf(game).flagSets?.[FIGHT_SET];
        expect(told()).toEqual(fightBytes([EYE]));
        game.near(0, { kind: EYE, left: 0, full: 300 });
        expect(told()).toEqual(fightBytes([EYE]));
        expect(stateOf(game).enemies).toMatchObject([{ id: 'near-1' }]);
        game.near(0, { kind: EYE, left: 300, full: 300 });
        expect(told()).toEqual(fightBytes([EYE]));
        expect(stateOf(game).enemies).toMatchObject([{ id: 'near-0' }, { id: 'near-1' }]);
        /* on another map nobody was told of yet, nor back on the first */
        for (const map of [129, 128]) {
            game.goTo(map, 500, 440);
            expect(told()).toEqual(fightBytes([]));
            expect(stateOf(game).enemies).toEqual([]);
        }
    });

    it('MANA-92: a game given up and begun again tells of nobody until the next first blow', () => {
        const game = new FakeGame();
        game.near(0, { kind: MANTIS, left: 1, full: 150 });
        expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([MANTIS]));
        const before = game.ram.slice();
        game.title();
        stateOf(game);
        game.ram.set(before);
        game.near(0, { kind: MANTIS, left: 150, full: 150 });
        expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([]));
    });

    it('MANA-92: in flight and where nobody walks nobody is fought, and the set is there', () => {
        const game = new FakeGame();
        game.near(0, { kind: MANTIS, left: 1, full: 150 });
        game.goTo(NOWHERE, 500, 440);
        expect(stateOf(game)).toMatchObject({ locationId: 'menus', position: null });
        expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([]));
        game.goTo(128, 500, 440);
        game.fly(100, 100, 0);
        expect(stateOf(game).flagSets?.[FIGHT_SET]).toEqual(fightBytes([]));
    });

    it('MANA-61: a boss is marked as one, and what only comes with a boss isn’t', () => {
        const game = new FakeGame();
        game.near(0, { kind: MANTIS, left: 1, full: 150 });
        game.near(1, { kind: BRAMBLER, left: 1, full: 78 });
        const [boss, helper] = stateOf(game).enemies ?? [];
        expect(boss).toMatchObject({ label: 'Mantis Ant', boss: true });
        expect(helper).toMatchObject({ label: 'Brambler' });
        expect(helper).not.toHaveProperty('boss');
    });

    it('MANA-62: somebody is called by their looks until the story has told their name', () => {
        const game = new FakeGame();
        game.near(0, { kind: 160, event: 0x111, x: 40, y: 50 });
        expect(stateOf(game).npcs).toEqual([
            {
                id: 'near-0',
                label: 'Knight',
                notes: 'person-160',
                x: 40,
                y: 0,
                z: -50,
                roomId: 128,
                headingDeg: 180,
            },
        ]);
        game.mark(0x11, 10);
        expect(names(stateOf(game).npcs)).toEqual(['Knight']);
        game.mark(0x11, 11);
        expect(names(stateOf(game).npcs)).toEqual(['Jema']);
    });

    it('MANA-62: every name that waits is not given at the start, and is once its mark is there', () => {
        const waiting = PEOPLE.filter(({ since }) => since !== undefined);
        expect(waiting.length).toBeGreaterThan(20);
        for (const { kind, name, looks } of waiting) {
            expect(looks).not.toBe(name);
            expect(personName(kind, undefined, () => false)).toBe(looks);
            expect(personName(kind, undefined, () => true)).toBe(name);
        }
    });

    it('MANA-62: some are told by what they set off, as long as the map’s list says it is theirs', () => {
        const game = new FakeGame();
        game.near(0, { kind: 201, event: 268 });
        game.near(1, { kind: 201, event: 269 });
        game.near(2, { kind: 201 });
        /* the entry names another record by now */
        game.near(3, { kind: 201, event: 268 });
        game.word(0xc832, 0x1234);
        /* and a word that is no entry at all */
        game.near(4, { kind: 201, event: 268 });
        game.word(0xe000 + 7 * 0x200 + 0x34, 0xffff);
        /* nor one whose entry is out of play */
        game.near(5, { kind: 201, event: 268 });
        game.ram[0xc850] = 1;
        expect(names(stateOf(game).npcs)).toEqual([
            'Elder',
            'Old man',
            'Old man',
            'Old man',
            'Old man',
            'Old man',
        ]);
    });

    it('MANA-75: who sells is marked as the shop, and as a person only while they don’t', () => {
        const game = new FakeGame();
        game.goTo(257, 100, 100);
        game.near(0, { kind: 207, event: 768 });
        game.near(1, { kind: 207, event: 220 });
        expect(stateOf(game).npcs).toHaveLength(1);
        game.mark(0x10, 5);
        expect(stateOf(game).npcs).toHaveLength(2);
    });

    it('MANA-62: a thing that stands about is nobody', () => {
        const game = new FakeGame();
        for (const [i, kind] of [212, 223, 235].entries()) game.near(i, { kind });
        expect(stateOf(game)).toMatchObject({ enemies: [], npcs: [] });
    });

    it('MANA-63: the two the player doesn’t lead are marked, whoever that is', () => {
        const game = new FakeGame();
        expect(stateOf(game).npcs).toEqual([]);
        game.join(2, {});
        game.at(2, 520, 430, 0x82);
        game.join(3, {});
        game.at(3, 480, 450, 0);
        expect(stateOf(game).npcs).toMatchObject([
            { id: 'hero-2', label: 'Girl', x: 520, z: -430, headingDeg: 270, notes: 'person-129' },
            { id: 'hero-3', label: 'Sprite', x: 480, z: -450, headingDeg: 0 },
        ]);
    });

    it('MANA-63: whoever is led is the arrow and no mark, and the one led before is a mark again', () => {
        const game = new FakeGame();
        for (const who of [2, 3]) {
            game.join(who, {});
            game.at(who, 400 + who, 300);
        }
        const all = [1, 2, 3].map(who => `hero-${who}`);
        for (const led of [1, 2, 3, 1]) {
            game.ledBy(led);
            const { npcs, position } = stateOf(game);
            expect(npcs?.map(({ id }) => id)).toEqual(all.filter((_, i) => i !== led - 1));
            expect(position?.x).toBe(led === 1 ? 500 : 400 + led);
        }
    });

    it('MANA-63: one who has fallen has no mark, nor has one who isn’t along', () => {
        const game = new FakeGame();
        game.join(2, {});
        game.join(3, { hp: 0 });
        expect(names(stateOf(game).npcs)).toEqual(['Girl']);
        game.join(3, { hp: 1 });
        game.leave(2);
        expect(names(stateOf(game).npcs)).toEqual(['Sprite']);
    });

    it('MANA-63: each is called what the player calls them, once they are named', () => {
        const game = new FakeGame();
        game.join(2, {});
        game.join(3, {});
        game.called(2, 'DAFNE');
        game.called(3, 'A B');
        expect(names(stateOf(game).npcs)).toEqual(['DAFNE', 'A B']);
        /* no name yet, as the memory is before; only blanks; a letter there isn't */
        game.ram.fill(0xff, 0xcc0c, 0xcc18);
        game.called(3, '  ');
        expect(names(stateOf(game).npcs)).toEqual(['Girl', 'Sprite']);
        game.ram[0xcc18] = 0xfe;
        game.ledBy(2);
        game.called(1, 'ZOE');
        expect(names(stateOf(game).npcs)).toEqual(['ZOE', 'Sprite']);
    });

    it('MANA-60: in flight there is nobody about', () => {
        const game = new FakeGame();
        game.near(0, { kind: RABITE });
        expect(stateOf(game)).toHaveProperty('enemies');
        game.fly(100, 100, 0);
        expect(stateOf(game)).not.toHaveProperty('enemies');
        expect(stateOf(game)).not.toHaveProperty('npcs');
    });
});

const built = (id: string) => secretOfManaExtractor().buildAsset(id, [fileOf(madeUpCartridge())]);

describe('what the cartridge says of them', () => {
    it('MANA-64: an enemy’s numbers, what hurts it, what it leaves and how to beat it', () => {
        const [notes] = built('enemies');
        if (notes?.kind !== 'notes') throw new Error('no notes');
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.json));
        expect(actors[foeKey(SOMEBODY.kind)]).toMatchObject({
            name: 'Rabite',
            where: ['Below the Falls, and later places'],
            hp: 300,
            stats: [
                { label: 'Level', value: '5' },
                { label: 'MP', value: '7' },
                { label: 'Strength', value: '9' },
                { label: 'Defense', value: '12' },
                { label: 'Magic Defense', value: '0' },
                { label: 'EXP', value: '500' },
                { label: 'GP', value: '600' },
            ],
            weakTo: ['Water'],
            resists: ['Fire'],
            drops: [
                { item: '14 GP', chance: (8 * 57) / 4096 },
                { item: 'B’', chance: (8 * 7) / 4096 },
            ],
            tip: 'Water magic hurts it twice as much. It has no defense against magic. Its blows can poison you.',
            filters: {
                place: ['below-the-falls', 'potos-field', 'pandora-field', 'dwarf-village'],
                weak: ['water'],
            },
            picture: 'foe-0',
        });
        /* no words of ours for a person: only the picture */
        expect(actors[personKey(154)]).toEqual({ picture: 'person-154' });
    });

    it('MANA-65: a picture is put together from its squares, the front one over the one behind', () => {
        const [foe] = built('enemy-pictures');
        const [person] = built('people-pictures');
        if (foe?.kind !== 'image' || person?.kind !== 'image') throw new Error('no picture');
        expect([foe.id, foe.purpose, foe.width, foe.height]).toEqual(['foe-0', 'actor', 24, 16]);
        const row = ({ width, pixels }: { width: number; pixels: Uint8Array }): string =>
            Array.from({ length: width }, (_, x) => {
                const [r, g, , a] = pixels.slice(x * 4, x * 4 + 4);
                return a === 0 ? '.' : r ? 'R' : g ? 'G' : '?';
            }).join('');
        expect(Object.keys(COLOURS).slice(0, 2)).toEqual(['R', 'G']);
        expect(row(foe)).toBe(`${'R'.repeat(16)}....GGGG`);
        expect(row(person)).toBe(`GGGG....${'R'.repeat(16)}`);
    });

    describe('MANA-66: a mark on the Map', () => {
        const outputs = [...built('enemy-pictures'), ...built('people-pictures')];
        const ids = new Set(outputs.flatMap(o => (o.kind === 'image' ? [o.id] : [])));
        const [notes] = built('enemies');
        if (notes?.kind !== 'notes') throw new Error('no notes');
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.json));
        const art = { actors: ids, icons: new Set<string>(), actorNotes: actors };
        const drawn = (actor: { label: string; notes?: string | undefined }, kind: string) =>
            findPinPicture({ id: 'near', kind, ...actor }, art, {
                pinRules: pack.catalogue.pinRules,
                locationId: 'below-the-falls',
            })?.id;

        it('of an enemy or of somebody who stands about is their own picture', () => {
            const game = new FakeGame();
            game.near(0, { kind: RABITE });
            game.near(1, { kind: 154 });
            const { enemies, npcs } = stateOf(game);
            expect((enemies ?? []).map(foe => drawn(foe, 'enemy'))).toEqual(['foe-0']);
            expect((npcs ?? []).map(one => drawn(one, 'npc'))).toEqual(['person-154']);
        });

        it('of a boss, and of who comes with one, is their own picture', () => {
            const game = new FakeGame();
            game.near(0, { kind: MANTIS, left: 1, full: 150 });
            game.near(1, { kind: BRAMBLER, left: 1, full: 78 });
            const foes = need(stateOf(game).enemies, 'nobody');
            expect(foes.map(foe => drawn(foe, 'enemy'))).toEqual(['foe-87', 'foe-103']);
        });

        it('stays plain for the other two heroes, whose picture is on the card', () => {
            const game = new FakeGame();
            game.join(2, {});
            game.join(3, {});
            const others = need(stateOf(game).npcs, 'nobody');
            expect(others).toHaveLength(2);
            for (const hero of others) {
                expect(drawn(hero, 'npc')).toBeUndefined();
                const { picture } = need(actors[need(hero.notes, 'no notes')], hero.label);
                expect(picture).toBe(`${hero.notes}-card`);
            }
        });

        it('stays plain for one the cartridge has no picture of', () => {
            const game = new FakeGame();
            game.near(0, { kind: need(DOUBLES[0], 'no double'), left: 1, full: 500 });
            const [double] = need(stateOf(game).enemies, 'nobody');
            expect(drawn(need(double, 'nobody'), 'enemy')).toBeUndefined();
        });
    });
});
