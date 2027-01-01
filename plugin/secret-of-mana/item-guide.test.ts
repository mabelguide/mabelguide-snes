import {
    createEvaluationContext,
    evaluate,
    layoutSlotViews,
    resolveNamedConditions,
    unseenNames,
    walkthroughReach,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { KEEPERS, STANDS, unnamedId } from './keepers.js';
import { chestsOpened, CHESTS, seedsAtRest } from './lists.js';
import { SEED_MARKS } from './marks.js';
import { pack } from './pack.js';
import { reachedWhen } from './reached.js';
import type { Step } from './steps.js';
import { after, moments, NONE, stateWith, type Marks } from './story.fixtures.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const guide = need(catalogue.itemGuide, 'no item guide');
const isMet = (when: Condition, state: GameState): boolean =>
    evaluate(when, state, createEvaluationContext(catalogue, state)) === 'met';
const idOf = (name: string): string =>
    need(catalogue.items.find(item => item.label === name)?.id, name);
const entryOf = (name: string) =>
    need(
        guide.find(e => e.title === name),
        name,
    );
/** The things drawn in Items: what a tap can open at all. */
const drawn = (state: GameState): string[] =>
    catalogue.inventoryLayouts.flatMap(layout =>
        layout.kind === 'slotGrid'
            ? layoutSlotViews(layout, state, createEvaluationContext(catalogue, state)).map(
                  ({ id }) => id,
              )
            : [],
    );
/** What a tap on a thing they hold tells, through the slot it is tapped in. */
function rowsOf(name: string, before: GameState): string[] {
    const state = { ...before, inventory: [idOf(name)] };
    expect(drawn(state)).toContain(idOf(name));
    return (entryOf(name).rows ?? [])
        .filter(r => r.revealWhen === undefined || isMet(r.revealWhen, state))
        .map(r => `${r.label}: ${r.detail}`);
}
const pinsOf = (name: string, state: GameState): string[] =>
    (entryOf(name).pins ?? []).flatMap(p => (p.when && isMet(p.when, state) ? [p.pinId] : []));

/** As they come to a step, somewhere that has no keeper. */
const at = (step: Step['id'], place = 'world'): GameState => ({
    ...stateWith(
        need(
            moments().find(m => m.step.id === step),
            step,
        ).marks,
    ),
    locationId: place,
});

describe('what a tap on a thing says', () => {
    it('MANA-72: everything Items may show says what it does and how one comes by it, naming no place', () => {
        expect(guide.map(({ item }) => item).sort()).toEqual(
            catalogue.items.map(({ id }) => id).sort(),
        );
        const places = GAZETTEER.map(({ name }) => name);
        for (const { title, summary, where } of guide) {
            expect(summary, title).toMatch(/^[A-Z].*\.$/);
            expect(where, title).toMatch(/^[A-Z].*\.$/);
            expect(
                places.filter(place => `${summary ?? ''} ${where ?? ''}`.includes(place)),
                title,
            ).toEqual([]);
        }
    });

    it.each([
        ['Candy', 'Gives one of you 100 HP back.', 'In shops and from enemies.'],
        ['Magic Rope', /out of a cave/, 'In a chest, and there is only one.'],
        [
            'Flower Suit',
            'Defense 115, against magic 57. Guards against sleep and poison. For the Girl.',
            'In shops.',
        ],
        [
            'Quilted Hood',
            'Defense 26, against magic 26. Adds 5 to agility. For the Girl and Sprite.',
            /shops and from/,
        ],
        ['Power Wrist', /Adds 5 to strength.*All three can wear it/, /shops and from/],
        ['Ruby Armet', /For the Girl/, /found nothing on the cartridge/],
        ['Griffin Claws', 'Glove, level 7. Attack 38. A blow can poison it.', /^Forged from/],
        ['Chakra Hand', /Adds 1 to intelligence and 1 to wisdom/, /^Forged/],
        ['Watt’s Axe', 'Axe, level 1. Attack 4.', 'A smith sells it, once.'],
        ['Whip', /level 1/, 'In a chest, and there is only one.'],
        ['Mana Sword', /level 9/, /Girl and the Sprite turn his sword into it/],
        ['Cure Water', 'Gives back HP. Takes 2 MP.', 'Undine gives it to the Girl.'],
    ])('MANA-72: %s', (name, summary, where) => {
        const entry = entryOf(name);
        for (const [text, wanted] of [
            [entry.summary, summary],
            [entry.where, where],
        ] as const)
            if (typeof wanted === 'string') expect(text).toBe(wanted);
            else expect(text).toMatch(wanted);
    });

    it('MANA-73: a shop is told of once the story has led there, the last one first, and with its price', () => {
        expect(rowsOf('Medical Herb', at('step-sword'))).toEqual([]);
        /* he sells nothing while the village is on its feet, and again before they are sent away */
        expect(rowsOf('Medical Herb', at('step-pit'))).toEqual([]);
        const again = { ...stateWith(new Map([[0x10, 10]])), locationId: 'world' };
        expect(rowsOf('Medical Herb', again)).toEqual(['Potos Village: Shop, 10 GP']);
        /* the village has shut behind them by then, and no step names the cat's house: only there is it told of,
         * and the cat asks for twice as much */
        expect(rowsOf('Medical Herb', at('step-castle'))).toEqual([]);
        expect(rowsOf('Medical Herb', at('step-castle', 'nekos'))).toEqual(['Neko’s: Neko, 20 GP']);
        /* a title names the place from here on */
        const pandora = 'Pandora: Shop, 10 GP';
        expect(rowsOf('Medical Herb', at('step-earth'))).not.toContain(pandora);
        expect(rowsOf('Medical Herb', at('step-ruins'))).toContain(pandora);
        for (const step of ['step-smith', 'step-fortress'] as const)
            expect(rowsOf('Hair Ribbon', at(step)).join()).not.toContain('Kippo');
        expect(rowsOf('Chain Vest', at('step-castle', 'kippo'))).toEqual([
            'Kippo Village: Shop, 120 GP',
        ]);
    });

    it('MANA-73: no row names a place before they were there or a title on their screen does, at any step', () => {
        const walkthrough = need(catalogue.walkthrough, 'no walkthrough');
        const names = GAZETTEER.map(({ name }) => name);
        const says = (title: string, name: string): boolean =>
            names
                .filter(other => other !== name && other.includes(name))
                .reduce((text, other) => text.replaceAll(other, ''), title)
                .includes(name);
        /* as the steps go, each mark by itself, and a step done ahead of its turn */
        const all: Marks[] = [
            ...moments().map(({ marks }) => marks),
            ...moments().map(({ step }) => after(NONE, step)),
            ...Array.from({ length: 0x60 }, (_, mark) =>
                [1, 2, 3, 8, 15].map(value => new Map([[mark, value]])),
            ).flat(),
        ];
        let named = 0;
        for (const marks of all) {
            const state: GameState = { ...stateWith(marks), locationId: 'world' };
            const ctx = createEvaluationContext(catalogue, state);
            const reach = walkthroughReach(walkthrough, state, ctx);
            const steps = walkthrough.chapters.flatMap(c => c.steps);
            const drawn = steps.filter(s => reach.step(s.id) === 'met');
            const done = steps.filter(s => s.done && evaluate(s.done, state, ctx) === 'met');
            const may = new Set(
                GAZETTEER.filter(({ id, name }) => {
                    const been = reachedWhen(id);
                    return (
                        (been && evaluate(been, state, ctx) === 'met') ||
                        drawn.some(s => says(s.title, name)) ||
                        done.some(s => s.locationId === id)
                    );
                }).map(({ name }) => name),
            );
            for (const { title, rows } of guide)
                for (const { label, revealWhen } of rows ?? []) {
                    if (evaluate(need(revealWhen, title), state, ctx) !== 'met') continue;
                    named++;
                    expect(
                        may.has(label),
                        `${title}: ${label} at ${JSON.stringify([...marks])}`,
                    ).toBe(true);
                }
        }
        expect(named).toBeGreaterThan(1000);
    });

    it('MANA-73: a keeper who comes and goes is told of for as long, and not before the place sells it', () => {
        const wood = 'Haunted Forest: Neko, 20 GP';
        expect(rowsOf('Candy', at('step-forest', 'haunted-forest'))).toContain(wood);
        expect(rowsOf('Candy', at('step-witch', 'haunted-forest'))).not.toContain(wood);
        /* Pandora's second shop sells only from a later point of the story on */
        const second = 'Pandora: Shop, 280 GP';
        const pandora = (value: number): GameState => ({
            ...stateWith(new Map([[0x12, value]])),
            locationId: 'pandora',
        });
        expect(
            [8, 9, 14, 15].map(v => rowsOf('Cobra Bracelet', pandora(v)).includes(second)),
        ).toEqual([false, true, true, false]);
    });

    it('MANA-73, MANA-104: a cat they don’t know yet is a shop in Items as on the Map, and the mark shown is the one without his name', () => {
        /* in the wood before the first cat was ever seen: a place come to out of its turn */
        const inWood = (marks: Marks): GameState => ({
            ...stateWith(marks),
            locationId: 'haunted-forest',
        });
        const strangers = inWood(NONE);
        const friends = inWood(new Map([[0x11, 15]]));
        const ofWood = (rows: readonly string[]) => rows.filter(r => r.startsWith('Haunted'));
        expect(ofWood(rowsOf('Candy', strangers))).toEqual(['Haunted Forest: Shop, 20 GP']);
        expect(ofWood(rowsOf('Candy', friends))).toEqual(['Haunted Forest: Neko, 20 GP']);
        expect(pinsOf('Candy', strangers)).toContain('shop-28-471-unnamed');
        expect(pinsOf('Candy', strangers)).not.toContain('shop-28-471');
        expect(pinsOf('Candy', friends)).toContain('shop-28-471');
        expect(pinsOf('Candy', friends)).not.toContain('shop-28-471-unnamed');
    });

    it('MANA-73: what only enemies leave, and the sword at its last, has no shop to show', () => {
        const last = at('step-fortress');
        for (const name of ['Griffin Helm', 'Ruby Armet', 'Mana Sword'])
            expect([rowsOf(name, last), pinsOf(name, last)], name).toEqual([[], []]);
    });

    it('MANA-74: “Show on map” opens the keeper the story came to last, and a weapon’s the smith', () => {
        expect(pinsOf('Medical Herb', at('step-sword'))).toEqual([]);
        expect(pinsOf('Medical Herb', at('step-ruins'))).toEqual([
            'shop-308-478',
            'shop-293-772',
            'shop-261-219',
        ]);
        expect(pinsOf('Rusty Sword', at('step-navel'))).toEqual([]);
        expect(pinsOf('Rusty Sword', at('step-forest'))).toEqual(['smith-294-432']);
        /* the last form a smith can make has no smith to show */
        for (const name of ['Dragon Buster', 'Doom Axe'])
            expect([rowsOf(name, at('step-forest')), pinsOf(name, at('step-forest'))]).toEqual([
                [],
                [],
            ]);
        expect(pinsOf('Gigas Axe', at('step-forest'))).toEqual(['smith-294-432']);
        expect(rowsOf('Rusty Sword', at('step-forest'))).toEqual([
            'Dwarf Village: The smith forges it further',
        ]);
    });

    it.each([
        ['step-upper', 'shop-52-572', 'smith-55-573'],
        ['step-southtown', 'shop-126-779', 'smith-126-888'],
    ] as const)(
        'MANA-74: at %s, whose title names a place, nobody there is offered before they get there',
        (step, shop, smith) => {
            const now = at(step);
            for (const name of ['Medical Herb', 'Rusty Sword', 'Candy', 'Chocolate']) {
                expect(pinsOf(name, now).length, name).toBeGreaterThan(0);
                expect(pinsOf(name, now), name).not.toContain(shop);
                expect(pinsOf(name, now), name).not.toContain(smith);
            }
        },
    );

    it('MANA-75: a keeper’s mark on the Map and the row in Items go by the same marks, but where a place has shut', () => {
        const apart = new Set<string>();
        for (const keeper of KEEPERS) {
            const { map, event } = keeper;
            const id = `shop-${map}-${event}`;
            const { isOpen } = need(
                STANDS.find(stand => stand.id === id),
                id,
            );
            /* a cat has two, of which one is hidden: by his name, and as a shop until they know him */
            const rows = guide
                .flatMap(e => e.pins ?? [])
                .filter(pin => [id, unnamedId(id)].includes(pin.pinId));
            const { locationId } = need(rows[0], id);
            const marks = (keeper.open ?? []).map(({ mark }) => mark);
            for (const mark of new Set(marks))
                for (let value = 0; value < 16; value++) {
                    const state = {
                        ...stateWith(new Map([[mark, value]])),
                        locationId: need(locationId, id),
                    };
                    const isMarked = isOpen === undefined || isMet(isOpen, state);
                    if (rows.some(row => isMet(need(row.when, id), state)) !== isMarked)
                        apart.add(`${id} at ${value}`);
                }
        }
        expect([...apart]).toEqual([11, 12, 13, 14, 15].map(v => `shop-257-768 at ${v}`));
    });

    it('MANA-75: what one sells can be read by whoever is there, and from afar once the story has led there', () => {
        const told = (id: string, state: GameState): boolean =>
            isMet(
                need(
                    STANDS.find(stand => stand.id === id),
                    id,
                ).told,
                state,
            );
        expect(told('shop-261-219', at('step-sword', 'pandora'))).toBe(true);
        for (const id of ['shop-261-219', 'inn-262-220'])
            expect([at('step-castle'), at('step-navel')].map(state => told(id, state))).toEqual([
                false,
                true,
            ]);
        expect(told('cannon-159-206', at('step-sword', 'potos-field'))).toBe(true);
    });

    it('MANA-75: nothing named on a keeper’s card is kept back from whoever may read it', () => {
        for (const { id, map, context, told } of STANDS) {
            const { place } = need(partOf(map), id);
            /* in the place on the first evening while the keeper is there, with nothing bought, as the app draws it
             * with the fewest names */
            const open = KEEPERS.find(k => k.map === map && id === `shop-${map}-${k.event}`)
                ?.open?.[0];
            const marks = new Map(open ? [[open.mark, open.least]] : []);
            const state = {
                ...stateWith(marks),
                locationId: place,
                inventory: [],
                counters: { money: 50 },
            };
            expect(isMet(told, state), id).toBe(true);
            const kept = unseenNames({
                catalogue,
                state,
                ctx: createEvaluationContext(catalogue, state),
                level: 'found',
                isRevealed: () => false,
                unvisitedAreas: GAZETTEER.filter(one => one.id !== place).map(one => one.name),
            });
            expect(
                kept.filter(name => context.includes(name)),
                id,
            ).toEqual([]);
        }
        /* and from afar such a name still waits */
        const far = at('step-sword');
        const hair = need(
            catalogue.items.find(({ label }) => label === 'Hair Ribbon')?.revealWhen,
            '',
        );
        expect([far, at('step-navel')].map(state => isMet(hair, state))).toEqual([false, true]);
    });

    it.each([
        ['the Lost Continent’s cat', 'lost-continent', 0x41, [0, 2, 3, 4, 5], [3, 4]],
        ['Pandora’s second shop', 'pandora', 0x12, [0, 8, 9, 14, 15], [9, 14]],
        ['Tasnica’s shop', 'tasnica', 0x3c, [0, 3, 4, 14, 15], [4, 14]],
    ])('MANA-75: %s names what it sells only while there', (_, place, mark, values, whileThere) => {
        const wares = need(
            STANDS.find(
                ({ map, isOpen, what }) =>
                    what === 'shop' &&
                    partOf(map)?.place === place &&
                    isOpen !== undefined &&
                    isMet(isOpen, stateWith(new Map([[mark, need(whileThere[0], '')]]))) &&
                    !isMet(isOpen, stateWith()),
            ),
            place,
        ).context;
        /* sold by nobody else in the place, so nothing but this keeper names it there */
        const alone = catalogue.items.filter(({ label, id }) => {
            const pins = guide.find(e => e.item === id)?.pins ?? [];
            const here = pins.filter(pin => pin.locationId === place);
            /* a cat counts once, by his name or without */
            const keepers = here.filter(
                ({ pinId }) => !here.some(other => pinId === unnamedId(other.pinId)),
            );
            return wares.includes(`${label} (`) && keepers.length === 1;
        });
        expect(alone.length, place).toBeGreaterThan(0);
        for (const { label, revealWhen } of alone)
            expect(
                values.filter(value =>
                    isMet(need(revealWhen, label), {
                        ...stateWith(new Map([[mark, value]])),
                        locationId: place,
                    }),
                ),
                label,
            ).toEqual(whileThere);
    });

    it('MANA-75: what is sold in Kakkara is told from afar only once the ship has set them down', () => {
        for (const id of ['shop-89-777', 'smith-89-700']) {
            const { told } = need(
                STANDS.find(stand => stand.id === id),
                id,
            );
            const from = Array.from({ length: 16 }, (_, v) => v).filter(value =>
                isMet(told, { ...stateWith(new Map([[0x28, value]])), locationId: 'sandship' }),
            );
            expect(from, id).toEqual([14, 15]);
        }
    });

    it.each([
        ['Black Whip', ['Whip', 'Black Whip'], ['Backhand Whip', 'Spear', 'Javelin']],
        ['Pole Dart', ['Pole Dart', 'Javelin'], ['Light Trident', 'Whip']],
        ['Sprite’s Spear', ['Spear', 'Heavy Spear'], ['Partisan', 'Boomerang']],
    ])(
        'MANA-72: with a %s in hand the forms before it and its kind stay named',
        (one, known, not) => {
            const state = { ...at('step-sword'), inventory: [idOf(one)], counters: { money: 50 } };
            const kept = unseenNames({
                catalogue,
                state,
                ctx: createEvaluationContext(catalogue, state),
                level: 'found',
                isRevealed: () => false,
                unvisitedAreas: [],
            });
            expect(known.filter(name => kept.includes(name))).toEqual([]);
            expect(not.filter(name => !kept.includes(name))).toEqual([]);
        },
    );

    it('MANA-73: nobody is said to sell a thing later on', () => {
        for (const { context } of STANDS) expect(context).not.toMatch(/\blater\b|\bsoon\b/i);
    });
});

describe('the lists a number opens', () => {
    const listOf = (id: string) =>
        need(
            catalogue.collectibles.find(set => set.id === id),
            id,
        );
    const ticked = (id: string, state: GameState): string[] =>
        need(listOf(id).entries, id)
            .filter(e => e.when === undefined || isMet(e.when, state))
            .filter(e => e.collectedBy && isMet(e.collectedBy, state))
            .map(e => e.name);
    const markOf = (marks: Marks) => (mark: number) => marks.get(mark) ?? 0;

    it('MANA-76: the number says as many as the list ticks, at every step and for every chest', () => {
        const all: Marks[] = [
            ...moments().map(({ marks }) => marks),
            ...CHESTS.flatMap(({ opened }) =>
                [0, 1, 2, 3, 15].map(value => new Map([[opened.mark, value]])),
            ),
            ...SEED_MARKS.flatMap(mark => [0, 1, 2, 14, 15].map(value => new Map([[mark, value]]))),
        ];
        for (const marks of all) {
            const state = stateWith(marks);
            expect(ticked('mana-seeds', state)).toHaveLength(seedsAtRest(markOf(marks)));
            expect(ticked('chests', state)).toHaveLength(chestsOpened(markOf(marks)));
        }
        const end = stateWith(new Map(CHESTS.map(({ opened }) => [opened.mark, opened.least])));
        expect(ticked('chests', end)).toHaveLength(12);
    });

    it('MANA-76: each number opens its list', () => {
        for (const set of catalogue.collectibles) {
            const counter = need(
                catalogue.counters.find(({ id }) => id === set.counter),
                set.id,
            );
            expect(counter.opens).toEqual({ checklist: set.id });
        }
        expect(catalogue.collectibles.map(({ entries }) => entries?.length)).toEqual([7, 12]);
    });

    it('MANA-77: a chest is named once the story has led to it, and one that has shut leaves the list', () => {
        const named = (state: GameState): string[] =>
            need(listOf('chests').entries, 'none')
                .filter(e => e.when === undefined || isMet(e.when, state))
                .filter(e => isMet(need(e.revealWhen, e.id), state))
                .map(e => `${e.locationName ?? ''}: ${e.name}`);
        expect(named(at('step-sword'))).toEqual([]);
        expect(named(at('step-pit'))).toEqual(['Potos Village: Houses 1']);
        const cellars = 'Empire Castle: Cellars 1';
        expect(named(at('step-cellars')).some(name => name.endsWith('Cellars 1'))).toBe(true);
        const gone = stateWith(new Map([[0xdd, 2]]));
        expect(named({ ...gone, locationId: 'empire-castle' })).not.toContain(cellars);
        expect(ticked('chests', gone)).toEqual([]);
    });
});

it('MANA-73: each keeper is told of from afar at some point of the story, but where nothing names the place', () => {
    const never = KEEPERS.filter(keeper => {
        const id = `shop-${keeper.map}-${keeper.event}`;
        const { when } = need(
            guide.flatMap(e => e.pins ?? []).find(pin => pin.pinId === id),
            id,
        );
        /* a step's marks, and with them each value at which the keeper is there */
        const stays = (keeper.open ?? []).flatMap(({ mark, least, most }) => [
            [mark, least] as const,
            [mark, most] as const,
        ]);
        /* and the mark by which they have come there, which no step is over by */
        const { since } = keeper;
        const come = typeof since === 'object' && since ? [[since.mark, since.least] as const] : [];
        return !moments().some(({ marks: before }) => {
            const marks = new Map([...before, ...come]);
            return [marks, ...stays.map(one => new Map([...marks, one]))].some(all =>
                isMet(need(when, id), { ...stateWith(all), locationId: 'world' }),
            );
        });
    });
    /* no mark of the save tells of these, or only a title before they get there: there is what they see while there */
    expect(never.map(({ map }) => partOf(map)?.place)).toEqual([
        'nekos',
        'kippo',
        'haunted-forest',
        'todo',
        'frosty-forest',
        'mandala',
        'mountain-road',
    ]);
});

/* a copy of it in each of 185 things made the whole plugin twice as slow to load, near what the app allows */
it('says once when a keeper is told of, however many things they have', () => {
    const asked = (pack.catalogue.itemGuide ?? []).flatMap(({ rows = [], pins = [] }) => [
        ...rows.map(row => row.revealWhen),
        ...pins.map(pin => pin.when),
    ]);
    expect(asked.length).toBeGreaterThan(0);
    for (const when of asked) expect(JSON.stringify(when).length).toBeLessThan(200);
    expect(JSON.stringify(pack.catalogue).length).toBeLessThan(500_000);
});
