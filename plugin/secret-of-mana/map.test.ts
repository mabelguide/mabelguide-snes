import { reachedWhen } from './reached.js';
import { evaluate, isValidAssetOutput, type AssetOutput, type Condition } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import {
    blocksIn,
    fileOf,
    LOG,
    madeUpCartridge,
    OPENED,
    ROWS,
    SMALL,
    STREAM,
    WAY,
    word,
} from './cartridge.fixtures.js';
import { OUTLINE } from './colours.js';
import { secretOfManaExtractor } from './extractor.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { Maps } from './maps.js';
import { mixed } from './paint.js';
import { SHEET, type Layer } from './pieces.js';
import { wayName } from './place-map.js';
import { stateWith } from './story.fixtures.js';
import { cameFrom } from './way-back.js';
import { waysOverTime } from './ways.js';

const bytes = madeUpCartridge();
const file = fileOf(bytes);
const extractor = secretOfManaExtractor();
const FIRST = 'below-the-falls';
const cache = new Map<string, AssetOutput[]>();
const built = (id: string): AssetOutput[] => {
    const outputs = cache.get(id) ?? extractor.buildAsset(id, [file]);
    cache.set(id, outputs);
    return outputs;
};
const mapOf = (id: string) => {
    const found = built(id).find(o => o.kind === 'location');
    const location = need(found?.kind === 'location' ? found.location : null, `no ${id}`);
    return { name: location.name, layers: need(location.map, 'no map').layers };
};
const floorOf = (map: number) =>
    need(
        mapOf(FIRST).layers.find(l => l.rooms?.includes(map)),
        `no floor of map ${map}`,
    );
const pinsOf = (map: number) => floorOf(map).landmarks.filter(l => l.kind !== 'calibration');
const pictureOf = (place: string, id: string) => {
    const found = built(place).find(o => o.kind === 'image' && o.id === id);
    return need(found?.kind === 'image' ? found : null, `no picture of ${id}`);
};
const outlineOf = (place: string, id: string) => {
    const found = built(place).find(o => o.kind === 'floorplan' && o.id === id);
    return need(found?.kind === 'floorplan' ? found.drawing : null, `no outline of ${id}`);
};
const pathOf = (place: string, id: string, fill: string): string[] =>
    outlineOf(place, id)
        .layers.filter(l => l.fill === fill)
        .flatMap(l => l.paths);
const pixel = ({ pixels, width }: ReturnType<typeof pictureOf>, x: number, y: number) => [
    ...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 3),
];
const [RED, GREEN, BLUE, WHITE] = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 255],
];
const fieldsIn = ({ fields, across, down }: Layer): number[] =>
    Array.from(
        { length: across * down },
        (_, i) => fields[Math.floor(i / across) * SHEET + (i % across)] ?? -1,
    );

describe('a piece of a map', () => {
    /* four across and two down, the way the game packs its fields */
    const unpacked = (packed: readonly number[], parts: readonly number[] = []): number[] => {
        const rom = bytes.slice();
        rom.set([6 | (parts.length > 0 ? 1 : 0), 2, ...parts, ...packed], 0xcd1000 - 0xc00000);
        return fieldsIn(need(new Maps(rom).layers(STREAM, () => 0)[0], 'no layer'));
    };
    it.each<[string, number[], number[]]>([
        ['as they are', [1, 2, 3, 4, 5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8]],
        ['the last one again', [9, 0xc6], [9, 9, 9, 9, 9, 9, 9, 9]],
        ['the one before it again', [9, 8, 0xc9, 1, 2, 3, 4], [9, 8, 9, 9, 1, 2, 3, 4]],
        ['the row above', [1, 2, 3, 4, 0xe4], [1, 2, 3, 4, 1, 2, 3, 4]],
        ['the row above, told long', [1, 2, 3, 4, 0xe0, 3], [1, 2, 3, 4, 1, 2, 3, 4]],
        ['from a few back', [1, 2, 3, 0xe9, 4], [1, 2, 3, 1, 2, 3, 1, 2]],
        ['counting up', [5, 0xf1, 0xf1, 0xf2], [5, 6, 7, 8, 9, 10, 11, 12]],
        ['counting up, told long', [5, 0xf0, 6], [5, 6, 7, 8, 9, 10, 11, 12]],
        ['counting down', [9, 0xf0, 0x86], [9, 8, 7, 6, 5, 4, 3, 2]],
    ])('MANA-02: %s', (_, packed, out) => {
        expect(unpacked(packed)).toEqual(out);
    });

    it('MANA-02: small parts of it are laid where it says', () => {
        /* one part, two by two, with fields 7, 8, 9 and 10 */
        const part = [0x11, 7, 8, 9, 10, 0xff];
        expect(unpacked([0xf8, 1, 2, 3, 4, 5, 6, 0xf8 - 0xf8 + 11], part)).toEqual([
            7, 8, 2, 3, 9, 10, 6, 11,
        ]);
    });
});

