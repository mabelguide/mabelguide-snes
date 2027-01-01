import fs from 'node:fs';
import { ActorNotesFileSchema, isValidAssetOutput, type MapLayer } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { foeKey, pictureId } from './actor-keys.js';
import { ROM as AT } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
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
import { foeNotes } from './foes.js';
import { foePictures, peoplePictures } from './pictures.js';
import { PEOPLE_KINDS, THINGS, TOLD_BY_EVENT } from './people.js';

import { nameIn } from './text.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { fieldsOf } from './ground.js';
import { Maps } from './maps.js';
import { pack } from './pack.js';
import { allThatTick, Events } from './ticked-by.fixtures.js';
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
    'step-sword': '103, 105 arrival, 10c, 112, 4e6 arrival',
    'step-home': '10c, 112, 4e6 arrival',
    'step-pit': '112, 4e6 arrival',
    'step-elder': '11b',
    'step-palace': '204, 20c, 36a, 4b3 arrival',
    'step-castle': '173, 180, 180 arrival, 186 floor, 187 floor, 193, 3f',
    'step-navel': '1b9, 1ba arrival, 20c, 36a, 4b3 arrival',
    'step-smith': '1b2, 1b9, 23c, 23d',
    'step-show': '173, 1ca, 1ce arrival, 1cf arrival, 1d0 arrival, 41, 42',
    'step-quake': '1b9, 1be arrival, 23c, 23d',
    'step-axe': '1b6, 1be arrival, 23c, 23d',
    'step-forest': '1db floor, 1dc, 1e7 arrival',
    'step-witch': '1ed, 689',
    'step-falls': '233, 581',
    'step-lava': '1d4, 22e, 236 arrival, 38',
    'step-earth': '4b3 arrival, 58b, 592, 5f9 floor',
    'step-ruins': '167, 16d, 173',
    'step-rope': '687',
    'step-thieves': '173, 36a',
    'step-return': '13e, ce, cf, d0',
    'step-upper': '24b, 24c floor, 259, 259 arrival, 259 floor, 25b',
    'step-moogles': '24c floor, 25b',
    'step-seasons': '219 floor, 251',
    'step-wind': '4b3 arrival, 58a, 5f9 floor',
    'step-west': '25b',
    'step-matango': '27c, 282, 287 arrival, 4e3, 532',
    'step-cave': '4e4, 532',
    'step-desert': '28b arrival, 291, 295 arrival, 296, 29c arrival, 2a1, 2a7, 2a8',
    'step-ship': '296, 2a1, 2a7, 2a8',
    'step-stove': '582',
    'step-ice': '66d',
    'step-fire': '4b3 arrival, 589, 5f9 floor',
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
            const by = [...allThatTick(maps)].map(([id, done]) => [
                id,
                events.thatTick(done).join(', '),
            ]);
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
            ];
            const lost = spoken.filter(([place, pin]) => {
                const there = need(floors.get(place ?? ''), `no place ${place}`);
                return pin !== undefined && !there.some(l => l.landmarks.some(p => p.id === pin));
            });
            expect(lost).toEqual([]);
            const of = (category: string) =>
                all.flatMap(l => l.landmarks.filter(p => p.category === category));
            expect([of('chests'), of('orbs'), of('people')].map(p => p.length)).toEqual([
                12, 21, 3,
            ]);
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
        const { rom } = new Maps(read());
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(JSON.stringify(foeNotes(rom))));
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
});
