import {
    ActorNotesFileSchema,
    actorFilterEntryProblems,
    actorLabelToSlug,
    createEvaluationContext,
    evaluate,
    type ActorFacts,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES, pageOfBoss } from './foes.js';
import { CAVE, fileOf, FIRST } from './cartridge.fixtures.js';
import { ENEMIES, ENEMY_OF_KIND } from './enemy-list.js';
import { ENEMIES_ASSET, ENEMIES_REFERENCE } from './enemy-reference.js';
import { superMetroidExtractor } from './extractor.js';
import { ABILITIES, BEAMS, SUITS } from './items.js';
import { namesItem } from './lists.fixtures.js';
import { GEEMER, GREY_GEEMER, livingCartridge, RIDLEY, type LivingCartridge } from './living.fixtures.js';
import { pack } from './pack.js';
import { PLACES } from './places.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const fileIn = ({ bytes }: LivingCartridge) => {
    const outputs = superMetroidExtractor().buildAsset(ENEMIES_ASSET, [fileOf(bytes)]);
    const json = outputs.flatMap(o => (o.kind === 'notes' ? [o.json] : []));
    expect(json).toHaveLength(1);
    const file = ActorNotesFileSchema.parse(JSON.parse(need(json[0], 'no notes')));
    expect(actorFilterEntryProblems(ENEMIES_REFERENCE.filters, file)).toEqual([]);
    return { file, pictures: outputs.flatMap(o => (o.kind === 'image' ? [o.id] : [])) };
};
const page = (cart: LivingCartridge, key: string): ActorFacts =>
    need(fileIn(cart).file.actors[key], `no ${key}`);
const isNamed = ({ seenWhen }: ActorFacts, options: FakeGameOptions): boolean => {
    const state = need(new FakeGame(options).state(), 'no state');
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(seenWhen, 'always named'), state, context) === 'met';
};

/* as the cartridge has them: twenty-two ways to hurt one, each its own place in the list */
const EACH_WAY = 22;
const hurts = (ways: Readonly<Record<number, number>>, rest = 2) =>
    Array.from({ length: EACH_WAY }, (_, i) => ways[i] ?? rest);