describe('the parts to build', () => {
    it('MANA-01: are the places of the game and the world, told by number only', () => {
        const { assets, notes } = extractor.listAssets([fileOf(bytes, 'x.bin'), file], 'folder');
        expect(notes).toEqual([]);
        /* the world, and six that belong to no place: the list of enemies and five of pictures */
        expect(assets).toHaveLength(GAZETTEER.length + 7);
        expect(assets[0]).toEqual({ id: FIRST, label: 'Maps 1', locations: [FIRST] });
        expect(assets.at(-7)).toEqual({ id: 'world', label: 'The world', locations: ['world'] });
        expect(assets.slice(-6).map(({ id }) => id)).toEqual([
            'enemies',
            'enemy-pictures',
            'people-pictures',
            'item-pictures',
            'looks',
            'screen-picture',
        ]);
        /* MANA-79: and says what of the save tells that they have been there */
        const place = built(FIRST).find(output => output.kind === 'location');
        expect(place?.kind === 'location' && place.location.reachedWhen).toEqual(
            need(reachedWhen(FIRST), 'a step is done there'),
        );
        for (const id of [FIRST, ...assets.slice(-5).map(one => one.id)])
            for (const output of built(id)) expect(isValidAssetOutput(output)).toBe(true);
        expect(() => built('nowhere')).toThrow(/no part called nowhere/);
    });

    it.each([
        [0xffc0, 'another game'],
        [0xffdb, 'another pressing'],
        [0xffde, 'a changed one'],
    ])('MANA-05: no other file is taken: %i, %s', at => {
        const other = bytes.slice();
        other[at] = (other[at] ?? 0) + 1;
        const { assets, notes } = extractor.listAssets([fileOf(other)], 'folder');
        expect(assets).toEqual([]);
        expect(notes[0]).toMatch(/No US cartridge/);
        expect(() => extractor.buildAsset(FIRST, [fileOf(other)])).toThrow(/no cartridge/);
    });
});

