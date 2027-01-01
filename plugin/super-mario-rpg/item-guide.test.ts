import {
    createEvaluationContext,
    evaluate,
    layoutSlotViews,
    namesMatcher,
    resolveNamedConditions,
    unseenNames,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { CHESTS } from './chest-numbers.js';
import { ITEM_GUIDE } from './item-guide.js';
import { LEVELS_AT, nextLevel } from './levels.js';
import { type Mark } from './marks.js';
import { pack } from './pack.js';
import { floorWith, PLACES } from './places.js';
import { reachedWhen } from './reached.js';
import { MAY_SAY, moments, stateWith } from './story.fixtures.js';
import { STANDS } from './shops.js';
import { STEPS, type Step } from './steps.js';
import { THING_NAMES } from './things.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const isMet = (when: Condition, state: GameState): boolean =>
    evaluate(when, state, createEvaluationContext(catalogue, state)) === 'met';
const guide = need(catalogue.itemGuide, 'no item guide');
/** The things drawn in Items, by name: what a tap can open at all. */
const drawn = (state: GameState): string[] =>
    catalogue.inventoryLayouts.flatMap(layout =>
        layout.kind === 'slotGrid'
            ? layoutSlotViews(layout, state, createEvaluationContext(catalogue, state)).map(({ id }) =>
                  need(catalogue.items.find(item => item.id === id)?.label, id),
              )
            : [],
    );
const idOf = (name: string): string => need(catalogue.items.find(item => item.label === name)?.id, name);
const entryOf = (name: string) =>
    need(
        guide.find(e => e.title === name),
        name,
    );
/** What a tap on a thing he holds tells, through the slot he taps. */
const rowsOf = (name: string, before: GameState): string[] => {
    const state = { ...before, inventory: [...(before.inventory ?? []), idOf(name)] };
    expect(drawn(state)).toContain(name);
    return (entryOf(name).rows ?? [])
        .filter(r => r.revealWhen === undefined || isMet(r.revealWhen, state))
        .map(r => `${r.label}: ${r.detail}`);
};
const pinsOf = (name: string, state: GameState): string[] =>
    (entryOf(name).pins ?? []).flatMap(p => (p.when && isMet(p.when, state) ? [p.pinId] : []));

const CHEST_BYTES = 32;
/** As he comes to a step, every chest closed but these. */
function at(step: Step['id'], more: readonly Mark[] = [], open: readonly string[] = []): GameState {
    const { marks } = need(
        moments().find(m => m.step.id === step),
        step,
    );
    const chests = new Array<number>(CHEST_BYTES).fill(0xff);
    for (const [pin, , set, index, mask] of CHESTS)
        if (set === 'chestsFull' && open.includes(pin)) chests[index] = need(chests[index], pin) & ~mask;
    const state = stateWith([...marks, ...more]);
    return { ...state, flagSets: { ...state.flagSets, chestsFull: chests } };
}

describe('where another is to be had', () => {
    it('SMRPG-37: only a thing he holds is there to be tapped, so a lone one left in a chest is told by the Map alone', () => {
        const state = at('step-hill');
        expect(rowsOf('Zoom Shoes', state)).toEqual(['Booster Tower: A chest you left closed']);
        expect(drawn(state)).toEqual([]);
        expect(drawn({ ...state, inventory: [idOf('Mushroom')] })).toEqual(['Mushroom']);
    });

    it('SMRPG-37: README’s count of the things whose place only he who has them could look up', () => {
        /* an enemy leaves it too, or he can have some before he goes for these */
        const MORE = ['Yoshi Cookie', 'Cricket Jam', 'Big Boo Flag', 'DryBonesFlag', 'Greaper Flag'];
        const lone = ITEM_GUIDE.filter(
            ({ title, where, pins = [] }) =>
                pins.length === 1 &&
                !pins[0]?.pinId.startsWith('shop-') &&
                !where?.includes('enemies') &&
                !MORE.includes(title),
        );
        /* and the pie, had of a shopkeeper for a coin */
        expect(lone.length + 1).toBe(25);
    });

    it('SMRPG-38: “Show on map” opens what is there once before a shop, and the newest shop first', () => {
        const mid = pinsOf('Mid Mushroom', at('step-star-hill'));
        const kinds = mid.map(pin => pin.split('-')[0]);
        expect(kinds).toContain('shop');
        expect(kinds.lastIndexOf('chest')).toBeLessThan(kinds.indexOf('shop'));
        expect(pinsOf('Pick Me Up', at('step-maze'))).toEqual(['shop-87-525', 'shop-47-338']);
    });

    it('SMRPG-41: a keeper’s mark on the Map and his row in Items go by the same marks', () => {
        const opensAt = (id: string, state: GameState): boolean => {
            const { isOpen } = need(
                STANDS.find(stand => stand.id === id),
                id,
            );
            return isOpen === undefined || isMet(isOpen, state);
        };
        expect(opensAt('shop-310-1173', at('step-shed'))).toBe(false);
        expect(opensAt('shop-310-1173', at('step-true-elder'))).toBe(true);
        expect(rowsOf('Troopa Shell', at('step-shed'))).toEqual([]);
        expect(rowsOf('Troopa Shell', at('step-true-elder'))).toContain('Seaside Town: Weapon shop');
        for (const { context } of STANDS) expect(context).not.toMatch(/\blater\b.*\bBeetle/i);
    });

    it('SMRPG-41: a shop’s card names nothing the app keeps back, with nothing bought', () => {
        let looked = 0;
        const kept = new Set<string>();
        for (const { marks } of moments()) {
            const state = stateWith(marks);
            const ctx = createEvaluationContext(catalogue, state);
            const unvisited = PLACES.filter(({ id }) => {
                const reached = reachedWhen(id);
                return !reached || !isMet(reached, state);
            });
            for (const level of ['left', 'found'] as const)
                for (const { id, room, label, context } of STANDS) {
                    looked++;
                    const here = need(floorWith(room), id).place.id;
                    const names = unseenNames({
                        catalogue,
                        state,
                        ctx,
                        level,
                        isRevealed: () => false,
                        unvisitedAreas: unvisited.filter(place => place.id !== here).map(({ name }) => name),
                    });
                    if (namesMatcher(names)(`${label}. ${context}`)) kept.add(id);
                }
        }
        expect(looked).toBeGreaterThan(3000);
        expect([...kept]).toEqual([]);
    });

    it('SMRPG-38: a shop is named once the story has led him there, and is the thing’s mark on the Map', () => {
        expect(rowsOf('Pick Me Up', at('step-chancellor'))).toEqual([]);
        expect(pinsOf('Pick Me Up', at('step-chancellor'))).toEqual([]);
        expect(rowsOf('Pick Me Up', at('step-robbed'))).toEqual(['Mushroom Kingdom: Item shop']);
        expect(pinsOf('Pick Me Up', at('step-robbed'))).toEqual(['shop-47-338']);
        expect(rowsOf('Pick Me Up', at('step-maze'))).toEqual([
            'Rose Town: Item shop',
            'Mushroom Kingdom: Item shop',
        ]);
    });

    it('SMRPG-38: a keeper who is only there for a while is told of for as long', () => {
        const strange = 'Seaside Town: Item shop';
        expect(rowsOf('Bad Mushroom', at('step-elder'))).toEqual([]);
        expect(rowsOf('Bad Mushroom', at('step-dive'))).toEqual([strange]);
        /* they are gone as soon as the way to the beach is */
        expect(rowsOf('Bad Mushroom', at('step-beach', ['7086.1']))).toEqual([]);
    });

    it('SMRPG-38: what a card of the pond’s songs brings is told of with the card', () => {
        const bar = 'Tadpole Pond: Juice bar';
        expect(rowsOf('FroggieDrink', at('step-maze'))).toEqual([bar]);
        expect(rowsOf('Elixir', at('step-maze'))).toEqual([]);
        expect(rowsOf('Elixir', at('step-maze', ['7051.4']))).toEqual([bar]);
        expect(rowsOf('Megalixir', at('step-maze', ['7051.4']))).toEqual([]);
        expect(rowsOf('Megalixir', at('step-maze', ['7054.5']))).toEqual([bar]);
    });

    it('SMRPG-38: what is sold once isn’t told of after', () => {
        expect(rowsOf('Lucky Jewel', at('step-cart'))).toEqual([]);
        expect(rowsOf('Lucky Jewel', at('step-door'))).toEqual(['Moleville: Sold once, for 100 coins']);
        expect(rowsOf('Lucky Jewel', at('step-door', ['7088.1']))).toEqual([]);
        expect(rowsOf('Mystery Egg', at('step-beach'))).toEqual([]);
        expect(rowsOf('Mystery Egg', at('step-shed'))).toEqual(['Moleville: Sold once, for 200 coins']);
        expect(rowsOf('Frying Pan', at('step-shed'))).toEqual([]);
    });

    it('SMRPG-38: a chest left closed is told of once he is through its place, and never once opened', () => {
        const shoes = 'Zoom Shoes';
        expect(rowsOf(shoes, at('step-tower'))).toEqual([]);
        expect(rowsOf(shoes, at('step-hill'))).toEqual(['Booster Tower: A chest you left closed']);
        expect(pinsOf(shoes, at('step-hill'))).toEqual(['chest-48-0']);
        expect(rowsOf(shoes, at('step-hill', [], ['chest-48-0']))).toEqual([]);
        expect(pinsOf(shoes, at('step-hill', [], ['chest-48-0']))).toEqual([]);
    });

    it('SMRPG-38: a hidden chest is told of by its place alone, and has the story’s mark or its own', () => {
        const hidden = 'Booster Tower: A hidden chest you haven’t found';
        expect(rowsOf('Goodie Bag', at('step-tower'))).toEqual([]);
        expect(rowsOf('Goodie Bag', at('step-hill'))).toEqual([hidden]);
        /* 8, 2 of the story's marks */
        expect(rowsOf('Goodie Bag', at('step-hill', ['7048.1']))).toEqual([]);
    });

    it('SMRPG-38: a side quest that gives it is told of with the quest, until it is done or lost', () => {
        const pin = 'Mushroom Kingdom: Side quest: Look into the castle’s guest room';
        expect(rowsOf('Wake Up Pin', at('step-thief'))).toEqual([]);
        expect(rowsOf('Wake Up Pin', at('step-siege'))).toEqual([pin]);
        expect(pinsOf('Wake Up Pin', at('step-siege'))).toEqual(['side-guest-room']);
        expect(rowsOf('Wake Up Pin', at('step-siege', ['7083.0']))).toEqual([]);
        expect(rowsOf('Wake Up Pin', at('step-advice'))).toEqual([]);
    });

    it('SMRPG-38: what is had once is told of for as long as it can be had', () => {
        const masher = 'Booster Tower: The chest above the seesaw, once the seesaw throws you up to it';
        expect(rowsOf('Masher', at('step-tower'))).toEqual([]);
        expect(rowsOf('Masher', at('step-hill'))).toEqual([masher]);
        expect(rowsOf('Masher', at('step-hill', ['7048.0']))).toEqual([]);
        const prize = 'Bowser’s Keep, Farther In: A prize for each way through the six doors';
        expect(rowsOf('Star Gun', at('step-bus'))).toEqual([]);
        expect(rowsOf('Star Gun', at('step-doors'))).toEqual([prize]);
        /* the doors open anew whenever he comes back, and each prize is had once */
        expect(rowsOf('Star Gun', at('step-clerk'))).toEqual([prize]);
        expect(rowsOf('Star Gun', at('step-clerk', ['7080.3']))).toEqual([]);
        expect(rowsOf('Cricket Pie', at('step-siege'))).toEqual([]);
        expect(rowsOf('Cricket Pie', at('step-advice'))).toHaveLength(1);
        expect(rowsOf('Cricket Jam', at('step-pipe'))).toEqual([]);
        expect(rowsOf('Cricket Jam', at('step-landlady'))).toHaveLength(1);
        /* what a quest is about, and not its prize */
        expect(pinsOf('Greaper Flag', at('step-cliff'))).toEqual(['side-three-flags']);
    });

    it('SMRPG-37: every thing says how one comes by it, in a line that names no place', () => {
        expect(guide.map(e => e.item)).toEqual(catalogue.items.map(({ id }) => id));
        const places = new Set(ITEM_GUIDE.flatMap(({ rows = [] }) => rows.map(({ label }) => label)));
        expect(places.size).toBeGreaterThan(10);
        for (const { where, title } of guide) {
            expect(where, title).toMatch(/^[A-Z].*\.$/);
            expect([...places].filter(place => where?.includes(place)), title).toEqual([]);
            expect(where, title).not.toMatch(/\b(?:Mallow|Geno|Toadstool|Bowser|Booster|Smithy|Croco)\b/);
        }
    });

    it('SMRPG-38: no row names anybody, or a place, before he may know it', () => {
        const order = STEPS.map(({ id }) => id);
        const steps = moments();
        const bag = catalogue.items.map(({ id }) => id);
        expect(steps.length).toBe(order.length);
        const slips = steps.flatMap(({ step, marks }) => {
            const state = { ...stateWith(marks), inventory: bag };
            return [...THING_NAMES.values()].flatMap(name =>
                rowsOf(name, state).flatMap(row =>
                    MAY_SAY.filter(
                        ([word, may]) =>
                            word.test(row) &&
                            (may === null || order.indexOf(step.id) < order.indexOf(may)),
                    ).map(([word]) => `${step.id}: ${row} (${word.source})`),
                ),
            );
        });
        expect([...new Set(slips)]).toEqual([]);
    });
});

describe('the hidden chests', () => {
    const list = need(
        catalogue.collectibles.find(({ id }) => id === 'hidden-chests'),
        'no list of them',
    );
    const entries = need(list.entries, 'no rows');
    const told = (state: GameState): string[] =>
        entries.filter(e => e.revealWhen && isMet(e.revealWhen, state)).map(e => `${e.locationName}: ${e.name}`);

    it('SMRPG-39: each is told by its room once he is through the place, with its mark on the Map', () => {
        expect(told(at('step-thief'))).toEqual([]);
        expect(told(at('step-siege'))).toEqual(['Bandit’s Way: The Two Mounds']);
        expect(told(at('step-mines'))).toContain('Forest Maze: Under the Seven Stumps (3)');
        for (const { pinId, locationId } of entries) {
            expect(pinId).toMatch(/^(?:chest|hidden)-\d+-\d+$/);
            expect(locationId).toBeTruthy();
        }
        expect(new Set(entries.map(e => `${e.locationName} ${e.name}`)).size).toBe(entries.length);
    });

    it('SMRPG-39: those of a place he can walk past wait for its own mark, whatever the story says', () => {
        const ofVault = (state: GameState): number => told(state).filter(row => /^(?:Pipe Vault|Yo’ster Isle): /.test(row)).length;
        expect([ofVault(at('step-forge')), ofVault(at('step-forge', ['706E.5']))]).toEqual([0, 3]);
    });

    it('SMRPG-39: one is ticked by what its own opening changes', () => {
        const done = (state: GameState): string[] =>
            entries.filter(e => e.collectedBy && isMet(e.collectedBy, state)).map(({ id }) => id);
        expect(done(at('step-siege'))).toEqual([]);
        expect(done(at('step-siege', [], ['chest-207-9']))).toEqual(['chest-207-9']);
        expect(done(at('step-mines', ['708D.0']))).toEqual(['hidden-224-2']);
    });

    it('SMRPG-39: every list is opened by a count that Items draws', () => {
        const drawn = new Set(catalogue.inventoryLayouts.flatMap(l => (l.kind === 'counters' ? l.counters : [])));
        expect(catalogue.collectibles.length).toBeGreaterThan(2);
        for (const { id, counter } of catalogue.collectibles) expect(drawn.has(counter ?? 'none'), id).toBe(true);
    });

    it('SMRPG-39: the title says how many of them it has', () => {
        expect(list.title).toBe(`Hidden chests: ${entries.length} of the 39`);
    });
});

describe('the next level', () => {
    it('SMRPG-40: counts from what he was given in all, and ends at the last', () => {
        expect(nextLevel(1, 0)).toEqual({ toNext: 16, step: 16 });
        expect(nextLevel(2, 30)).toEqual({ toNext: 18, step: 32 });
        expect(nextLevel(29, 9_500)).toEqual({ toNext: 499, step: 684 });
        expect(nextLevel(30, 9_999)).toEqual({ toNext: 0 });
        expect(LEVELS_AT).toHaveLength(29);
    });

    it('SMRPG-40: is Mario’s, and named as the level the page already shows', () => {
        expect(catalogue.levelProgress).toEqual({
            level: 'member0_level',
            toNext: 'toNextLevel',
            step: 'levelStep',
        });
    });
});
