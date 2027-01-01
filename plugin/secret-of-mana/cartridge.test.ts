import fs from 'node:fs';
import {
    ActorNotesFileSchema,
    evaluate,
    findPinIconAt,
    isValidAssetOutput,
    type GameState,
    type MapLayer,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { foeKey, pictureId } from './actor-keys.js';
import { ROM as AT } from './addresses.js';
import { isOver } from './been.js';
import { FIGHTS } from './boss-fights.js';
import { fileOf } from './cartridge.fixtures.js';
import { CAST_KINDS } from './cast.js';
import { doorAt, DOORS } from './events.js';
import { secretOfManaExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { FOE_NAMES } from './foe-names.js';
import {
    COMES_BY,
    DOUBLES,
    FIRST_BOSS,
    FIRST_HERO,
    HOMES,
    NO_FOES,
    ONLY_DURING,
    TOLD_FOES,
} from './foe-places.js';
import { FOE_BYTES, wayToBeat } from './foe-tips.js';
import { dropsOf, foeNotes } from './foes.js';
import { itemPictures } from './item-pictures.js';
import { CANNONS, INNS, KEEPERS, KEPT, SMITHS, STANDS } from './keepers.js';
import { KEPT_LOOKS, KEPT_PICTURES } from './kept-pictures.js';
import { SPELLS } from './names.js';
import { LOOK_KINDS, lookId } from './looks.js';
import { AT as AT_SCREEN, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { onScreenPicture } from './on-screen-picture.js';
import { foePictures, lookPictures, peoplePictures } from './pictures.js';
import { SPELL_WORDS } from './spell-words.js';
import { ARMOR_NUMBERS, GOOD_PRICES, ON_FOES, STOCKS, WEAPON_NUMBERS } from './thing-numbers.js';
import { thingPins } from './thing-pins.js';
import { ARMOR, armorId, goodId, GOODS, WEAPON_FORMS } from './things.js';
import { PEOPLE_KINDS, THINGS, TOLD_BY_EVENT } from './people.js';

import { nameIn } from './text.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { fieldsOf } from './ground.js';
import { Maps } from './maps.js';
import { atLeast, within } from './marks.js';
import { pack } from './pack.js';
import { reachedWhen } from './reached.js';
import { allThatTick, Events, PASSED_BY, WALKED } from './ticked-by.fixtures.js';
import { stateWith } from './story.fixtures.js';
import { MOVES_WAYS, stretchesOf, walkedLayers, waysOf } from './ways.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SOM_ROM;
/* some 370 maps are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
const NO_LIST = 243;
/* by the cartridge, no chest of theirs ever comes */
const LEAVE_NOTHING = [
    'Iffish',
    'Dinofish',
    'Shadow X3',
    'Shadow X1',
    'Shadow X2',
    'Shape Shifter',
];
const UNTOUCHED = (): number => 0;

/*
 * Every event of the cartridge that can tick each thing, judged one by one: it gives the thing, wins
 * the fight or is the step itself, or it comes later in the story. By the game's own numbers.
 */
const TICKED_BY: Readonly<Record<string, string>> = {
    'favour-knight': '212',
    'figures-29': '1e5',
    'gift-139-530': '212',
    'gift-51-725': '50a',
    'keeper-114': '3aa arrival, 559',
    'orb-240-1742': '6c7',
    'orb-291-569': '1d4, 22e, 236 arrival, 38',
    'orb-307-638': '27c, 282, 532',
    'orb-345-1739': '6ca',
    'orb-348-712': '2c9, 2ca, 63e arrival',
    'orb-35-708': '2c5',
    'orb-41-602': '25b',
    'orb-420-1392': '570',
    'orb-421-1393': '571',
    'orb-422-1394': '572',
    'orb-423-1395': '573',
    'orb-424-1396': '574',
    'orb-425-1397': '575',
    'orb-426-1398': '576',
    'step-sword': '103, 105 arrival, 10c, 112, 4e6 arrival',
    'step-home': '10c, 112, 4e6 arrival',
    'step-pit': '112, 4e6 arrival',
    'step-elder': '11b',
    'step-palace': '204, 20c, 36a, 4b3 arrival',
    'step-castle': '173, 180, 180 arrival, 186 floor, 187 floor, 193, 3f',
    'step-navel': '1ba arrival, 20c, 36a, 4b3 arrival',
    'step-smith': '1b2, 1b9, 23d',
    'step-show': '173, 1ca, 1ce arrival, 1cf arrival, 1d0 arrival, 41, 42',
    'step-quake': '1b9, 1be arrival, 23d',
    'step-axe': '1b6, 1be arrival, 23d',
    'step-forest': '1db floor, 1dc, 1e7 arrival',
    'step-witch': '1ed, 689',
    'step-falls': '233, 581',
    'step-lava': '1d4, 22e, 236 arrival, 38',
    'step-earth': '4b3 arrival, 58b, 592, 5f9 floor',
    'step-ruins': '167, 16d, 173',
    'step-rope': '687',
    'step-thieves': '173, 36a',
    'step-return': '13e',
    'step-upper': '24b, 24c floor, 259, 259 arrival, 259 floor, 25b',
    'step-moogles': '24c floor, 25b',
    'step-seasons': '219 floor, 251',
    'step-wind': '4b3 arrival, 58a, 5f9 floor',
    'step-west': '25b',
    'step-matango': '27c, 282, 287 arrival, 4e3, 532',
    'step-cave': '4e4, 532',
    'step-desert': '28b arrival, 291, 295 arrival, 296, 29c arrival, 2a1, 2a8',
    'step-ship': '296, 2a1, 2a8',
    'step-stove': '582',
    'step-ice': '66d',
    'step-fire': '4b3 arrival, 589, 5f9 floor',
    'step-number': '399, 4b6, 526, 532',
    'step-southtown': '3aa arrival, 4b6, 526, 532, 559',
    'step-halls': '4b6, 526, 532, 559',
    'step-news': '4b6, 511 arrival, 526, 532',
    'step-invited': '4b6, 51d, 526, 527, 532',
    'step-cellars': '4b6, 526, 527, 532',
    'step-throne': '4b6, 526, 532',
    'step-thanks': '278',
    'step-dark': '4b3 arrival, 58d, 5f9 floor',
    'step-gold': 'b3',
    'step-key': '397, 5a2, 5a5',
    'step-light': '4b3 arrival, 58c, 5f9 floor',
    'step-moon': '4b3 arrival, 58e, 5f9 floor',
    'step-tasnica': '2d6',
    'step-sage': '3da, 4e5 floor',
    'step-tree': '4b4',
    'step-city': '59b',
    'step-round': '4a4, 4b6',
    'step-clouds': '5ed, 5ef, 5f1, 5f3, 5f5, 5f7',
    'step-gates': '5f8 floor',
    'seed-1': '204, 4b3 arrival, 588, 5f9 floor, 84 floor',
    'seed-2': '4b3 arrival, 58b, 592, 5f9 floor',
    'seed-3': '4b3 arrival, 58a, 5f9 floor',
    'seed-4': '4b3 arrival, 589, 5f9 floor',
    'seed-5': '4b3 arrival, 58d, 5f9 floor',
    'seed-6': '4b3 arrival, 58c, 5f9 floor',
    'seed-7': '4b3 arrival, 58e, 5f9 floor',
    'favour-tail': '2b2',
    'favour-mallet': '4d0',
    'favour-tail-got': '2f9',
    'favour-tail-given': '2b2',
    'chest-258-1664': '680',
    'seed-139': '204, 4b3 arrival, 588, 5f9 floor, 84 floor',
    'seed-142': '204, 4b3 arrival, 588, 5f9 floor, 84 floor',
    'chest-268-1667': '683',
    'chest-268-1668': '684',
    'chest-268-1669': '685',
    'chest-268-1670': '686',
    'chest-289-1671': '687',
    'gift-287-870': '4d0',
    'seed-276': '4b3 arrival, 58b, 592, 5f9 floor',
    'chest-306-1672': '1ed, 688',
    'chest-306-1673': '1ed, 689',
    'seed-273': '4b3 arrival, 58a, 5f9 floor',
    'gift-89-688': '2b2',
    'chest-328-1674': '68a',
    'chest-345-1675': '68b',
    'seed-349': '4b3 arrival, 589, 5f9 floor',
    'seed-351': '4b3 arrival, 58e, 5f9 floor',
    'chest-378-1677': '68d',
    'seed-120': '4b3 arrival, 58c, 5f9 floor',
    'chest-368-1678': '68e',
    'seed-375': '4b3 arrival, 58d, 5f9 floor',
    'gift-449-761': '2f9',
    'gift-276-558': '22e, 237',
    'gift-278-1409': '581',
    'gift-194-908': '582',
    'gift-273-594': '583',
    'gift-351-1412': '584',
    'gift-431-1205': '4b6',
    'gift-375-1414': '586',
    'gift-120-1415': '587',
};
/* what a map sets off by itself, on coming to it or on a spot of its floor, and why it may tick */
const BY_ITSELF: Readonly<Record<string, string>> = {
    '105 arrival': 'lies past the sword',
    '4e6 arrival': 'the village sends him away, once the pit is behind him',
    '180 arrival': 'the castle, and looking in is the step',
    '186 floor': 'the girl at the castle, and looking in is the step',
    '187 floor': 'the same, where he turned her down before',
    '1ba arrival': 'the cave, and going down is the step',
    '1ce arrival': 'the show, paid for at its door',
    '1cf arrival': 'the show, its other end',
    '1d0 arrival': 'the show, its other end',
    '1be arrival': 'the quake: it brings on the fight that ends the step, and stops before the axe',
    '1db floor': 'the castle in the wood, and finding it is the step',
    '1e7 arrival': 'the lady’s hall, past finding her castle',
    '236 arrival': 'the palace, past the lava',
    '4b3 arrival': 'the Tree Palace: the story is past every seed, and none can be sealed any more',
    '5f9 floor': 'the last temple, later still',
    '63e arrival': 'the hall past the fire, which puts it out and takes its orb away',
    '84 floor': 'the seed is set down at home, and the fight that follows can’t be left',
    '259 arrival': 'the Upper Land, and flying there is the step',
    '259 floor': 'the same',
    '24c floor': 'asks that the three who hold the village are beaten',
    '219 floor': 'the last side of the year walked round',
    '287 arrival': 'the cave the king sends them to',
    '28b arrival': 'the ship that picks them up',
    '295 arrival': 'on that ship, later',
    '29c arrival': 'on that ship, later',
    '3aa arrival': 'the house in Northtown, and slipping in is the step',
    '511 arrival': 'the house again, and going back is the step',
    '4e5 floor': 'asks that the three at the cave’s end are beaten',
    '5f8 floor': 'the great tree, and walking on to it is the step',
};

describe.runIf(ROM)('the real cartridge', () => {
    it('MANA-05: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('MANA-07: the ground read is the ground walked: the doors come out on it', () => {
        const maps = new Maps(read());
        const walked = walkedLayers(maps);
        const solid: string[] = [];
        let count = 0;
        for (let i = 1; i < DOORS; i++) {
            const { map, x, y, layer } = doorAt(maps.rom, i);
            if (!partOf(map)) continue;
            expect(layer, `door ${i}`).toBe(walked.get(map));
            const ground = need(maps.layers(map, UNTOUCHED)[layer], `map ${map}`);
            if (x >= ground.across || y >= ground.down) continue;
            count++;
            const field = fieldsOf(maps, map, layer, ground)[y * ground.across + x];
            if (field?.kind === 'wall') solid.push(`${i}: ${map} ${x},${y}`);
        }
        /* a few come out where a piece of the story's is laid later */
        expect(count).toBeGreaterThan(600);
        expect(solid.length / count, solid.join('; ')).toBeLessThan(0.04);
    });

    it(
        'MANA-14: the maps whose ways the story moves are the ones listed, by those marks',
        () => {
            const maps = new Maps(read());
            const walked = walkedLayers(maps);
            const found = new Map<number, number[]>();
            for (const { map } of GAZETTEER.flatMap(p => p.parts)) {
                /* its list is of another kind: no mark of the story's is in it */
                if (map === NO_LIST) continue;
                const seen = (mark: number, value: number): string =>
                    waysOf(maps, map, walked.get(map) ?? 0, f => (f === mark ? value : 0))
                        .map(way => [way.to.join(), way.x, way.y].join(' '))
                        .sort()
                        .join('; ');
                const first = seen(-1, 0);
                const marks = new Set(maps.list(map).map(l => l.flag));
                const moving = [...marks].filter(mark =>
                    stretchesOf(maps, map, mark).some(({ least }) => seen(mark, least) !== first),
                );
                if (moving.length > 0)
                    found.set(
                        map,
                        moving.sort((a, b) => a - b),
                    );
            }
            expect(found).toEqual(MOVES_WAYS);
        },
        ALL_MS,
    );

    it(
        'MANA-47: whatever ticks is ticked by what gives it, and by coming to a place only where that is the step',
        () => {
            const maps = new Maps(read());
            const events = new Events(maps);
            /* where a boss was beaten is judged with the fights, in boss-fights.test.ts */
            const all = [...allThatTick(maps)].filter(([id]) => !id.startsWith('boss-'));
            const by = all.map(([id, done]) => [id, events.thatTick(done).join(', ')]);
            expect(Object.fromEntries(by)).toEqual(TICKED_BY);
            const alone = Object.values(TICKED_BY)
                .flatMap(all => all.split(', '))
                .filter(e => e.includes(' '));
            expect([...new Set(alone)].sort()).toEqual(Object.keys(BY_ITSELF).sort());
        },
        ALL_MS,
    );

    it(
        'MANA-01, MANA-10, MANA-13: every place is built, and each way out leads to one that is',
        () => {
            const file = fileOf(read());
            const extractor = secretOfManaExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            const floors = new Map<string, readonly MapLayer[]>();
            for (const { id } of assets)
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), id).toBe(true);
                    if (output.kind === 'location')
                        floors.set(id, output.location.map?.layers ?? []);
                }
            const all = [...floors.values()].flat();
            expect(all).toHaveLength(GAZETTEER.flatMap(p => p.parts).length + 1);
            const pins = all.flatMap(l => l.landmarks.filter(p => p.kind === 'exit'));
            expect(pins.length).toBeGreaterThan(900);
            expect(pins.flatMap(p => p.opensPlace ?? []).filter(id => !floors.has(id))).toEqual([]);
            /* MANA-82: each way to another room opens that room, by the name on its mark */
            const within = [...floors].flatMap(([place, layers]) =>
                layers.flatMap(layer =>
                    layer.landmarks
                        .filter(p => p.kind === 'exit' && p.label.startsWith('To: '))
                        .map(p => ({ place, pin: p })),
                ),
            );
            expect(within.length).toBeGreaterThan(700);
            const floorNamed = (place: string, id: string | undefined) =>
                floors.get(place)?.find(layer => layer.id === id)?.name;
            for (const { place, pin } of within)
                expect(`To: ${floorNamed(place, pin.opensFloor)}`, pin.id).toBe(pin.label);
            const named = pins.filter(p => p.opensPlace !== undefined && p.id.startsWith('way-'));
            expect(named.filter(p => !floorNamed(p.opensPlace ?? '', p.opensFloor))).toEqual([]);
            /* a mark that opens no place of its own would look for the floor in this one */
            const stray = pins.filter(p => p.area && !p.opensPlace && p.opensFloor);
            expect(stray).toEqual([]);
            /* one goes on without a name only where the story picks between two places */
            expect(pins.filter(p => p.label === 'A way on').length).toBeLessThan(3);
            /* and says only that it leads back where a room is entered from several */
            const back = (id: string) =>
                (floors.get(id) ?? []).flatMap(l =>
                    l.landmarks.filter(p => p.label === 'Back the way you came'),
                );
            expect(back('potos')).toEqual([]);
            expect(
                all.flatMap(l => l.landmarks).filter(p => p.label === 'Back the way you came')
                    .length,
            ).toBeLessThan(30);
            const world = need(floors.get('world')?.[0], 'no world');
            expect(world.landmarks.filter(p => p.kind === 'exit').length).toBe(30);

            /* MANA-53: every mark a step or a mission speaks of is on the map it names */
            const { walkthrough, missions } = pack.catalogue;
            const spoken = [
                ...(walkthrough?.chapters ?? [])
                    .flatMap(c => c.steps)
                    .map(s => [s.locationId, s.pinId] as const),
                ...missions.flatMap(m => (m.pins ?? []).map(p => [p.locationId, p.pinId] as const)),
                ...(pack.catalogue.itemGuide ?? []).flatMap(e =>
                    (e.pins ?? []).map(p => [p.locationId, p.pinId] as const),
                ),
                ...pack.catalogue.collectibles.flatMap(set =>
                    (set.entries ?? []).map(e => [e.locationId, e.pinId] as const),
                ),
            ];
            const lost = spoken.filter(([place, pin]) => {
                const there = need(floors.get(place ?? ''), `no place ${place}`);
                return pin !== undefined && !there.some(l => l.landmarks.some(p => p.id === pin));
            });
            expect(lost).toEqual([]);
            /* MANA-66, MANA-94: only who stands near them is drawn, and where a boss was beaten, once he is */
            const foes = all.flatMap(l => l.landmarks).filter(p => p.kind === 'enemy');
            expect(foes.map(({ id }) => id).sort()).toEqual(
                FIGHTS.map(({ kind }) => `boss-${kind}`).sort(),
            );
            expect(foes.every(p => p.hiddenWhen && p.revealWhen && p.collectedBy)).toBe(true);
            const of = (category: string) =>
                all.flatMap(l => l.landmarks.filter(p => p.category === category));
            expect([of('chests'), of('orbs'), of('people')].map(p => p.length)).toEqual([
                12, 21, 13,
            ]);
            const standing = ['shops', 'inns', 'smiths', 'cannons'].map(what => of(what).length);
            /* a cat has a second mark, for before they know what he is called */
            const unnamed = STANDS.filter(({ namedWhen }) => namedWhen).length;
            expect(unnamed).toBe(8);
            expect(standing).toEqual([
                KEEPERS.length + unnamed,
                ...[INNS, SMITHS, CANNONS].map(all => all.length),
            ]);
            expect(of('shops').every(p => p.contextRevealWhen && p.context)).toBe(true);
            expect(new Set(of('seeds').map(p => p.id)).size).toBe(8);
            /* nothing in a chest is without its name */
            expect(of('chests').filter(p => !p.holds || p.holds.includes('Thing'))).toEqual([]);
        },
        ALL_MS,
    );

    /* whoever and whatever stands on a map we draw, by the place */
    const standing = (maps: Maps) =>
        GAZETTEER.flatMap(({ id, parts }) =>
            parts
                .filter(({ map }) => map !== NO_LIST)
                .flatMap(({ map }) => maps.things(map).map(thing => ({ ...thing, place: id }))),
        );
    const sorted = (numbers: Iterable<number>): number[] =>
        [...new Set(numbers)].sort((a, b) => a - b);

    it('MANA-64: each enemy and boss is called what the cartridge calls them', () => {
        const { rom } = new Maps(read());
        /* one is never met, and its name is no word */
        expect(FOE_NAMES.flatMap((name, kind) => (name === '' ? [kind] : []))).toEqual([84]);
        for (const [kind, name] of FOE_NAMES.entries())
            if (name !== '') expect(nameIn(rom, AT.foeNames, kind)).toBe(name);
    });

    it('MANA-64: whom one meets in a place is who stands on its maps, from there and back', () => {
        const maps = new Maps(read());
        const all = standing(maps);
        const isFoe = (kind: number): boolean => kind < FIRST_BOSS && !NO_FOES.includes(kind);
        const met = GAZETTEER.map(({ id }) => ({
            place: id,
            foes: sorted(all.filter(t => t.place === id && isFoe(t.kind)).map(t => t.kind)),
        })).filter(({ foes }) => foes.length > 0);
        const byPlace = (homes: typeof met | typeof HOMES) =>
            Object.fromEntries(homes.map(({ place, foes }) => [place, foes]));
        expect(byPlace(HOMES)).toEqual(byPlace(met));
        /* and whoever isn't there from the first is told of with just the values they stand there at */
        const late = met.flatMap(({ place, foes }) =>
            foes.flatMap(foe => {
                const theirs = all.filter(t => t.place === place && t.kind === foe);
                const least = Math.min(...theirs.map(t => t.least));
                const mark = need(theirs[0], `nobody ${foe}`).flag;
                return least === 0
                    ? []
                    : [{ place, foe, mark, least, most: Math.max(...theirs.map(t => t.most)) }];
            }),
        );
        const sortedRows = (rows: typeof late) =>
            rows
                .map(({ place, foe, ...of }) => [place, foe, of.mark, of.least, of.most].join())
                .sort();
        expect(sortedRows(late)).toEqual(
            sortedRows(
                ONLY_DURING.flatMap(({ place, foes, during }) =>
                    foes.map(foe => ({ place, foe, ...during })),
                ),
            ),
        );
        /* and every other enemy of the cartridge is called by one of them, or stands nowhere */
        const onMaps = sorted(met.flatMap(({ foes }) => foes));
        const others = Array.from({ length: FIRST_BOSS }, (_, kind) => kind).filter(
            kind => isFoe(kind) && !onMaps.includes(kind),
        );
        expect(others).toEqual(sorted(COMES_BY.map(({ foe }) => foe)));
        /* "call one more, of this kind" and "turn into this kind" in what each of the two does */
        expect([...maps.rom.part(0xd0580f, 2), ...maps.rom.part(0xd09cf1, 3)]).toEqual([
            0xed, 14, 0xef, 5, 45,
        ]);
    });

    it('MANA-64: every enemy has numbers, what it leaves, and but for two a way to beat it', () => {
        const maps = new Maps(read());
        const { rom } = maps;
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(JSON.stringify(foeNotes(maps))));
        const told = [...TOLD_FOES.keys()];
        expect(told).toHaveLength(FIRST_BOSS - NO_FOES.length);
        for (const kind of told) {
            const facts = need(actors[foeKey(kind)], `enemy ${kind}`);
            expect(facts.hp, facts.name).toBeGreaterThan(0);
            expect(facts.tip, facts.name).toBeTruthy();
            expect(facts.seenWhen, facts.name).toBeDefined();
        }
        const withoutDrop = told.filter(kind => !actors[foeKey(kind)]?.drops);
        expect(withoutDrop.map(kind => FOE_NAMES[kind])).toEqual(LEAVE_NOTHING);
        const plain = told.filter(kind => !wayToBeat(rom, AT.foes + kind * FOE_BYTES));
        expect(plain.map(kind => FOE_NAMES[kind])).toEqual(['Doom Sword', 'Master Ninja']);
    });

    it('MANA-62: everybody on a map is told of or is a thing, and nobody is told of who is on none', () => {
        const all = standing(new Maps(read()));
        const kinds = sorted(all.map(({ kind }) => kind).filter(kind => kind >= FIRST_HERO));
        const heroes = [FIRST_HERO, FIRST_HERO + 1, FIRST_HERO + 2];
        expect(sorted([...PEOPLE_KINDS, ...THINGS])).toEqual(sorted([...heroes, ...kinds]));
        for (const [looks, kind, ...events] of TOLD_BY_EVENT)
            for (const event of events)
                expect(
                    all.some(t => t.kind === kind && (t.event & 0x7ff) === event),
                    `${looks} ${kind} ${event}`,
                ).toBe(true);
    });

    it('MANA-65: every enemy and everybody has a picture but the heroes’ doubles', () => {
        const { rom } = new Maps(read());
        const foes = new Set(foePictures(rom).map(p => p.kind === 'image' && p.id));
        const without = [...TOLD_FOES.keys()].filter(kind => !foes.has(pictureId(foeKey(kind))));
        expect(sorted(without)).toEqual(sorted(DOUBLES));
        const people = peoplePictures(rom);
        expect(people).toHaveLength(PEOPLE_KINDS.length);
        for (const output of people) expect(isValidAssetOutput(output)).toBe(true);
    });

    const EVENT = 0x7ff;
    const SHOP = 0x2e;
    const FORGE = 0x0f;
    const WHICH_LIST = 0xfa;
    const SET = 0x30;
    /* which inn it is, for what a night there costs */
    const WHICH_INN = 0xf9;
    const INNS_FROM = 800;
    const CANNON = 206;
    /* this one doesn’t shoot: it only says so */
    const IDLE_CANNON = '280 548';

    it(
        'MANA-75: who sells, what and while what, is what the cartridge has, and nobody else does; the same for who forges',
        () => {
            const maps = new Maps(read());
            const events = new Events(maps);
            const ALL = Array.from({ length: 16 }, (_, v) => v);
            const line = (map: number, event: number, mark: number, at: number[], more = '') =>
                `${map} ${event}${at.length === 16 ? '' : ` ${mark}: ${at.join()}`} ${more}`;
            /* everybody who stands for it, and at which values of their mark */
            const standing = (
                isFor: (
                    thing: { event: number; kind: number; flag: number },
                    at: number,
                ) => boolean,
                more: (event: number) => string = () => '',
            ): string[] =>
                WALKED.flatMap(map =>
                    maps.things(map).flatMap(thing => {
                        const event = thing.event & EVENT;
                        if (event === 0 || event === EVENT) return [];
                        const values = ALL.filter(
                            v =>
                                v >= thing.least &&
                                v <= thing.most &&
                                isFor({ ...thing, event }, v),
                        );
                        return values.length > 0
                            ? [line(map, event, thing.flag, values, more(event))]
                            : [];
                    }),
                ).sort();
            const told = (
                all: readonly Pick<(typeof KEEPERS)[number], 'map' | 'event' | 'open'>[],
                more: (event: number) => string = () => '',
            ): string[] =>
                all
                    .map(({ map, event, open }) =>
                        line(
                            map,
                            event,
                            open?.[0]?.mark ?? 0,
                            ALL.filter(v => !open || open.some(o => v >= o.least && v <= o.most)),
                            more(event),
                        ),
                    )
                    .sort();
            const comesTo =
                (order: number, one?: number) =>
                (t: { event: number; flag: number }, v: number) => {
                    const first = events.firstOf(order, t.event, t.flag, v);
                    return one === undefined ? first.length > 0 : first.includes(one);
                };
            const stockOf = new Map(KEEPERS.map(({ event, stock }) => [event, stock]));
            expect(
                standing(comesTo(SHOP), event =>
                    events.firstOf(SHOP, event, WHICH_LIST, stockOf.get(event) ?? 0).join(),
                ),
            ).toEqual(told(KEEPERS, event => `${stockOf.get(event)}`));
            expect(standing(comesTo(FORGE))).toEqual(told(SMITHS));
            /* an inn says first which one it is */
            expect(standing(comesTo(SET, WHICH_INN))).toEqual(told(INNS));
            expect(
                standing(({ kind }) => kind === CANNON).filter(c => !c.startsWith(IDLE_CANNON)),
            ).toEqual(told(CANNONS));
            for (const { event, price } of INNS) {
                const inn = event < INNS_FROM ? 1 : event - INNS_FROM;
                /* what it asks stands behind the two orders it begins with */
                const at = events.startOf(INNS_FROM + inn) + 5;
                const digits = [0, 1, 2].map(i => maps.rom.byte(at + i) - 0xb5);
                const end = digits.findIndex(d => d < 0 || d > 9);
                expect(digits.slice(0, end < 0 ? 3 : end).join(''), `${event}`).toBe(`${price}`);
            }
        },
        ALL_MS,
    );

    it('MANA-72: what every thing, piece and weapon is called, costs and does is what the cartridge has', () => {
        const { rom } = new Maps(read());
        const FIRST_THING = 72;
        /* the cartridge writes them in capitals */
        const called = (number: number): string =>
            nameIn(rom, AT.thingNames, number).toLowerCase().replaceAll("'", '’');
        WEAPON_FORMS.forEach(({ number, name }) => expect(called(number)).toBe(name.toLowerCase()));
        for (const [piece, name] of ARMOR)
            expect(called(FIRST_THING + piece)).toBe(name.toLowerCase());
        GOODS.forEach((name, good) =>
            expect(called(FIRST_THING + 64 + good)).toBe(name.toLowerCase()),
        );
        const ROW = 21;
        expect(ARMOR_NUMBERS.map(([piece]) => piece)).toEqual([...ARMOR.keys()]);
        for (const [piece, price, defense, magic, adds, wearers, guards] of ARMOR_NUMBERS) {
            const at = AT.armor + piece * 10;
            const prices = need(AT.armorPrices[Math.floor(piece / ROW)], 'no such row');
            expect([
                rom.word(prices + (piece % ROW) * 2),
                rom.byte(at + 1),
                rom.byte(at + 3),
                rom.byte(at) & 0x1e,
                rom.byte(at + 5),
                rom.word(at + 7),
            ]).toEqual([price, defense, magic, adds, wearers, guards]);
        }
        /* two bits for each of five abilities, into a list of how much */
        const muchAt = 0xc04b79;
        WEAPON_NUMBERS.forEach(([attack, adds, does], number) => {
            const at = 0xd01000 + number * 12;
            const [strength, others] = [rom.byte(at + 1), rom.byte(at + 2)];
            const bits = [others, strength >> 6, strength >> 4, strength >> 2, strength];
            expect(adds).toBe(bits.map(two => rom.byte(muchAt + (two & 3))).join(''));
            expect([rom.byte(at + 8), rom.word(at + 9)]).toEqual([attack, does]);
        });
        const NO_PRICE = 0xffff;
        GOOD_PRICES.forEach((price, good) =>
            expect(rom.word(AT.goodPrices + good * 2)).toBe(price ?? NO_PRICE),
        );
        STOCKS.forEach(({ goods, armor }, list) => {
            const at = (AT.stocks & 0xff0000) | rom.word(AT.stocks + list * 2);
            const all = [...armor.map(piece => 123 + piece), ...goods.map(good => 186 + good)];
            const has = Array.from({ length: all.length + 1 }, (_, i) => rom.byte(at + i));
            expect(has.slice(-1)).toEqual([0xff]);
            expect(sorted(has.slice(0, -1))).toEqual(sorted(all));
        });
        SPELLS.forEach(({ who, index, label }, i) => {
            const nth = SPELLS.slice(0, i).filter(s => s.who === who && s.index === index).length;
            const n = (index > 6 ? 36 : index * 6) + (who === 2 ? 3 : 0) + nth;
            expect(SPELL_WORDS[i]?.slice(0, 2)).toEqual([label, rom.byte(0xd02adf + n * 64)]);
        });
    });

    it('MANA-72: what an enemy may leave is what their cards say, from there and back', () => {
        const { rom } = new Maps(read());
        const left = [...TOLD_FOES.keys()].flatMap(kind =>
            (dropsOf(rom, kind) ?? []).flatMap(({ itemId }) => itemId ?? []),
        );
        const told = [...ON_FOES.goods.map(goodId), ...ON_FOES.armor.map(armorId)];
        expect([...new Set(left)].sort()).toEqual(told.sort());
    });

    it('MANA-78: everything Items may show has its own small picture, in colour', () => {
        const pictures = itemPictures(new Maps(read()).rom);
        expect(pictures.map(p => p.kind === 'image' && p.id).sort()).toEqual(
            pack.catalogue.items.map(({ id }) => id).sort(),
        );
        const icons = new Set(pack.catalogue.items.map(({ icon }) => icon));
        for (const picture of pictures) {
            expect(isValidAssetOutput(picture)).toBe(true);
            if (picture.kind !== 'image') continue;
            expect(icons.has(picture.id)).toBe(true);
            const drawn = Array.from({ length: 256 }, (_, i) => picture.pixels[i * 4 + 3]).filter(
                Boolean,
            );
            expect(drawn.length, picture.id).toBeGreaterThan(40);
            expect(drawn.length, picture.id).toBeLessThan(256);
        }
        /* a kind's nine share shapes, not one: a picture read from the wrong place is the same for all */
        const looks = pictures.flatMap(p =>
            p.kind === 'image' ? [Buffer.from(p.pixels).toString('hex')] : [],
        );
        expect(new Set(looks).size).toBeGreaterThan(120);
    });

    it(
        'MANA-79: what tells that they have been to a place is moved there by something on its own maps, and nowhere else',
        () => {
            const events = new Events(new Maps(read()));
            let asked = 0;
            for (const { id } of GAZETTEER) {
                const when = reachedWhen(id);
                if (!when) continue;
                /* each sign by itself, so one that nothing moves can't hide behind another */
                for (const sign of 'any' in when ? when.any : [when]) {
                    asked++;
                    expect(events.placesThatTick(sign), `${id} ${JSON.stringify(sign)}`).toEqual([
                        id,
                    ]);
                }
            }
            expect(asked).toBeGreaterThan(45);
        },
        ALL_MS,
    );

    it(
        'MANA-73: what tells that they have come to a shop or a smith is set elsewhere for eight places, each known',
        () => {
            const events = new Events(new Maps(read()));
            const setIn = new Map<string, string>();
            for (const { map, since } of [...KEEPERS, ...SMITHS]) {
                if (since === null) continue;
                const ends = typeof since === 'string' ? isOver(since) : [within(since)];
                const { place } = need(partOf(map), `map ${map}`);
                expect(ends, place).toHaveLength(1);
                const places = ends.flatMap(end => events.placesThatTick(end));
                expect(places.length, place).toBeGreaterThan(0);
                if (!places.includes(place)) setIn.set(place, places.join());
            }
            /* README.md, “Limitations”: one who went by the place is told of its shop all the same */
            expect(Object.fromEntries(setIn)).toEqual({
                nekos: 'iron-ship,tree-palace,water-palace',
                pandora: 'haunted-forest,pandora-castle,pandora-ruins',
                kippo: 'gaias-navel,iron-ship,tree-palace,water-palace',
                kakkara: 'desert,sandship',
                todo: 'ice-castle',
                'frosty-forest': 'ice-castle',
                mandala: 'dark-palace,pure-land,tree-palace',
                'mountain-road': 'dark-palace,pure-land,tree-palace',
            });
        },
        ALL_MS,
    );

    it('MANA-86, MANA-88: the picture of the screen shows each part where its page says, and every small picture is drawn', () => {
        const maps = new Maps(read());
        const drawn = onScreenPicture(maps);
        if (drawn.kind !== 'image') throw new Error('no picture');
        expect([drawn.id, drawn.width, drawn.height]).toEqual([
            ON_SCREEN_ICON,
            SCREEN.width * 2,
            SCREEN.height * 2,
        ]);
        /* black lines and white figures are in no ground of that map */
        const dotAt = (x: number, y: number) => {
            const at = (y * 2 * drawn.width + x * 2) * 4;
            return [...drawn.pixels.subarray(at, at + 3)].join();
        };
        const { face, gauge } = AT_SCREEN;
        expect(dotAt(face.x, face.y + 8)).toBe('232,152,16');
        expect(dotAt(gauge.x + 2, gauge.y + 3)).toBe('255,246,222');
        /* and the ground shows through the gauge */
        expect(dotAt(gauge.x + 30, gauge.y + 4)).not.toBe('255,246,222');
        const figures = Array.from({ length: 50 * 5 }, (_, i) =>
            dotAt(AT_SCREEN.hp.x + (i % 50), AT_SCREEN.hp.y + Math.floor(i / 50)),
        );
        expect(figures.filter(dot => dot === '255,255,255').length).toBeGreaterThan(60);
        const looks = lookPictures(maps.rom);
        expect(new Set(looks.map(({ id }) => id)).size).toBe(looks.length);
        expect(looks.map(({ id }) => id).sort()).toEqual(
            [...new Set([...LOOK_KINDS, ...CAST_KINDS, ...KEPT_LOOKS])].map(lookId).sort(),
        );
    });

    it(
        'MANA-47, MANA-79: a map in no place that ticks something, or that replays what did, is one of three, each of which still does',
        () => {
            const maps = new Maps(read());
            const events = new Events(maps);
            const signs = GAZETTEER.flatMap(({ id }) => reachedWhen(id) ?? []);
            const all = [...allThatTick(maps).values(), ...signs];
            const ticks = (map: number): boolean =>
                all.some(condition => events.thatTick(condition, [map]).length > 0);
            /* every other one is walked with the rest, and would be named there */
            expect([...PASSED_BY.keys()].filter(ticks)).toEqual([8, 15, 253]);
            expect(WALKED.filter(map => !partOf(map) && ticks(map))).toEqual([]);
            expect(WALKED).toHaveLength(507);
            /* the one fight is gone on to from the fortress alone */
            const FIGHT = 1060;
            expect(WALKED.filter(map => events.comesTo(map, FIGHT).length > 0)).toEqual([249]);
            expect(partOf(249)?.place).toBe('mana-fortress');
        },
        ALL_MS,
    );

    it('MANA-75: the ship has set them down once its mark is at 14, which only the scene in the desert does', () => {
        const events = new Events(new Maps(read()));
        /* the value that ends the fight can still be had on board */
        expect(events.placesThatTick(atLeast(0x28, 12))).toContain('sandship');
        /* 296 adds one as somebody rejoins on board, early on: the walk lets it start from any value */
        expect(events.thatTick(atLeast(0x28, 14))).toEqual(['296', '2a8']);
        expect(WALKED.filter(map => events.comesTo(map, 0x2a8).length > 0)).toEqual([91]);
        /* and the way on from there is the open desert, not the deck */
        const maps = new Maps(read());
        const LAST = 0x194;
        expect(partOf(doorAt(maps.rom, LAST).map)?.place).toBe('desert');
    });

    it('MANA-84: the castle’s mark is high before the invitation, and not again after it', () => {
        const events = new Events(new Maps(read()));
        const { rom } = new Maps(read());
        const bytes = (at: number, length: number) =>
            Array.from({ length }, (_, i) => rom.byte(at + i));
        /* only the first look at Northtown sets it to 14, and only while the next mark is at 0 to 2 */
        const [LOOK, SETS, INVITED] = [1569, 1608, 1297];
        expect(events.thatTick(within({ mark: 0x34, least: 14, most: 14 }))).toEqual([
            `${SETS.toString(16)} arrival`,
        ]);
        expect(bytes(events.startOf(SETS), 3)).toEqual([0x30, 0x34, 14]);
        expect(bytes(events.startOf(LOOK), 12).join()).toContain(
            [0x42, 0x32, 0x02, 0x20 | (SETS >> 8), SETS & 0xff].join(),
        );
        /* the invitation moves that mark on to 3 and sets this one back */
        const invited = bytes(events.startOf(INVITED), 900).join();
        expect(invited).toContain([0x30, 0x32, 3, 9, 0x30, 0x34, 0].join());
    });

    it('MANA-84: nobody gets by the guard to Northtown before Mara has told of her husband and herself', () => {
        const events = new Events(new Maps(read()));
        const { rom } = new Maps(read());
        const [TELLS, GUARD] = [0x399, 0x3a3];
        const at = events.startOf(GUARD);
        const first = Array.from({ length: 7 }, (_, i) => rom.byte(at + i));
        /* at 2 or more he lets you try, and else sends you away */
        expect(first).toEqual([0x42, 0x30, 0x2f, 0x13, 0xa4, 0x15, 0xb1]);
        expect(events.thatTick(atLeast(0x30, 2))).toEqual([TELLS.toString(16)]);
    });

    it('MANA-83, MANA-87: what is said of the gauge, of skill and of three spells is what the program does', () => {
        const { rom } = new Maps(read());
        const has = (at: number, ...order: number[]) =>
            expect(
                order.map((_, i) => rom.byte(at + i)),
                at.toString(16),
            ).toEqual(order);
        /* a weapon that still recharges halves the percentage that decides whether a blow hits, and how hard */
        has(0xc0509d, 0xb9, 0xed, 0xe1, 0xf0, 0x05, 0xa5, 0x8d, 0x4a, 0x85, 0x8d);
        /* 9 less the skill there is, and half of that for the other two */
        has(0xc04358, 0xa9, 9, 0x38, 0xf9, 0x9c, 0xe1, 0x85, 0xa6);
        has(0xc04372, 0x20, 0xb7, 0x43, 0x46, 0xa6);
        /* at 99 a weapon does, whatever its level, but for the eighth, where the points stand still */
        has(0xc043ac, ...new Array<number>(9).fill(99));
        has(
            0xc043f7,
            0xb9,
            0xd0,
            0xe1,
            0x18,
            0x65,
            0xa6,
            0x85,
            0xd0,
            0xa4,
            0xcc,
            0xa5,
            0xd0,
            0xc5,
            0xd8,
            0x90,
        );
        /* one above how often this kind was forged, nothing is added and the points are nought */
        has(0xc043da, 0xbd, 0xb0, 0xcf, 0x1a, 0x85, 0xb0);
        has(0xc043e4, 0xb9, 0x9c, 0xe1, 0xc5, 0xb0, 0xd0, 0x05, 0x64, 0xd0, 0x4c);
        has(0xc0440a, 0xc9, 8);
        has(0xd04e01, 0xb9, 0xd8, 0xe1);
        /* at 100 a spirit's magic goes up a level */
        has(0xd04e0b, 0xc9, 100, 0x90);
        /* Mana Magic, either half: nothing unless the first of them holds a sword */
        for (const at of [0xc8ecea, 0xc8ed68])
            has(at, 0xa6, 0x85, 0xad, 0xe4, 0xe1, 0xc9, 1, 0xf0, 1, 0x60);
        /* Silence confuses, and Change Form makes another shape of an enemy */
        expect([0x14, 0x18].map(spell => rom.word(0xd02add + spell * 64))).toEqual([0x80, 0x800]);
    });

    it('MANA-80: who is said to save the game does, and nobody else but on the way through the Pure Land', () => {
        /* “Save your game”, with a yes and a no */
        const SAVE = 0x50;
        const maps = new Maps(read());
        const events = new Events(maps);
        const found = new Set<string>();
        for (const map of WALKED)
            for (const event of events.comesTo(map, SAVE))
                found.add(`${partOf(map)?.place ?? 'nowhere'} ${map} ${event}`);
        const told = [...KEEPERS.filter(({ saves }) => saves), ...INNS].map(
            ({ map, event }) => `${need(partOf(map), `${map}`).place} ${map} ${event}`,
        );
        const onTheWay = [...found].filter(line => line.startsWith('pure-land '));
        expect(onTheWay).toHaveLength(3);
        expect([...found].filter(line => !onTheWay.includes(line)).sort()).toEqual(told.sort());
    });

    it('MANA-75: a keeper’s mark is on the Map for as long as they are there and at work', () => {
        const maps = new Maps(read());
        const pins = GAZETTEER.flatMap(({ parts }) => parts)
            .filter(({ map }) => map !== NO_LIST)
            .flatMap(part => thingPins(maps, part));
        for (const { id, isOpen, namedWhen } of STANDS)
            expect(pins.find(pin => pin.id === id)?.hiddenWhen, id).toEqual(
                namedWhen
                    ? { not: isOpen ? { all: [isOpen, namedWhen] } : namedWhen }
                    : isOpen && { not: isOpen },
            );
        expect(STANDS.filter(({ isOpen }) => isOpen).length).toBeGreaterThan(5);
    });

    it('MANA-104: who sells, lets a bed or forges is a spot with its word, drawn as who stands there by a picture the build makes', () => {
        const maps = new Maps(read());
        const pins = GAZETTEER.flatMap(({ parts }) => parts)
            .filter(({ map }) => map !== NO_LIST)
            .flatMap(part => thingPins(maps, part));
        const made = new Set(lookPictures(maps.rom).map(one => ('id' in one ? one.id : '')));
        for (const { id, map, event, looks, what } of KEPT) {
            const here = maps.things(map).filter(one => (one.event & 0x7ff) === event);
            expect(
                here.map(({ kind }) => kind),
                id,
            ).toContain(looks);
            const pin = need(
                pins.find(one => one.id === id),
                id,
            );
            /* a person's name is drawn only close by, a spot's at every zoom */
            expect(pin.kind, id).toBe('entry');
            expect(pin.category, id).toBe(`${what}s`);
            const icon = findPinIconAt(pin, KEPT_PICTURES, undefined);
            expect(icon, id).toBe(`look-${looks}`);
            expect(made.has(icon ?? ''), id).toBe(true);
        }
    });

    it('MANA-104: a cat is a shop until they have come to the first one, and never both', () => {
        const maps = new Maps(read());
        const cats = KEEPERS.filter(({ isNeko }) => isNeko);
        const labelsAt = (map: number, event: number, state: GameState): string[] =>
            thingPins(maps, need(partOf(map), `map ${map}`))
                .filter(({ id }) => id.startsWith(`shop-${map}-${event}`))
                .filter(({ hiddenWhen }) => !hiddenWhen || evaluate(hiddenWhen, state) !== 'met')
                .map(({ label }) => label);
        const first = need(cats[0], 'no cat');
        const at = (map: number, marks: ReadonlyMap<number, number>): GameState => ({
            ...stateWith(marks),
            locationId: need(partOf(map), `map ${map}`).place,
        });
        expect(labelsAt(first.map, first.event, at(first.map, new Map()))).toEqual(['Neko']);
        for (const { map, event, open } of cats.slice(1)) {
            const mark = open?.[0];
            const there = new Map(mark ? [[mark.mark, mark.least] as const] : []);
            expect(labelsAt(map, event, at(map, there)), `${map}`).toEqual(['Shop']);
            expect(
                labelsAt(map, event, at(map, new Map([...there, [0x11, 15]]))),
                `${map}`,
            ).toEqual(['Neko']);
        }
    });

    it('MANA-76: the chests listed are those on the maps, by the same marks', () => {
        const maps = new Maps(read());
        const pins = GAZETTEER.flatMap(({ id, parts }) =>
            parts
                .filter(({ map }) => map !== NO_LIST)
                .flatMap(part => thingPins(maps, part))
                .flatMap(pin => (pin.category === 'chests' ? [{ place: id, ...pin }] : [])),
        );
        const listed = need(
            pack.catalogue.collectibles.find(({ id }) => id === 'chests')?.entries,
            'no list',
        );
        expect(listed.map(e => [e.locationId, e.pinId, e.collectedBy])).toEqual(
            expect.arrayContaining(pins.map(p => [p.place, p.id, p.collectedBy])),
        );
        expect(listed).toHaveLength(pins.length);
    });
});