describe('a map', () => {
    it('MANA-01: is a floor of its place, found by the number the running game has', () => {
        const { name, layers } = mapOf(FIRST);
        expect(name).toBe('Below the Falls');
        expect(layers.map(l => [l.name, l.rooms])).toEqual([
            ['The fallen log', [LOG]],
            ['The stream', [STREAM]],
            ['The way home 1', [WAY]],
            ['The way home 2', [SMALL]],
        ]);
    });

    it('MANA-02: is drawn block by block, a dot of the game to a dot', () => {
        const picture = pictureOf(FIRST, `map-${STREAM}`);
        expect([picture.width, picture.height]).toEqual([64, 64]);
        expect(pixel(picture, 0, 0)).toEqual(RED);
        expect(pixel(picture, 32, 15)).toEqual(WHITE);
        expect(pixel(picture, 48, 0)).toEqual(RED);
        expect(pixel(picture, 0, 16)).toEqual(GREEN);
    });

    it('MANA-02: with two layers is mixed the way its screen says, and where nothing is, seen through', () => {
        const picture = pictureOf(FIRST, `map-${SMALL}`);
        /* green and blue over red, half and half; and the hole has nothing to mix */
        expect(pixel(picture, 0, 0)).toEqual([123, 123, 0]);
        expect(pixel(picture, 16, 0)).toEqual([123, 0, 123]);
        expect(pixel(picture, 32, 0)).toEqual([0, 0, 0]);
    });

    it.each([
        ['added', 0x7c00, 0x001f, 0, false, 0x7c1f],
        ['added, no brighter than can be', 0x001f, 0x001f, 0, false, 0x001f],
        ['halved', 0x001e, 0, 0, true, 0x000f],
        ['taken away, no darker than black', 0x0005, 0x001f, 0x80, false, 0],
    ])('MANA-02: colours are %s', (_, a, b, mix, isHalved, out) => {
        expect(mixed(a, b, mix, isHalved)).toBe(out);
    });

    it('MANA-03: a layer that drifts over it by itself is left out: a cloud’s shadow lies nowhere', () => {
        const rom = bytes.slice();
        /* the first way of moving: the first layer goes by itself */
        rom.set([0, 1, 0, 0], 0x080000);
        const maps = new Maps(rom);
        expect(maps.standing(SMALL, () => 0).map(l => l !== null)).toEqual([false, true]);
        /* one that isn't mixed is the ground, and stays */
        expect(maps.standing(STREAM, () => 0)[0]).not.toBeNull();
    });

    it('MANA-04: is as the story finds it, and pieces hang on marks', () => {
        const maps = new Maps(bytes);
        const at = (value: number) =>
            fieldsIn(need(maps.layers(LOG, f => (f === OPENED ? value : 0))[0], 'no layer'));
        const [closed, open] = [blocksIn(['GG', 'GG']), blocksIn(['GM', 'GG'])];
        expect([0, 1, 2, 3, 4].map(at)).toEqual([closed, closed, open, open, closed]);
        expect(pixel(pictureOf(FIRST, `map-${LOG}`), 16, 0)).toEqual(GREEN);
    });

    it('MANA-06: is no bigger than where one can stand, and what one sees from there', () => {
        const floor = floorOf(SMALL);
        /* three fields and eight more, of thirty */
        expect(pictureOf(FIRST, `map-${SMALL}`).width).toBe(11 * 16);
        expect(floor.viewBox).toEqual([22, 2]);
        expect(outlineOf(FIRST, `map-${SMALL}`)).toMatchObject({ width: 22, height: 2 });
    });

    it('MANA-06: cut or not, a spot falls on its own spot of the picture', () => {
        const rom = bytes.slice();
        /* the same map with its ground at 20 and 21, so that twelve fields are cut off at its left */
        rom.set(blocksIn(['.'.repeat(20) + 'GG' + '.'.repeat(8)]), 0x0d1402);
        const outputs = secretOfManaExtractor().buildAsset(FIRST, [fileOf(rom)]);
        const found = outputs.find(o => o.kind === 'location');
        const layers = found?.kind === 'location' ? found.location.map?.layers : undefined;
        const floor = need(
            layers?.find(l => l.rooms?.includes(SMALL)),
            'no floor',
        );
        /* adding nothing turns a -0 into 0 */
        expect(floor.affine.map(n => n + 0)).toEqual([0.125, 0, -24, 0, -0.125, 0]);
        expect(floor.viewBox).toEqual([36, 2]);
        const [a, , c] = floor.affine;
        /* the middle of field 20 is eight fields and a half from the picture's left */
        expect(a * (20.5 * 16) + c).toBe(8.5 * 2);
    });

    it('MANA-07: its outline has the ground, both levels, stairs, bushes, slants and doors', () => {
        const paths = (fill: string) => pathOf(FIRST, `map-${STREAM}`, fill);
        expect(paths(OUTLINE.stairs)).toHaveLength(1);
        expect(paths(OUTLINE.level)[0]).toMatch(/^M2 4/);
        expect(paths(OUTLINE.blocked)[0]).toMatch(/^M6 4/);
        /* the solid half of the slanting field, from its upper left corner down and along */
        expect(paths(OUTLINE.wall).at(-1)).toBe('M4 4v2h2Z');
        /* the door in the wall, the field that sets off an event with a door, and the way back */
        const doors = paths(OUTLINE.door).join('');
        for (const at of ['M4 0', 'M2 2', 'M0 6']) expect(doors).toContain(at);
    });
});

