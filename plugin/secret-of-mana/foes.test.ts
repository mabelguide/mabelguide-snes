import {
    createEvaluationContext,
    evaluate,
    resolveNamedConditions,
    type Condition,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { foeKey } from './actor-keys.js';
import {
    CHANGES_ELEMENT,
    COMES_WITH,
    FIGHT_SET,
    BEFORE_THE_SPIRIT,
    fightBytes,
    FIGHTS,
    FOUGHT,
    TRICKS,
} from './boss-fights.js';
import { BEEN_THERE_BY, DOUBLES, HOMES, ONLY_DURING, TOLD_FOES } from './foe-places.js';
import { elementsIn, FOE_BYTES, OF_FOE, tipFor, wayToBeat, weakTo } from './foe-tips.js';
import { dropsOf, foeNotes, FOES_REFERENCE } from './foes.js';
import { madeUpCartridge, SOMEBODY } from './cartridge.fixtures.js';
import { GAZETTEER } from './gazetteer.js';
import { Maps } from './maps.js';
import { pack } from './pack.js';
import { PEOPLE, personName } from './people.js';
import { STEPS } from './steps.js';
import { after, moments, NONE, stateWith, type Marks } from './story.fixtures.js';

const catalogue = resolveNamedConditions(pack.catalogue);
const isSeen = (condition: Condition, place: string, marks: Marks): boolean => {
    const state = { ...stateWith(marks), locationId: place };
    return evaluate(condition, state, createEvaluationContext(catalogue, state)) === 'met';
};
const AT_FOE = 0xd01c00 + SOMEBODY.kind * FOE_BYTES;
const AT_DROP = 0xd03a50 + SOMEBODY.kind * 5;

/** The made-up cartridge with some bytes of its own. */
function withBytes(at: number, bytes: Readonly<Record<number, number>>): Cartridge {
    const rom = madeUpCartridge();
    for (const [offset, value] of Object.entries(bytes))
        rom[at - 0xc00000 + Number(offset)] = value;
    return new Cartridge(rom, hirom);
}

describe('the list of enemies', () => {
    const { actors } = foeNotes(new Maps(madeUpCartridge()));
    const facts = (kind: number) => need(actors[foeKey(kind)], `enemy ${kind}`);
    const everDone = STEPS.reduce(after, NONE);

    it('MANA-64: names an enemy in their place, and not in a place from before', () => {
        for (const [kind, places] of TOLD_FOES) {
            const { seenWhen, filters, where } = facts(kind);
            const seen = need(seenWhen, 'always there');
            expect(where).toHaveLength(1);
            expect(where?.[0]?.endsWith(', and later places'), `${kind}`).toBe(places.length > 1);
            expect(filters?.place).toEqual(places);
            if (DOUBLES.includes(kind)) continue;
            const late = ONLY_DURING.filter(one => one.foes.includes(kind)).map(o => o.place);
            for (const { id } of GAZETTEER)
                expect(isSeen(seen, id, NONE), `${kind} in ${id}`).toBe(
                    places.includes(id) && !late.includes(id),
                );
        }
    });

    it.each(ONLY_DURING)(
        'MANA-64: who comes to $place late is named there only while they stand there',
        ({ place, foes, during, past, isSprung }) => {
            const { mark, least, most } = during;
            const step = need(
                STEPS.find(({ id }) => id === past),
                `no step ${past}`,
            );
            const choice = need(
                FOES_REFERENCE.filters?.[0]?.choices.find(({ id }) => id === place),
                place,
            );
            const all = need(
                HOMES.find(home => home.place === place),
                place,
            ).foes;
            for (const kind of foes) {
                const seen = need(facts(kind).seenWhen, 'always there');
                const here = (value: number) => isSeen(seen, place, new Map([[mark, value]]));
                expect(here(least - 1), `${kind} too soon`).toBe(false);
                expect(here(least), `${kind}`).toBe(!isSprung);
                expect(here(most), `${kind}`).toBe(!isSprung);
                expect(isSeen(seen, 'nowhere', after(NONE, step)), `${kind} later`).toBe(true);
            }
            /* the place itself is offered no sooner, unless somebody else is met there */
            expect(isSeen(need(choice.revealWhen, 'always'), place, NONE)).toBe(
                all.length > foes.length,
            );
        },
    );

    it('MANA-66: whoever can stand near them is one they have met by then, so no mark shows a picture too soon', () => {
        for (const { place, foes } of HOMES)
            for (const kind of foes.filter(one => !DOUBLES.includes(one))) {
                const only = ONLY_DURING.find(
                    one => one.place === place && one.foes.includes(kind) && !one.isSprung,
                );
                const marks: Marks = only ? new Map([[only.during.mark, only.during.least]]) : NONE;
                const isSprung = ONLY_DURING.some(
                    one => one.isSprung && one.place === place && one.foes.includes(kind),
                );
                expect(
                    isSeen(need(facts(kind).seenWhen, 'always'), place, marks),
                    `${kind} in ${place}`,
                ).toBe(!isSprung);
            }
    });

    it('MANA-64: a castle at peace names nobody of it: Tasnica, until its king is safe', () => {
        const facing = facts(77).seenWhen;
        for (const value of [0, 2, 3, 5])
            expect(isSeen(need(facing, 'always'), 'tasnica', new Map([[0x3c, value]]))).toBe(false);
        expect(isSeen(need(facing, 'always'), 'tasnica', new Map([[0x3c, 6]]))).toBe(true);
    });

    it('MANA-64: the places go in the order the steps first lead to them', () => {
        const firstStep = ({ place, foes }: (typeof HOMES)[number]): number => {
            const late = ONLY_DURING.find(o => o.place === place && o.foes.length === foes.length);
            const by = late && !late.isSprung ? late.past : BEEN_THERE_BY[place];
            return STEPS.findIndex(step => (by ? step.id === by : step.place === place));
        };
        const order = HOMES.map(firstStep);
        expect(order.every(at => at >= 0)).toBe(true);
        expect(HOMES.map(({ place }) => place)).toEqual(
            HOMES.map((home, i) => ({ home, i }))
                .sort((a, b) => need(order[a.i], 'a') - need(order[b.i], 'b') || a.i - b.i)
                .map(({ home }) => home.place),
        );
    });

    it('MANA-64: once named, an enemy stays so, wherever they are', () => {
        /* of the last place the save says nothing to the end */
        const stays = [...TOLD_FOES].filter(([, all]) => all.some(p => p !== 'mana-fortress'));
        expect(stays.length).toBeGreaterThan(70);
        for (const [kind] of stays)
            expect(isSeen(need(facts(kind).seenWhen, 'always'), 'potos', everDone), `${kind}`).toBe(
                true,
            );
    });

    it('MANA-61: the doubles are named only after the fight with them', () => {
        const won = need(
            moments().find(({ step }) => step.id === 'step-sage'),
            'no such step',
        );
        for (const kind of DOUBLES) {
            const seen = need(facts(kind).seenWhen, 'always there');
            expect(isSeen(seen, 'sages-cave', won.marks)).toBe(false);
            expect(isSeen(seen, 'potos', after(won.marks, won.step))).toBe(true);
        }
    });

    it('MANA-64: can be kept to a place they have been to, and opens on where they are', () => {
        const places = need(FOES_REFERENCE.filters?.[0], 'no places');
        expect(places.startsOnHere).toBe(true);
        const only = places.choices.filter(({ id }) => !HOMES.some(({ place }) => place === id));
        expect(only.map(({ id }) => id)).toEqual(['potos', 'iron-ship', 'sprite-village']);
        const homes = places.choices.filter(choice => !only.includes(choice));
        expect(homes.map(({ id }) => id)).toEqual(HOMES.map(({ place }) => place));
        for (const { id, label, locationId, revealWhen } of homes) {
            expect(label).not.toBe(id);
            expect(locationId).toBe(id);
            const told = need(revealWhen, 'told from the start');
            expect(isSeen(told, 'nowhere', NONE)).toBe(false);
            const isLate = HOMES.some(
                ({ place, foes }) =>
                    place === id &&
                    ONLY_DURING.some(o => o.place === id && o.foes.length === foes.length),
            );
            expect(isSeen(told, id, NONE), id).toBe(!isLate);
        }
    });
});

describe('the bosses in the list', () => {
    const maps = new Maps(madeUpCartridge());
    const { actors } = foeNotes(maps);
    const facts = (kind: number) => need(actors[foeKey(kind)], `boss ${kind}`);
    /* whether the one is named while another is fought, or the same */
    const named = (kind: number, place: string, fought: number, marks: Marks = NONE) => {
        const state = {
            ...stateWith(marks),
            locationId: place,
            flagSets: { ...stateWith(marks).flagSets, [FIGHT_SET]: fightBytes([fought]) },
        };
        const seen = need(facts(kind).seenWhen, 'always there');
        return evaluate(seen, state, createEvaluationContext(catalogue, state)) === 'met';
    };

    it('MANA-92: are named from the first blow of the fight and for good, and not by being there', () => {
        expect(FIGHTS).toHaveLength(38);
        for (const { kind, place, past } of FIGHTS) {
            const seen = need(facts(kind).seenWhen, 'always there');
            const at = (value: number) => isSeen(seen, place, new Map([[past.mark, value]]));
            expect(at(past.least - 1), `${kind} before`).toBe(false);
            expect(at(past.least), `${kind} after`).toBe(true);
            expect(named(kind, place, kind), `${kind} in the fight`).toBe(true);
            /* and no fight names another */
            for (const other of FIGHTS.filter(one => one.kind !== kind))
                expect(named(kind, place, other.kind), `${kind} by ${other.kind}`).toBe(false);
        }
    });

    it('MANA-92: the one of the cellars isn’t named by the look at Northtown that puts his mark far up for a while', () => {
        const METAL_MANTIS = 99;
        const seen = need(facts(METAL_MANTIS).seenWhen, 'always there');
        const isNamed = [3, 4, 13, 14].map(value =>
            isSeen(seen, 'empire-castle', new Map([[0x34, value]])),
        );
        expect(isNamed).toEqual([false, true, true, false]);
    });

    it('MANA-92: who comes with one is named with them, and is no boss', () => {
        for (const { helper, bosses } of COMES_WITH) {
            const seen = need(facts(helper).seenWhen, 'always there');
            for (const { past, place } of FIGHTS.filter(({ kind }) => bosses.includes(kind)))
                expect(isSeen(seen, place, new Map([[past.mark, past.least]]))).toBe(true);
            expect(isSeen(seen, 'potos', NONE)).toBe(false);
            expect(facts(helper).filters?.kind).toBeUndefined();
        }
        const bosses = Object.values(actors).filter(one => one.filters?.kind?.includes('boss'));
        expect(bosses).toHaveLength(FIGHTS.length);
    });

    it('MANA-92: a place with a boss alone is offered once they are met, and every place is one of ours', () => {
        const choices = need(FOES_REFERENCE.filters?.[0], 'no places').choices;
        for (const [, places] of FOUGHT)
            for (const place of places) expect(choices.map(({ id }) => id)).toContain(place);
        const potos = need(
            choices.find(({ id }) => id === 'potos'),
            'no Potos',
        );
        expect(isSeen(need(potos.revealWhen, 'always'), 'potos', NONE)).toBe(false);
        expect(isSeen(need(potos.revealWhen, 'always'), 'potos', new Map([[0x10, 7]]))).toBe(true);
    });

    it('MANA-93: everybody of a fight has a tip, with their own way in it', () => {
        for (const [kind] of FOUGHT) expect(facts(kind).tip, `${kind}`).toBeTruthy();
        for (const [kind, trick] of TRICKS) expect(facts(kind).tip).toContain(trick);
    });

    it('MANA-93: one fought twice says of the first time alone that magic can’t be had yet', () => {
        const isSaid = (text: string) =>
            BEFORE_THE_SPIRIT.filter(kind => facts(kind).tip?.includes(text));
        expect(isSaid('when you first meet it')).toEqual([113, 122]);
        expect(isSaid('before this fight')).toEqual([87, 91, 92, 97, 126, 98]);
    });

    it('MANA-93: the one whose element changes is told to be weak to nothing', () => {
        const rom = madeUpCartridge();
        for (const kind of [CHANGES_ELEMENT, CHANGES_ELEMENT + 1])
            rom[0xd01c00 - 0xc00000 + kind * FOE_BYTES + OF_FOE.elements] = 8;
        const told = foeNotes(new Maps(rom)).actors;
        const changing = need(told[foeKey(CHANGES_ELEMENT)], 'nobody');
        expect(changing).not.toHaveProperty('weakTo');
        expect(changing).not.toHaveProperty('resists');
        expect(changing.filters).not.toHaveProperty('weak');
        expect(told[foeKey(CHANGES_ELEMENT + 1)]).toMatchObject({ weakTo: ['Water'] });
    });
});

describe('what an enemy is told to be', () => {
    it.each([
        [0b000001, ['Wind'], ['Earth']],
        [0b000010, ['Earth'], ['Wind']],
        [0b000100, ['Fire'], ['Water']],
        [0b001000, ['Water'], ['Fire']],
        [0b010000, ['Light'], ['Dark']],
        [0b100000, ['Dark'], ['Light']],
        [0b11000000, [], ['Moon', 'Wood']],
        [0b001001, ['Wind', 'Water'], ['Earth', 'Fire']],
    ])('MANA-64: elements %i are weak to %j and resist %j', (bits, weak, resists) => {
        expect(weakTo(bits)).toEqual(weak);
        expect(elementsIn(bits)).toEqual(resists);
    });

    it.each([
        /* magic alone: a blow goes by the element of the one struck */
        [{}, /hurts it twice as much\. It has no defense against magic/],
        [{ [OF_FOE.defence]: 0, [OF_FOE.magicDefence]: 5 }, /no defense against blows/],
        [{ [OF_FOE.elements]: 0 }, /Balloon, once you have it, holds it still/],
        [{ [OF_FOE.elements]: 0, [OF_FOE.guards + 1]: 1 }, /Sleep Flower, once you have it, puts/],
        [
            { [OF_FOE.elements]: 0, [OF_FOE.guards + 1]: 1, [OF_FOE.guards]: 0x10 },
            /Silence, once you have it, confuses/,
        ],
        [{ [OF_FOE.family]: 0x20 }, /drains HP works the wrong way round/],
    ])('MANA-64: a way to beat one with %j', (bytes, words) => {
        expect(tipFor(withBytes(AT_FOE, bytes), AT_FOE)).toMatch(words);
    });

    it('MANA-64: one that nothing tells apart is said to be so', () => {
        const rom = withBytes(AT_FOE, {
            [OF_FOE.elements]: 0,
            [OF_FOE.magicDefence]: 5,
            [OF_FOE.guards]: 0x90,
            [OF_FOE.guards + 1]: 1,
        });
        expect(wayToBeat(rom, AT_FOE)).toBeUndefined();
        expect(tipFor(rom, AT_FOE)).toMatch(/^Nothing hurts it more than the rest/);
    });

    it.each([
        [
            'always a chest, both things',
            [0x40, 0, 0x48, 0, 1],
            [
                ['A', 63 / 64],
                ['B’', 1 / 64],
            ],
        ],
        [
            'money in both',
            [0x20, 0, 0x08, 9, 8],
            [
                ['9 GP', 63 / 128],
                ['8 GP', 1 / 128],
            ],
        ],
        [
            'a thing, seldom money',
            [0x40, 0, 0xc8, 1, 8],
            [
                ['B’', 63 / 64],
                ['8 GP', 1 / 64],
            ],
        ],
        ['an orb', [0x40, 0, 0x40, 0x81, 1], [['An orb for the Sword', 1]]],
        ['never a chest', [0, 0, 0x48, 0, 1], undefined],
    ])('MANA-64: what it leaves: %s', (_, bytes, drops) => {
        expect(dropsOf(withBytes(AT_DROP, bytes), SOMEBODY.kind)).toEqual(
            /* the second thing of the made-up list is one that is worn, so its own card can name who leaves it */
            drops?.map(([item, chance]) => ({
                item,
                chance,
                ...(item === 'B’' ? { itemId: 'armor-1' } : {}),
            })),
        );
    });
});

describe('who may be called by name', () => {
    /* judged from what the steps tell: the step that must be over, for everybody whose name waits */
    const TOLD_AFTER: Readonly<Record<string, string>> = {
        Gnome: 'step-earth',
        Dryad: 'step-tree',
        Dyluck: 'step-castle',
        Elinee: 'step-witch',
        Elliott: 'the start',
        Geshtar: 'step-ship',
        Jehk: 'step-sage',
        Jema: 'step-palace',
        'King Truffle': 'step-matango',
        Krissie: 'step-southtown',
        Luka: 'step-palace',
        Lumina: 'step-light',
        Luna: 'step-moon',
        Mara: 'step-southtown',
        Meria: 'step-ship',
        Morie: 'step-ship',
        'One of the Scorpion Army': 'step-thieves',
        Phanna: 'step-castle',
        Rudolph: 'step-ice',
        'Sage Joch': 'step-sage',
        Salamando: 'step-stove',
        Santa: 'step-ice',
        'Scorpion leader': 'step-thieves',
        Sergo: 'step-ship',
        Shade: 'step-dark',
        Sylphid: 'step-wind',
        Thanatos: 'step-ruins',
        'The Emperor': 'step-invited',
        Timothy: 'the start',
        Undine: 'step-falls',
        Watts: 'step-smith',
    };

    it('MANA-62: at the start of a game nobody is but two boys of his own village', () => {
        const named = PEOPLE.filter(p => personName(p.kind, undefined, () => false) === p.name);
        expect(named.map(p => p.name)).toEqual(['Elliott', 'Timothy']);
    });

    it('MANA-62: each name is told from one step on, and from then on', () => {
        const told = PEOPLE.flatMap(({ kind, name }) => {
            if (name === undefined) return [];
            const knows = moments().map(({ marks }) =>
                personName(kind, undefined, ({ mark, least, most }) => {
                    const value = marks.get(mark) ?? 0;
                    return value >= least && value <= most;
                }),
            );
            const first = knows.indexOf(name);
            expect(first, `${name} is never told`).toBeGreaterThan(-1);
            expect(
                knows.slice(first).every(one => one === name),
                name,
            ).toBe(true);
            return [[name, first === 0 ? 'the start' : STEPS[first - 1]?.id] as const];
        });
        expect(Object.fromEntries(told)).toEqual(TOLD_AFTER);
    });
});
