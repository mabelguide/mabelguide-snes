import {
    createEvaluationContext,
    evaluate,
    findPinIconAt,
    findRowPin,
    namesMatcher,
    resolveNamedConditions,
    unseenNames,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { madeUpCartridge } from './cartridge.fixtures.js';
import { CAST_BY_FIGURE } from './cast.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { happened } from './marks.js';
import { pack } from './pack.js';
import { PRESENTS_OPENED } from './presents.js';
import { pinsOf } from './room-pins.js';
import { FakeGame } from './running.fixtures.js';
import { STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';
import { NOTES_WRITTEN, THING_NOTES } from './thing-notes.js';
import { GIVERS, KEEPER_TIMES, KEEPERS, openedMark, PRESENTS } from './thing-places.js';
import { THING_NAMES } from './things.js';
import { atTimes } from './thing-reference.js';

/* What each thing does, where it is had and who has one: told only as far as he has been. */

const catalogue = resolveNamedConditions(pack.catalogue);
const things = need(
    catalogue.reference.find(s => s.id === 'things'),
    'no things',
);
const entry = (thing: number) =>
    need(
        things.entries.find(e => e.id === `about-${thing}`),
        `nothing of ${thing}`,
    );
const holds = (condition: Parameters<typeof evaluate>[0] | undefined, marks: readonly number[], held: readonly number[] = []) => {
    const state = { ...stateWith(marks), inventory: held.map(thing => `thing_${thing}`) };
    return condition !== undefined && evaluate(condition, state, createEvaluationContext(catalogue, state)) === 'met';
};
const placesTold = (thing: number, marks: readonly number[]): string[] =>
    (entry(thing).rows ?? [])
        .filter(row => row.label !== 'Only for' && holds(row.revealWhen, marks))
        .map(row => `${row.label}: ${row.detail}`);

const ONETT = 209;
const TWOSON = 210;
const COOKIE = 88;
const MEDAL = 54;
const SNOW: readonly string[] = ['Winters', 'Winters, Cave', 'Brick Road’s Dungeon', 'Rainy Circle Cave', 'Stonehenge Base'];
/* the marks of towns and caves he has been in, and the step after which a save has them */
const BEEN: ReadonlyArray<readonly [step: string, mark: number]> = [
    ['step-hill', ONETT],
    ['step-giant', 190],
    ['step-police', TWOSON],
    ['step-lilliput', 191],
    ['step-ghosts', 212],
    ['step-graves', 213],
    ['step-milky', 193],
    ['step-gem', 214],
    ['step-rainy', 192],
    ['step-cake', 216],
    ['step-sewer', 194],
    ['step-pink', 195],
    ['step-barf', 219],
    ['step-lumine', 196],
    ['step-lumine', 220],
    ['step-fire', 197],
];

describe('what a thing does', () => {
    it('EB-70: each has one note, by which its Inventory name opens it', () => {
        expect(things.entries).toHaveLength(THING_NAMES.length - 1);
        expect(NOTES_WRITTEN).toBe(THING_NOTES.size);
        for (const [i, { item, title, summary }] of things.entries.entries()) {
            expect(item).toBe(`thing_${i + 1}`);
            expect(title).toBe(THING_NAMES[i + 1]);
            expect(need(summary, title).length, title).toBeGreaterThan(8);
        }
        /* of money and of HP nothing is said by the cartridge's own numbers, but for the bands */
        expect(things.entries.filter(e => /\d/.test(e.summary ?? '')).map(e => e.title)).toEqual([]);
    });
});

describe('where a thing is had', () => {
    it('EB-71: is told a town at a time, as he gets there', () => {
        expect(placesTold(COOKIE, [])).toEqual([]);
        expect(placesTold(COOKIE, [ONETT])).toEqual(['Onett: Sold (Bakery)']);
        expect(placesTold(COOKIE, [ONETT, TWOSON])).toHaveLength(2);
        /* and a thing once he has one, or has been where it is had */
        expect([holds(entry(COOKIE).revealWhen, []), holds(entry(COOKIE).revealWhen, [], [COOKIE])]).toEqual([
            false,
            true,
        ]);
        expect(holds(entry(COOKIE).revealWhen, [ONETT])).toBe(true);
    });

    it('EB-71: what the story has to be far enough for waits for it', () => {
        /* the shack's key: the mayor gives it once the gang is beaten */
        expect(placesTold(170, [ONETT])).toEqual([]);
        expect(placesTold(170, [ONETT, 64])).toEqual(['Onett: From somebody (Town Hall, the mayor’s room)']);
    });

    it('EB-72: opens the Map on a present still shut, then on who gives or sells it', () => {
        const pinAt = (thing: number, marks: readonly number[]) => {
            const state = stateWith(marks);
            return findRowPin(entry(thing).pins, state, createEvaluationContext(catalogue, state))?.pinId;
        };
        const [burger] = [90];
        const inOnett = PRESENTS.filter(p => p.area === 'Onett').flatMap(p => p.presents.filter(([, t]) => t === burger));
        expect(inOnett.length).toBeGreaterThan(1);
        expect(pinAt(burger, [])).toBeUndefined();
        expect(pinAt(burger, [ONETT])).toBe(`present-${inOnett[0]?.[0]}`);
        const opened = inOnett.map(([present]) => openedMark(present));
        expect(pinAt(burger, [ONETT, ...opened.slice(0, 1)])).toBe(`present-${inOnett[1]?.[0]}`);
        expect(pinAt(burger, [ONETT, ...opened])).toBe('shop-33');
        /* somebody who has given theirs away has no more */
        const gives = need(GIVERS.find(g => g.thing === MEDAL), 'nobody gives it');
        const SHACK_OPEN = 108;
        expect(pinAt(MEDAL, [ONETT])).toBeUndefined();
        expect(pinAt(MEDAL, [ONETT, SHACK_OPEN])).toBe(`gives-${gives.id}`);
        expect(pinAt(MEDAL, [ONETT, SHACK_OPEN, need(gives.givenMark, 'no mark')])).toBeUndefined();
    });

    /* the steps through which he can get to some towns alone, by the one they begin and the one they end with */
    const ALONE: ReadonlyArray<readonly [from: string, to: string, towns: readonly string[]]> = [
        ['step-locker', 'step-machine', SNOW],
        ['step-ghosts', 'step-belch', ['Threed', 'Underground Passage', 'Grapefruit Falls', 'Cave by Grapefruit Falls', 'Saturn Valley', 'Saturn Valley, Cave', 'Belch’s Base']],
        ['step-trial', 'step-trial', ['Dalaam']],
        ['step-moon', 'step-moon', []],
        ['step-mind', 'step-mind', []],
        ['step-past', 'step-past', []],
    ];
    const areaOf = (pinId: string): string => {
        const [kind, number] = pinId.split('-');
        const n = Number(number);
        const area =
            kind === 'present'
                ? PRESENTS.find(p => p.presents.some(([present]) => present === n))?.area
                : (kind === 'shop' ? KEEPERS : GIVERS).find(k => k.id === n)?.area;
        return need(area, pinId);
    };
    /* each town's mark once its step is behind him, as a save has them all */
    const marksAt = (id: string): number[] => {
        const at = STEPS.findIndex(s => s.id === id);
        const been = BEEN.flatMap(([step, mark]) => (STEPS.findIndex(s => s.id === step) < at ? [mark] : []));
        return [...need(moments()[at], id).marks, ...been];
    };

    it('EB-72: at no point of the story opens the Map on a place he can’t get to', () => {
        const wrong: string[] = [];
        let opened = 0;
        for (const { id } of STEPS) {
            const state = stateWith(marksAt(id));
            const context = createEvaluationContext(catalogue, state);
            const at = STEPS.findIndex(s => s.id === id);
            const alone = ALONE.find(
                ([from, to]) => at >= STEPS.findIndex(s => s.id === from) && at <= STEPS.findIndex(s => s.id === to),
            );
            const hasFlown = at >= STEPS.findIndex(s => s.id === 'step-rainy');
            for (const { title, pins } of things.entries) {
                const pin = findRowPin(pins, state, context);
                if (!pin) continue;
                opened++;
                const area = areaOf(pin.pinId);
                const isNever = ['Magicant', 'Moonside', 'Cave of the Past', 'Sea of Eden'].includes(area);
                const isShut = alone ? !alone[2].includes(area) : SNOW.includes(area) && !hasFlown;
                if (isNever || isShut) wrong.push(`${id}: ${title} opens ${area}`);
            }
        }
        expect(wrong).toEqual([]);
        expect(opened).toBeGreaterThan(1000);
    });

    it('EB-72: nor in an order of their own: the monkeys’ caves done before the city of lights', () => {
        const [IN, OUT, MONKEYS] = [145, 75, 554];
        const opens = (...marks: number[]): number => {
            const state = stateWith(marks);
            const context = createEvaluationContext(catalogue, state);
            return things.entries.filter(({ pins }) => findRowPin(pins, state, context)).length;
        };
        const before = marksAt('step-alley').filter(mark => mark !== IN);
        expect(opens(...before, MONKEYS)).toBeGreaterThan(50);
        expect(opens(...before, MONKEYS, IN)).toBe(0);
        expect(opens(...before, MONKEYS, IN, OUT)).toBeGreaterThan(50);
    });

    it('EB-72: of several who sell it the one furthest along is opened, and none whose shop is shut', () => {
        const townAt = (step: string, thing: number): string | null => {
            const state = stateWith([...marksAt(step), ...PRESENTS.flatMap(p => p.presents.map(([n]) => openedMark(n)))]);
            const pin = findRowPin(entry(thing).pins, state, createEvaluationContext(catalogue, state));
            return pin ? areaOf(pin.pinId) : null;
        };
        const PIZZA = THING_NAMES.indexOf('Pizza');
        expect(PIZZA).toBeGreaterThan(0);
        const COLA = 106;
        expect([townAt('step-mine', COOKIE), townAt('step-trap', COOKIE)]).toEqual(['Threed', 'Threed']);
        expect([townAt('step-mine', COLA), townAt('step-store', COLA)]).toEqual(['Dusty Dunes Desert', 'Fourside']);
        expect(townAt('step-mine', PIZZA)).toBeNull();
        expect(townAt('step-locker', COLA)).toBeNull();
        /* the cap of the land in his mind, once that is behind him */
        const state = stateWith(marksAt('step-lacking'));
        expect(findRowPin(entry(74).pins, state, createEvaluationContext(catalogue, state))?.pinId).not.toBe('gives-1335');
        /* the shops of his own town close near the end */
        const onlyOnett = [ONETT];
        const shop = (marks: readonly number[]) => {
            const now = stateWith(marks);
            return findRowPin(entry(17).pins, now, createEvaluationContext(catalogue, now))?.pinId;
        };
        expect([shop([...onlyOnett, 805]), shop([...onlyOnett, 805, 632])]).toEqual(['shop-9', undefined]);
    });

    it('EB-83: a shop’s card can be read by whoever stands in the shop, with nothing bought', () => {
        const keepers = [
            ...KEEPERS.map(k => ({ ...k, times: KEEPER_TIMES.get(k.id) ?? {} })),
            ...GIVERS.filter(g => g.sells).map(g => ({ ...g, sells: [g.thing], times: g })),
        ];
        const nameOf = (thing: number): string => need(THING_NAMES[thing], `no thing ${thing}`);
        const inside = new Map(
            [...new Set(THING_NAMES)].map(name => {
                const isIn = namesMatcher([name]);
                return [name, new Set(THING_NAMES.filter(isIn))] as const;
            }),
        );
        const kept = new Set<string>();
        let looked = 0;
        /* as a save has the marks, and on the first visit, before a town’s own is made */
        for (const marks of STEPS.flatMap(({ id }, at) => [marksAt(id), need(moments()[at], id).marks]))
            for (const place of new Set(keepers.map(k => k.place))) {
                const state = { ...stateWith(marks), locationId: place };
                const ctx = createEvaluationContext(catalogue, state);
                const wares = keepers
                    .filter(k => k.place === place && atTimes(k.times).every(when => evaluate(when, state, ctx) === 'met'))
                    .flatMap(({ sells }) => sells.map(nameOf));
                looked += wares.length;
                for (const level of ['left', 'found'] as const)
                    for (const name of unseenNames({ catalogue, state, ctx, level, isRevealed: () => false, unvisitedAreas: [] }))
                        for (const ware of wares) if (inside.get(name)?.has(ware)) kept.add(`${name}: ${ware}`);
            }
        expect(looked).toBeGreaterThan(10_000);
        /* the app takes a short name inside a longer one for the short one's: each of these keeps its card back until
         * the short one is told of. Once the app tells them apart this list is empty */
        expect([...kept].sort()).toEqual([
            'Bomb: Super bomb',
            'Bottle rocket: Multi bottle rocket',
            'Diamond: Diamond band',
            'Fry pan: Chef’s fry pan',
            'Fry pan: Deluxe fry pan',
            'Fry pan: French fry pan',
            'Fry pan: Holy fry pan',
            'Fry pan: Thick fry pan',
            'Ribbon: Defense ribbon',
            'Ribbon: Red ribbon',
            'Rust promoter: Rust promoter DX',
            'Skip sandwich: Skip sandwich DX',
            'Slingshot: Bionic slingshot',
            'Yo-yo: Combat yo-yo',
            'Yo-yo: Trick yo-yo',
        ]);
    });

    it('EB-72: each of them is a place of the Map', () => {
        for (const { id, pins } of things.entries)
            for (const { pinId, locationId } of pins ?? []) {
                const [kind, number] = pinId.split('-');
                const n = Number(number);
                const at =
                    kind === 'present'
                        ? PRESENTS.find(p => p.presents.some(([present]) => present === n))
                        : kind === 'shop'
                          ? KEEPERS.find(k => k.id === n)
                          : GIVERS.find(g => g.id === n);
                expect(at?.place, `${id}: ${pinId}`).toBe(locationId);
            }
    });
});

describe('the presents', () => {
    const list = need(catalogue.collectibles[0], 'no list');

    it('EB-73: each ticks by its own mark, and says its town once he has been there', () => {
        const { entries = [] } = list;
        expect(entries.length).toBe(PRESENTS.reduce((sum, p) => sum + p.presents.length, 0));
        const first = need(entries[0], 'empty');
        expect([holds(first.collectedBy, []), holds(first.revealWhen, [])]).toEqual([false, false]);
        expect([holds(first.collectedBy, [800]), holds(first.revealWhen, [ONETT])]).toEqual([true, true]);
        expect(new Set(entries.map(e => e.id)).size).toBe(entries.length);
        /* no two rows under one heading read the same */
        expect(new Set(entries.map(e => `${e.locationName}: ${e.name}`)).size).toBe(entries.length);
    });

    it('EB-73, EB-74: the opened are counted from the save', () => {
        const game = new FakeGame();
        game.mark(800, 801, 976);
        /* one that is no present's */
        game.mark(64);
        const state = need([0, 50, 100].map(frames => ((game.ram[2] = frames), game.look())).at(-1), 'no state');
        expect(state.counters?.[PRESENTS_OPENED]).toBe(3);
    });
});

describe('who is on the Map', () => {
    const floors = new Gazetteer(madeUpCartridge()).floors;
    const gazetteer = new Gazetteer(madeUpCartridge());
    const somebody = need(
        floors.flatMap(f => f.people).find(p => !p.present),
        'nobody',
    );
    const town = need(floors[0], 'no floor');
    const pinsWith = (person: Partial<Floor['people'][number]>) =>
        pinsOf(gazetteer, {
            ...town,
            people: [{ ...somebody, looks: 0, script: 0, thereWhen: null, ...person }],
        }).filter(p => /^(?:who|gives)-/.test(p.id));

    it('EB-75: somebody he has met is named where they are, and only while they are there', () => {
        /* the one who led the gang: met once he is beaten, and there until a mark is made */
        const [pin] = pinsWith({ looks: 153, thereWhen: { mark: 132, isMade: false } });
        expect(pin).toMatchObject({ label: 'Frank', category: 'people', revealWhen: happened(64) });
        expect([[], [64], [64, 132]].map(marks => holds(pin?.hiddenWhen, marks))).toEqual([true, false, true]);
        expect(pinsWith({ looks: 999 })).toEqual([]);
    });

    it('EB-75: each of them is drawn with the figure the game has for them, and a shop isn’t', () => {
        const drawn = [...CAST_BY_FIGURE].map(([looks]) => {
            const [pin] = pinsWith({ looks });
            return [`figure-${looks}`, pin && findPinIconAt(pin, catalogue.pinRules, 'place-8')];
        });
        expect(drawn.length).toBeGreaterThan(10);
        expect(drawn.filter(([want, got]) => want !== got)).toEqual([]);
        const [shop] = pinsWith({ id: 312 });
        expect(shop && findPinIconAt(shop, catalogue.pinRules, 'place-8')).toBeUndefined();
    });

    it('EB-76: who has something for him is marked once he has been there, and ticked as it is given', () => {
        const [pin] = pinsWith({ id: 128 });
        expect(pin).toMatchObject({ id: 'gives-128', label: 'Has something for you', holds: THING_NAMES[MEDAL] });
        expect([[], [ONETT], [ONETT, 108]].map(marks => holds(pin?.hiddenWhen, marks))).toEqual([true, true, false]);
        expect([[ONETT], [ONETT, 78]].map(marks => holds(pin?.collectedBy, marks))).toEqual([false, true]);
    });

    it('EB-76: whoever wants money for it is a shop', () => {
        const [pin] = pinsWith({ id: 312 });
        expect(pin).toMatchObject({ label: 'Shop', category: 'shops', context: `Sells ${THING_NAMES[163]}.` });
        expect(pin?.holds).toBeUndefined();
    });

    it('EB-76: the singer is named once her gift is given, or can’t be had', () => {
        const pins = pinsWith({ id: 842, looks: 165 });
        const [FOURSIDE, THERE, GIVEN, MET] = [[214, 300], [140, 147, 374], [91], [186]];
        const at = (...marks: number[]) => pins.filter(p => !holds(p.hiddenWhen, marks) && !holds(p.collectedBy, marks)).map(p => p.id);
        expect(at(...FOURSIDE, 16)).toEqual([]);
        expect(at(...FOURSIDE, 16, ...THERE)).toEqual(['gives-842']);
        expect(at(...FOURSIDE, 16, ...THERE, ...GIVEN)).toEqual([]);
        expect(at(...FOURSIDE, 16, ...THERE, ...GIVEN, ...MET)).toEqual(['who-842']);
    });

    it('EB-76: one with a name waits with it until the thing is given', () => {
        const pins = pinsWith({ id: 86, looks: 154 });
        expect(pins.map(p => p.id)).toEqual(['gives-86', 'who-86']);
        expect(pins[0]?.label).not.toContain('Pirkle');
        const shown = (marks: readonly number[]) => pins.filter(p => !holds(p.hiddenWhen, marks) && !holds(p.collectedBy, marks)).map(p => p.id);
        expect([shown([ONETT]), shown([ONETT, 64]), shown([ONETT, 64, 80])]).toEqual([[], ['gives-86'], ['who-86']]);
    });
});