describe('the ways out', () => {
    it('MANA-10: lead where the game’s own doors do, by name', () => {
        const named = pinsOf(STREAM).map(({ label, world, area, opensPlace }) => ({
            label,
            at: [world[0], world[2]],
            area,
            opensPlace,
        }));
        expect(named).toEqual([
            { label: 'To Potos Village', at: [40, -8], area: 'potos', opensPlace: 'potos' },
            { label: 'To: The way home 1', at: [24, -24], area: undefined, opensPlace: undefined },
            {
                label: 'Back the way you came',
                at: [8, -56],
                area: undefined,
                opensPlace: undefined,
            },
            /* where the first step is done */
            { label: 'The old sword', at: [504, -952], area: undefined, opensPlace: undefined },
        ]);
    });

    it('MANA-82: a tap goes to the floor it comes out on, in this place or in the next', () => {
        const [out, home, back] = pinsOf(STREAM);
        const floorOf = (name: string) =>
            need(
                partOf(STREAM) && GAZETTEER.find(p => p.id === 'below-the-falls'),
                'no place',
            ).parts.find(part => part.name === name)?.map;
        expect(out?.opensFloor).toMatch(/^map-\d+$/);
        expect(partOf(Number(out?.opensFloor?.slice('map-'.length)))?.place).toBe('potos');
        expect(home?.opensFloor).toBe(`map-${floorOf('The way home 1')}`);
        /* and nowhere where only the running game knows */
        expect(back).not.toHaveProperty('opensFloor');
    });

    it('MANA-14: are there only while the story has them there', () => {
        const rom = bytes.slice();
        /* the piece laid while the mark is 2 or 3 has a way back, and the mark is one that is sent */
        expect([rom[0x08581a], rom[0x0d1502]]).toEqual([OPENED, 10]);
        rom.set([0x21], 0x08581a);
        rom.set([8], 0x0d1502);
        const [way, ...others] = waysOverTime(new Maps(rom), LOG, 0, [0x21]);
        expect([way?.x, way?.y, others]).toEqual([1.5, 0.5, []]);
        const shown = Array.from({ length: 16 }, (_, value) => value).filter(value => {
            const state = stateWith(new Map([[0x21, value]]));
            return evaluate(need(way?.when, 'always there'), state) === 'met';
        });
        expect(shown).toEqual([2, 3]);
        /* one that goes when the piece is laid over it */
        rom.set([8], 0x0d1102 + 1);
        rom.set([1], 0x0d1502);
        const [gone] = waysOverTime(new Maps(rom), LOG, 0, [0x21]);
        const status = (value: number) =>
            evaluate(need(gone?.when, 'always there'), stateWith(new Map([[0x21, value]])));
        expect([0, 1, 2, 3, 4].map(status)).toEqual(['met', 'met', 'unmet', 'unmet', 'met']);
    });

    it('MANA-10: say what they can where the story decides', () => {
        const here = need(partOf(STREAM), 'no part');
        expect(wayName(here, { to: [131, 258] })).toBe('To Potos Village');
        expect(wayName(here, { to: [131, 16] })).toBe('A way on');
        /* a scene nobody walks about in, or this place itself, on the way to another */
        expect(wayName(here, { to: [131, 8] })).toBe('To Potos Village');
        expect(wayName(here, { to: [WAY, 131] })).toBe('To Potos Village');
        expect(wayName(here, { to: [8, WAY] })).toBe('To: The way home 1');
        expect(wayName(here, { to: [8] })).toBe('A way on');
        expect(wayName(here, { to: [STREAM] })).toBe('To another part of this floor');
    });

    describe('one that only leads back', () => {
        /* two rooms side by side, a wall between them, each with its way back in the lower row */
        const across = 5;
        const fields = [...'GG#GGGG#GG'].map(f => ({
            kind: f === '#' ? ('wall' as const) : ('ground' as const),
            corner: null,
        }));
        const wayAt = (field: number) => ({ x: 0, y: 0, to: [], fields: [field] });
        const left = { way: wayAt(5), fields, across };
        const right = { way: wayAt(9), fields, across };
        const entry = (from: number, x: number, y: number) => ({ from, map: STREAM, x, y });

        it('MANA-10: has the name of the one map its room is entered from', () => {
            const entries = [entry(WAY, 1, 0), entry(WAY, 0, 1), entry(LOG, 3, 0)];
            expect(cameFrom(entries, STREAM, left)).toEqual([WAY]);
            expect(cameFrom(entries, STREAM, right)).toEqual([LOG]);
            expect(cameFrom(entries, LOG, left)).toEqual([]);
        });

        it('MANA-10: has none where the room is entered from several', () => {
            const entries = [entry(WAY, 1, 0), entry(LOG, 0, 1)];
            expect(cameFrom(entries, STREAM, left)).toEqual([]);
        });

        it('MANA-10: asks for the whole map where nothing leads into the room', () => {
            const inside = entry(STREAM, 3, 0);
            expect(cameFrom([inside, entry(WAY, 9, 9)], STREAM, left)).toEqual([WAY]);
            expect(cameFrom([entry(LOG, 3, 1), entry(WAY, 9, 9)], STREAM, left)).toEqual([]);
            /* and it is from elsewhere on its own map only where that leads into the room */
            expect(cameFrom([inside], STREAM, left)).toEqual([]);
            expect(cameFrom([inside], STREAM, right)).toEqual([STREAM]);
        });

        it('MANA-10: is named on the Map, by the door of somebody there', () => {
            const labels = (rom: Uint8Array) =>
                extractor
                    .buildAsset(FIRST, [fileOf(rom)])
                    .flatMap(o => (o.kind === 'location' ? (o.location.map?.layers ?? []) : []))
                    .filter(l => l.rooms?.includes(STREAM))
                    .flatMap(l => l.landmarks.map(pin => pin.label));
            expect(labels(bytes)).toContain('Back the way you came');
            const rom = bytes.slice();
            /* what a thing on the way home sets off goes through the door to the stream */
            rom.set([0x18, 2, 0], 0x0a1020);
            expect(labels(rom)).not.toContain('Back the way you came');
            expect(labels(rom).filter(label => label === 'To: The way home 1')).toHaveLength(2);
        });
    });

    it('MANA-11: one floor has one pin that opens a place, however many lead there', () => {
        const rom = bytes.slice();
        /* the two fields apart from each other both lead to the village, and the door elsewhere */
        rom.set([0x804, 0x803, 0x803].flatMap(word), 0x084800);
        const outputs = secretOfManaExtractor().buildAsset(FIRST, [fileOf(rom)]);
        const found = outputs.find(o => o.kind === 'location');
        const pins =
            found?.kind === 'location' ? found.location.map?.layers.flatMap(l => l.landmarks) : [];
        expect(pins?.filter(p => p.area === 'potos')).toHaveLength(2);
        expect(pins?.filter(p => p.opensPlace === 'potos')).toHaveLength(1);
    });
});