describe('the page of each enemy', () => {
    it('SMETROID-47: its health, its touch and what hurts it are the cartridge’s own', () => {
        const cart = livingCartridge();
        const ways = { 0x00: 0, 0x0c: 4, 0x0e: 0, 0x0f: 6, 0x13: 0xff };
        cart.record(GEEMER, { health: 321, touch: 17, hurts: hurts(ways) });
        expect(page(cart, 'geemer')).toMatchObject({
            name: 'Geemer',
            picture: 'geemer',
            hp: 321,
            stats: [
                { label: 'Damage by touch', value: '17 in your first suit' },
                { label: 'Can be frozen', value: 'Yes' },
            ],
            weakTo: ['A missile', 'A power bomb'],
            immuneTo: ['Your plain beam', 'A charged shot', 'A bomb'],
            tip: ENEMIES.find(e => e.key === 'geemer')?.tip,
        });
    });

    it('SMETROID-47: one that has no list of its own goes by the one most share', () => {
        const cart = livingCartridge();
        cart.bytes.set(hurts({ 0x0d: 8 }), (0x34 << 15) | 0x6c1c);
        expect(page(cart, 'geemer').weakTo).toEqual(['A super missile']);
        expect(page(cart, 'geemer')).not.toHaveProperty('immuneTo');
    });

    it.each<[string, Readonly<Record<number, number>>, number, string]>([
        ['only frozen by it', { 0x02: 0xff }, 0, 'Yes'],
        ['hurt by it, and marked never to freeze', { 0x02: 0x82 }, 2, 'No'],
        ['not touched by it', { 0x02: 0, 0x13: 0 }, 2, 'No'],
        ['hurt by it only when charged', { 0x02: 0, 0x13: 2 }, 0, 'Yes'],
    ])('SMETROID-47: whether it can be frozen: %s', (_, ways, rest, answer) => {
        const cart = livingCartridge();
        cart.record(GEEMER, { hurts: hurts(ways, rest) });
        expect(page(cart, 'geemer').stats).toContainEqual({ label: 'Can be frozen', value: answer });
    });

    it('SMETROID-47: “every weapon” is said only where nothing at all hurts it', () => {
        const cart = livingCartridge();
        cart.record(GEEMER, { hurts: hurts({}, 0) });
        cart.record(GREY_GEEMER, { hurts: hurts({ 0x10: 2 }, 0) });
        expect(page(cart, 'geemer').immuneTo).toEqual(['Every weapon']);
        expect(page(cart, 'geemer-grey').immuneTo).toHaveLength(6);
    });

    it('SMETROID-47: what nothing hurts has no number, and what counts hits has no word on weapons either', () => {
        const cart = livingCartridge();
        const [OUM, KAGO] = [0xd37f, 0xe7ff];
        cart.lives(FIRST, OUM, KAGO);
        cart.record(OUM, { health: 300, hurts: hurts({}, 0) });
        cart.record(KAGO, { health: 1600, hurts: hurts({ 0x0f: 8 }, 0) });
        expect(page(cart, 'oum')).not.toHaveProperty('hp');
        expect(page(cart, 'oum').immuneTo).toEqual(['Every weapon']);
        for (const field of ['hp', 'immuneTo', 'weakTo'])
            expect(page(cart, 'kago')).not.toHaveProperty(field);
        expect(page(cart, 'kago').tip).toContain('of any kind');
    });

    it('SMETROID-47: what no shot is meant to finish has no number', () => {
        const cart = livingCartridge();
        cart.record(GEEMER, { health: 0x7fff, touch: 0 });
        expect(page(cart, 'geemer')).not.toHaveProperty('hp');
        expect(page(cart, 'geemer').stats?.map(s => s.label)).toEqual(['Can be frozen']);
    });

    it('SMETROID-34: is named once she has been in a room where it lives', () => {
        const geemer = page(livingCartridge(), 'geemer');
        expect(geemer.filters).toEqual({ area: ['crateria'] });
        expect(isNamed(geemer, { room: CAVE, at: [9, 4] })).toBe(false);
        expect(isNamed(geemer, { room: FIRST, at: [10, 4] })).toBe(true);
        /* the room's own square of the map, from another room */
        const index = (4 + 1) * 4 + 1;
        expect(isNamed(geemer, { room: CAVE, at: [9, 4], bytes: { [0x7f7 + index]: 0x20 } })).toBe(true);
    });

    it('SMETROID-34: one that comes only once the planet is awake isn’t named before', () => {
        const cart = livingCartridge();
        cart.lives(FIRST, GEEMER);
        /* the cave as it is once awake has another list of who is in it */
        cart.words(0x8fc8e1, 0x9a00);
        cart.lives(0x9a00, GREY_GEEMER, GEEMER);
        const grey = page(cart, 'geemer-grey');
        const inCave = { room: CAVE, at: [9, 4] } as const;
        expect(isNamed(grey, inCave)).toBe(false);
        expect(isNamed(grey, { ...inCave, bytes: { [0xd820]: 1 } })).toBe(true);
        expect(isNamed(grey, { bytes: { [0xd820]: 1 } })).toBe(false);
    });

    const chosenBy = (check: number) => {
        const cart = livingCartridge();
        cart.lives(FIRST, GEEMER);
        cart.words(0x8fc8e1, 0x9a00);
        cart.lives(0x9a00, GREY_GEEMER);
        cart.chosenBy(CAVE, check);
        return cart;
    };

    it.each<[string, number, Readonly<Record<number, number>>, Readonly<Record<number, number>>]>([
        ['the Morph Ball and missiles', 0xe652, { 0x9a4: 4 }, { 0x9a4: 4, 0x9c8: 5 }],
        ['missiles and the Morph Ball', 0xe652, { 0x9c8: 5 }, { 0x9a4: 4, 0x9c8: 5 }],
        ['power bombs', 0xe669, { 0x9a4: 4, 0x9c8: 5 }, { 0x9d0: 5 }],
    ])('SMETROID-34: one that comes only once she has %s isn’t named before', (_, check, before, after) => {
        const grey = page(chosenBy(check), 'geemer-grey');
        const inCave = { room: CAVE, at: [9, 4] } as const;
        expect(isNamed(grey, inCave)).toBe(false);
        expect(isNamed(grey, { ...inCave, words: before })).toBe(false);
        expect(isNamed(grey, { ...inCave, words: after })).toBe(true);
    });

    it('SMETROID-34: a room chosen by a check with no condition here stops the build', () => {
        expect(() => fileIn(chosenBy(0xe678))).toThrow('e678');
    });

    it('SMETROID-34: one that comes only in the flight at the end has its page then', () => {
        const cart = livingCartridge();
        /* the first room as it is in the flight has another list of who is in it */
        cart.words(0x8fc1f8 + 0x80 + 8, 0x9b00);
        cart.lives(0x9b00, GREY_GEEMER);
        cart.lives(FIRST, GEEMER);
        const grey = page(cart, 'geemer-grey');
        expect(isNamed(grey, { room: FIRST, at: [10, 4] })).toBe(false);
        expect(isNamed(grey, { room: FIRST, at: [10, 4], bytes: { [0xd821]: 0x40 } })).toBe(true);
    });

    it('SMETROID-52: every boss has its page in the list, by the key the app makes of its name', () => {
        const { file } = fileIn(livingCartridge());
        for (const boss of BOSSES) {
            const its = need(file.actors[actorLabelToSlug(boss.name)], boss.name);
            expect(its).toMatchObject({ name: boss.name, tip: boss.how, filters: { kind: ['boss'] } });
            expect(its.filters?.['area']).toEqual([PLACES[boss.room.area]?.id]);
            expect(isNamed(its, {}), boss.name).toBe(false);
            expect(isNamed(its, { area: boss.room.area, room: boss.room.id }), boss.name).toBe(true);
        }
        const kind = need(ENEMIES_REFERENCE.filters?.find(f => f.id === 'kind'), 'no filter');
        expect(kind.choices.map(c => c.label)).toEqual(['Bosses']);
    });

    it('SMETROID-57: a picture is kept under the very key a mark on the Map names', () => {
        const cart = livingCartridge();
        cart.acts([
            { kind: GEEMER, parts: 0xb000 },
            { kind: RIDLEY, parts: 0xb000 },
        ]);
        const { file, pictures } = fileIn(cart);
        const marks = [need(ENEMY_OF_KIND.get(GEEMER), 'no geemer').key, pageOfBoss('Ridley')];
        for (const key of marks) {
            expect(pictures, key).toContain(key);
            expect(file.actors[key], key).toMatchObject({ picture: key });
        }
    });

    it('SMETROID-44: a boss that can be drawn has its picture, on its page and for the Map', () => {
        const cart = livingCartridge();
        cart.record(RIDLEY, { health: 18000 });
        cart.acts([{ kind: RIDLEY, parts: 0xb000 }]);
        const { file, pictures } = fileIn(cart);
        expect(file.actors['ridley']).toMatchObject({ hp: 18000, picture: 'ridley' });
        expect(file.actors['kraid']).not.toHaveProperty('picture');
        /* the second is who is who's */
        expect(pictures).toEqual(['ridley', 'who_leader']);
        const pages = BOSSES.map(({ name }) => actorLabelToSlug(name));
        expect(pages.filter(key => ENEMIES.some(e => e.key === key))).toEqual([]);
    });

    it('SMETROID-47: the list can be kept to each area but the station, where only a boss is', () => {
        const choices = need(ENEMIES_REFERENCE.filters?.find(f => f.id === 'area'), 'no filter').choices;
        expect(choices.map(c => c.locationId)).toEqual(
            PLACES.map(place => place.id).filter(id => id !== 'ceres'),
        );
        choices.forEach((choice, area) => expect(choice.revealWhen).toEqual({ flag: `been-in-${area}` }));
    });

    it('SMETROID-35: no page names a thing she can find', () => {
        const { file } = fileIn(livingCartridge());
        const words = [JSON.stringify(file), JSON.stringify(ENEMIES)];
        const things = [...SUITS, ...ABILITIES, ...BEAMS].map(i => i.label);
        expect(things.filter(label => words.some(text => namesItem(text, label)))).toEqual([]);
        expect(ENEMIES.filter(e => e.tip.length < 20 || e.tip.length > 400)).toEqual([]);
    });
});
