import fs from 'node:fs';
import {
    createEvaluationContext,
    evaluate,
    isValidAssetOutput,
    resolveNamedConditions,
    type Condition,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { foeKey, pictureId } from './actor-keys.js';
import { ROM as AT } from './addresses.js';
import { BEFORE_THE_SPIRIT, COMES_WITH, FIGHTS, FOUGHT } from './boss-fights.js';
import { FOE_NAMES } from './foe-names.js';
import { FIRST_BOSS, FIRST_HERO, NO_FOES } from './foe-places.js';
import { bossTip, FOE_BYTES, type Element } from './foe-tips.js';
import { foeNotes } from './foes.js';
import { partOf } from './gazetteer.js';
import { Maps } from './maps.js';
import { within } from './marks.js';
import { pack } from './pack.js';
import { foePictures } from './pictures.js';
import { STEPS } from './steps.js';
import { stateWith } from './story.fixtures.js';
import { thingPins } from './thing-pins.js';
import { Events, PASSED_BY, WALKED } from './ticked-by.fixtures.js';

/* The bosses from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SOM_ROM;
/* every event of the cartridge is followed for each: no time budget is under test */
const ALL_MS = 300_000;
const NO_LIST = 243;
const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
const sorted = (numbers: Iterable<number>): number[] => [...new Set(numbers)].sort((a, b) => a - b);

/*
 * Every event of the cartridge that can say a fight is won, judged one by one: it is the end of the fight, or it
 * comes later in the story. Two count up by one and stand before the fight, but the story is never so far on when they
 * are set off: 16d goes from 2 to 5 (the wall: 7), and 296 from 5 to 6 (the sand ship: 12). By the game's own numbers.
 */
const WON_BY: Readonly<Record<string, string>> = {
    '87 Mantis Ant': '112, 4e6 arrival',
    '88 Wall Face': '167, 16d, 16e',
    '89 Tropicallo': '1b9, 1be arrival, 23d, 41, 42',
    '90 Minotaur': '2ca',
    '91 Spikey Tiger': '1e2',
    '92 Jabberwocky': '13e, 20c',
    '93 Spring Beak': '251',
    '94 Frost Gigas': '66d',
    '95 Snap Dragon': '4a1 arrival, 4a3 floor, 4a4, 4b8, 4c6 floor',
    '96 Mech Rider': '296, 2a1, 2a8',
    '97 Doom’s Wall': '553, 555',
    '98 Vampire': '559',
    '99 Metal Mantis': '527',
    '100 Mech Rider': '4b6, 526, 52f',
    '101 Kilroy': '173, 36a',
    '102 Gorgon Bull': '5a5, 5a6',
    '104 Boreal Face': '381, 669 floor, 66a, 66d',
    '105 Great Viper': '282, 532',
    '106 Lime Slime': '544, 586',
    '107 Blue Spike': '5a2, 5a5, 5a6',
    '109 Hydra': '59b',
    '110 Aegagropilon': '4b4',
    '111 Hexas': '4a2, 4a3 floor, 4a4, 4c6 floor',
    '112 Kettle Kin': '4ca',
    '113 Tonpole': '233, 581',
    '114 Mech Rider': '4a4, 4c6 floor',
    '115 Snow Dragon': '5ef, 5f1, 5f3, 5f5, 5f7',
    '116 Fire Gigas': '1d4, 22e, 237',
    '117 Red Dragon': '5f3, 5f5, 5f7',
    '118 Axe Beak': '5f1, 5f3, 5f5, 5f7',
    '119 Blue Dragon': '5f7',
    '120 Buffy': '422, 424 floor, 425, 4e1 arrival',
    '121 Dark Lich': '42d, 4e1 arrival',
    '122 Biting Lizard': '233, 581',
    '123 Dragon Worm': '5ed, 5ef, 5f1, 5f3, 5f5, 5f7',
    '124 Dread Slime': '425, 4e1 arrival',
    '125 Thunder Gigas': '5f5, 5f7',
    '127 Mana Beast': '42f',
};
/* at the end of these no mark of a weapon's orbs goes up */
const WITHOUT_ORB: readonly string[] = [
    'Tonpole',
    'Buffy',
    'Dread Slime',
    'Dark Lich',
    'Mana Beast',
];

describe.runIf(ROM !== undefined)('the bosses of the real cartridge', () => {
    it('MANA-92: each boss stands where we say, and none of the cartridge is left out', () => {
        const maps = new Maps(read());
        const isBossy = (kind: number) => kind >= FIRST_BOSS && kind < FIRST_HERO;
        /* from the list to the cartridge */
        for (const { kind, map, place, isFrom } of FIGHTS) {
            expect(
                maps.things(map).map(t => t.kind),
                FOE_NAMES[kind],
            ).toContain(isFrom ?? kind);
            expect(partOf(map)?.place, FOE_NAMES[kind]).toBe(place);
        }
        /* and back: every map of the cartridge, whether we draw it or not */
        const AGAIN: readonly (readonly [kind: number, map: number])[] = [
            [113, 361],
            [121, 246],
        ];
        const ours = [...FIGHTS.map(({ kind, map }) => [kind, map] as const), ...AGAIN];
        const named = new Set(ours.map(pair => pair.join()));
        const met = Array.from({ length: 511 }, (_, map) => map)
            .filter(map => map !== NO_LIST)
            .flatMap(map => maps.things(map).flatMap(t => (isBossy(t.kind) ? [[t.kind, map]] : [])))
            .map(pair => pair.join());
        expect([...new Set(met)].filter(pair => !named.has(pair))).toEqual([]);
        for (const [kind, map] of AGAIN) expect(FOUGHT.get(kind)).toContain(partOf(map)?.place);
        /* all kinds but the three that come with one */
        const all = Array.from({ length: FIRST_HERO - FIRST_BOSS }, (_, i) => i + FIRST_BOSS);
        expect(sorted(FOUGHT.keys())).toEqual(all.filter(kind => !NO_FOES.includes(kind)));
        /* the arms' kind and the eyes' two, and "turn into this kind", where the game sets them */
        expect([...maps.rom.part(0xc24b6b, 3)]).toEqual([0xa9, 103, 0]);
        expect([...maps.rom.part(0xc28136, 2)]).toEqual([108, 126]);
        /* the table is by the form of the wall: the first has the first eye */
        const WALLS = [88, 97];
        const ofWall = WALLS.map(wall => COMES_WITH.filter(one => one.bosses.includes(wall)));
        expect(ofWall.map(all => all.map(({ helper }) => helper))).toEqual([[108], [126]]);
        expect([...maps.rom.part(0xc26294, 3)]).toEqual([0xa9, 122, 0]);
    });

    it(
        'MANA-92: the mark that says a fight is won is set at the end of it, and by nothing before',
        () => {
            const maps = new Maps(read());
            const events = new Events(maps);
            const all = [...WALKED, ...PASSED_BY.keys()];
            const ticked = FIGHTS.map(({ kind, past }) => [
                `${kind} ${FOE_NAMES[kind]}`,
                events.thatTick(within(past), all).join(', '),
            ]);
            expect(Object.fromEntries(ticked)).toEqual(WON_BY);
            for (const { kind, map, isFrom } of FIGHTS) {
                const ends = maps.things(map).filter(t => t.kind === (isFrom ?? kind));
                const by = need(WON_BY[`${kind} ${FOE_NAMES[kind]}`], `boss ${kind}`).split(', ');
                const isEnd = (t: { event: number }) => by.includes((t.event & 0x7ff).toString(16));
                expect(ends.some(isEnd), FOE_NAMES[kind]).toBe(true);
            }
        },
        ALL_MS,
    );

    it('MANA-93: a boss’s numbers, orb and tip are read off the cartridge', () => {
        const maps = new Maps(read());
        const { actors } = foeNotes(maps);
        const facts = (kind: number) => need(actors[foeKey(kind)], `boss ${kind}`);
        for (const [kind] of FOUGHT) expect(facts(kind).hp, FOE_NAMES[kind]).toBeGreaterThan(0);
        const orbs = FIGHTS.filter(({ kind }) => facts(kind).drops);
        expect(
            FIGHTS.filter(one => !orbs.includes(one)).map(({ kind }) => FOE_NAMES[kind]),
        ).toEqual(WITHOUT_ORB);
        for (const { kind } of orbs) expect(facts(kind).drops).toHaveLength(1);
        for (const [kind] of FOUGHT)
            expect(facts(kind).tip).not.toMatch(/Balloon|Sleep Flower|Silence/);
        /* who comes with a boss has advice of their own numbers */
        for (const { helper } of COMES_WITH) {
            const at = AT.foes + helper * FOE_BYTES;
            const isTooSoon = BEFORE_THE_SPIRIT.includes(helper);
            expect(facts(helper).tip).toBe(bossTip(maps.rom, at, { isTooSoon }));
            expect(facts(helper)).not.toHaveProperty('drops');
        }
    });

    it('MANA-93: a tip speaks of magic they can’t have yet only to say so', () => {
        const SPIRITS: Readonly<Record<Element, string>> = {
            Water: 'step-falls',
            Earth: 'step-earth',
            Wind: 'step-wind',
            Fire: 'step-stove',
            Dark: 'step-dark',
            Light: 'step-light',
            Moon: 'step-moon',
            Wood: 'step-tree',
        };
        const { actors } = foeNotes(new Maps(read()));
        const hadAt = (element: string): number =>
            STEPS.findIndex(({ id }) =>
                Object.entries(SPIRITS).some(([name, by]) => name === element && by === id),
            );
        /* the last step at the place of the fight; where there is none, that of the fight before */
        let wonAt = 0;
        const lastAt = (place: string): number => STEPS.map(step => step.place).lastIndexOf(place);
        const weakOf = (kind: number): readonly string[] => actors[foeKey(kind)]?.weakTo ?? [];
        const tooSoon = FIGHTS.filter(({ kind, place }) => {
            const last = lastAt(place);
            wonAt = last < 0 ? wonAt : last;
            return weakOf(kind).some(element => hadAt(element) >= wonAt);
        }).map(({ kind }) => kind);
        const OF_THE_WALL = 126;
        expect([...tooSoon, OF_THE_WALL].sort()).toEqual([...BEFORE_THE_SPIRIT].sort());
        /* by a second fight they have it all, and the card is for both */
        const twice = FIGHTS.filter(({ again }) => again !== undefined).map(({ kind }) => kind);
        for (const { kind, again } of FIGHTS)
            if (again !== undefined)
                for (const element of weakOf(kind))
                    expect(hadAt(element), element).toBeLessThan(lastAt(again));
        for (const [kind] of FOUGHT) {
            const tip = actors[foeKey(kind)]?.tip ?? '';
            const isSoon = BEFORE_THE_SPIRIT.includes(kind);
            expect(tip.includes('before this fight')).toBe(isSoon && !twice.includes(kind));
            expect(tip.includes('when you first meet it')).toBe(isSoon && twice.includes(kind));
        }
    });

    it('MANA-94: where each was beaten is marked once he is, by his own picture, and not before', () => {
        const maps = new Maps(read());
        const catalogue = resolveNamedConditions(pack.catalogue);
        const pins = FIGHTS.map(({ kind, map }) => {
            const all = thingPins(maps, need(partOf(map), `map ${map}`));
            return need(
                all.find(({ id }) => id === `boss-${kind}`),
                `no mark of ${kind}`,
            );
        });
        for (const [i, { kind, past }] of FIGHTS.entries()) {
            const pin = need(pins[i], `boss ${kind}`);
            expect([pin.label, pin.notes]).toEqual([FOE_NAMES[kind], foeKey(kind)]);
            for (const value of [0, past.least - 1, past.least]) {
                const state = stateWith(new Map([[past.mark, value]]));
                const is = (asked: Condition | undefined) =>
                    evaluate(
                        need(asked, `boss ${kind}`),
                        state,
                        createEvaluationContext(catalogue, state),
                    ) === 'met';
                const isBeaten = value >= past.least;
                expect([is(pin.hiddenWhen), is(pin.revealWhen), is(pin.collectedBy)]).toEqual([
                    !isBeaten,
                    isBeaten,
                    isBeaten,
                ]);
            }
        }
        /* nobody lies under another */
        const spots = pins.map((pin, i) => [FIGHTS[i]?.map, ...pin.world].join());
        expect(new Set(spots).size).toBe(FIGHTS.length);
    });

    it('MANA-91: every boss and whoever comes with one is drawn', () => {
        const pictures = foePictures(new Maps(read()).rom);
        for (const [kind] of FOUGHT) {
            const id = pictureId(foeKey(kind));
            const one = need(
                pictures.find(p => p.kind === 'image' && p.id === id),
                FOE_NAMES[kind] ?? id,
            );
            expect(isValidAssetOutput(one), id).toBe(true);
            if (one.kind !== 'image') continue;
            expect(Math.min(one.width, one.height), id).toBeGreaterThan(14);
            const colours = new Set<number>();
            for (let i = 0; i < one.pixels.length; i += 4)
                if (one.pixels[i + 3])
                    colours.add(
                        (one.pixels[i] ?? 0) * 65536 +
                            (one.pixels[i + 1] ?? 0) * 256 +
                            (one.pixels[i + 2] ?? 0),
                    );
            expect(colours.size, id).toBeGreaterThan(4);
        }
    });
});