describe('what stands on a map', () => {
    const pinOf = (id: string) =>
        need(
            pinsOf(WAY).find(p => p.id === id),
            `no ${id}`,
        );
    const at = (condition: Condition | undefined, mark: number) =>
        [0, 1, 2, 3].map(value =>
            evaluate(need(condition, 'no condition'), stateWith(new Map([[mark, value]]))),
        );

    it('MANA-50: a chest with a mark of its own is ticked by it, and says what is in it', () => {
        const first = pinOf(`chest-${WAY}-${0x680}`);
        expect(first).toMatchObject({ holds: '300 GP', world: [24, 0, -8], category: 'chests' });
        expect(at(first.collectedBy, 0xd0)).toEqual(['unmet', 'met', 'met', 'met']);
        expect(first.hiddenWhen).toBeUndefined();
        /* one the story puts there later is marked once it stands */
        const later = pinOf(`chest-${WAY}-${0x681}`);
        expect(later.holds).toBe('Whip');
        expect(at(later.hiddenWhen, 0xd9)).toEqual(['met', 'unmet', 'unmet', 'unmet']);
        expect(at(later.collectedBy, 0xd9)).toEqual(['unmet', 'unmet', 'met', 'met']);
    });

    it('MANA-50: one the game shuts is ticked only when opened, and not marked once shut', () => {
        const pin = pinOf(`chest-${WAY}-${0x682}`);
        expect(at(pin.collectedBy, 0xdd)).toEqual(['unmet', 'met', 'unmet', 'unmet']);
        expect(at(pin.hiddenWhen, 0xdd)).toEqual(['unmet', 'unmet', 'met', 'met']);
        expect(pin.context).toMatch(/front hall/);
    });

    it('MANA-51: one with an orb goes by the count, never ticked, and says until when it stands', () => {
        const orb = pinOf(`chest-${WAY}-${0x670}`);
        expect(orb.collectedBy).toBeUndefined();
        expect(at(orb.hiddenWhen, 0xb8)).toEqual(['unmet', 'unmet', 'met', 'met']);
        expect(orb.holds).toBe('An orb for the Glove');
        expect(orb.context).toMatch(/until you have found 2 orbs of its kind/);
        const rom = bytes.slice();
        const mark = rom.indexOf(0xb8, 0x087800);
        rom.set([0xb9], mark);
        expect(() => secretOfManaExtractor().buildAsset(FIRST, [fileOf(rom)])).toThrow(
            /goes by mark 185/,
        );
    });

    it('MANA-52: a Mana Seed is one mark, however many ways it looks', () => {
        const seeds = pinsOf(WAY).filter(p => p.category === 'seeds');
        expect(seeds.map(p => [p.id, p.holds])).toEqual([[`seed-${WAY}`, undefined]]);
        expect(at(seeds[0]?.collectedBy, 0x90)).toEqual(['unmet', 'met', 'met', 'unmet']);
    });

    it('MANA-53: where a step is done is marked for Next alone', () => {
        const goal = pinsOf(STREAM).find(p => p.kind === 'objective');
        const id = `goal-${STREAM}-${0x103}`;
        expect(goal).toMatchObject({ id, goal: { locationId: FIRST, pinId: id } });
        const rom = bytes.slice();
        rom.set([4], rom.indexOf(3, rom.indexOf(59, 0x087800)));
        expect(() => secretOfManaExtractor().buildAsset(FIRST, [fileOf(rom)])).toThrow(
            /nothing on map 128/,
        );
    });
});

describe('the world', () => {
    it('MANA-12: is drawn from above, from its own tiles', () => {
        const picture = pictureOf('world', 'world');
        expect([picture.width, picture.height]).toEqual([4096, 4096]);
        expect(pixel(picture, 0, 0)).toEqual(WHITE);
        expect(pixel(picture, 8, 0)).toEqual(GREEN);
        expect(pixel(picture, 0, 255)).toEqual(GREEN);
        expect(pixel(picture, 0, 256)).toEqual(BLUE);
        expect(pixel(picture, 256, 0)).toEqual(BLUE);
    });

    it('MANA-12: its outline has the sea, and where one can come down', () => {
        expect(pathOf('world', 'world', OUTLINE.wall)).toEqual(['M0 0h2v2h-2Z']);
        expect(pathOf('world', 'world', OUTLINE.ground)[0]).toMatch(/^M2 0/);
        expect(pathOf('world', 'world', OUTLINE.water)[0]).toMatch(/^M64 0/);
    });

    it('MANA-13: has one sign for each place one comes down at, its name kept back', () => {
        const [floor] = mapOf('world').layers;
        const pins = need(floor, 'no floor').landmarks.filter(l => l.kind !== 'calibration');
        expect(pins.map(p => [p.label, p.world, p.area, p.opensPlace])).toEqual([
            ['Below the Falls', [128, 0, -128], FIRST, FIRST],
            ['Potos Village', [3200, 0, -3200], 'potos', 'potos'],
        ]);
    });
});

it('MANA-08: every map is in one place at most, and names of floors tell them apart', () => {
    for (const { id, parts } of GAZETTEER) {
        const names = parts.map(p => p.name);
        expect(new Set(names).size, id).toBe(names.length);
    }
    const all = GAZETTEER.flatMap(({ parts }) => parts.map(p => p.map));
    expect(new Set(all).size).toBe(all.length);
    expect(new Set(GAZETTEER.map(p => p.name)).size).toBe(GAZETTEER.length);
});

it('MANA-02: the made-up rows are read back as they were written', () => {
    const maps = new Maps(bytes);
    expect(new Cartridge(bytes, hirom).word(0xc0ffde)).toBe(0x51fc);
    expect(fieldsIn(need(maps.layers(STREAM, () => 0)[0], 'no layer'))).toEqual(
        blocksIn(ROWS.stream[0]),
    );
    expect(maps.things(STREAM)).toEqual([
        { flag: 16, least: 2, most: 5, x: 31, y: 59, looks: 6, kind: 1, event: 0x6103 },
    ]);
});
