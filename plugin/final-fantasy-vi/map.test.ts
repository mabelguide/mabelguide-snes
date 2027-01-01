import { isValidAssetOutput, type AssetOutput, type MapLandmark } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf, madeUpCartridge, pack } from './cartridge.fixtures.js';
import { finalFantasyViExtractor } from './extractor.js';
import { Rom, unpack } from './rom.js';
import { fullName } from './room-pins.js';

const bytes = madeUpCartridge();
const file = fileOf(bytes);
const extractor = finalFantasyViExtractor();
const built = (id: string): AssetOutput[] => extractor.buildAsset(id, [file]);
const layerOf = (outputs: readonly AssetOutput[], id: string) => {
    const found = outputs.find(o => o.kind === 'location' && o.id === id);
    return need(found?.kind === 'location' ? found.location.map?.layers[0] : null, `no ${id}`);
};
const pinsOf = (part: string, id: string): MapLandmark[] =>
    layerOf(built(part), id).landmarks.filter(l => l.kind !== 'calibration');
const pictureOf = (part: string, id: string) => {
    const found = built(part).find(o => o.kind === 'image' && o.id === id);
    return need(found?.kind === 'image' ? found : null, `no picture of ${id}`);
};
const pixel = ({ pixels, width }: ReturnType<typeof pictureOf>, x: number, y: number) => [
    ...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
];

describe('packed data', () => {
    it('is unpacked, repeats and all, past the end of the window', () => {
        const long = Array.from({ length: 9000 }, (_, i) => (i % 700 < 400 ? 7 : i & 0xff));
        const packed = pack(long);
        expect(packed.length).toBeLessThan(long.length);
        expect([...unpack(Uint8Array.from(packed.slice(2)))]).toEqual(long);
        expect(() => unpack(Uint8Array.of(0, 5))).toThrow(/middle of a repeat/);
        expect(() => new Rom(bytes).byte(0xf00000)).toThrow(/not in the cartridge/);
    });
});

describe('the parts to build', () => {
    it('FFVI-01: are each world and each map with rooms in it, by number only', () => {
        const { assets, notes } = extractor.listAssets(
            [fileOf(bytes, 'other.bin'), file],
            'folder',
        );
        expect(notes).toEqual([]);
        expect(assets.map(a => a.id)).toEqual([
            'world-1',
            'world-2',
            ...['icons', 'lists', 'foes', 'foes-0', 'foes-1', 'foes-2', 'foes-3'],
            'map-3',
            'map-4',
            'map-15',
        ]);
        expect(assets.find(a => a.id === 'map-3')?.locations).toEqual(['map-3-1-1', 'map-3-8-2']);
        expect(assets.map(a => a.label).join()).not.toMatch(/River|Ruin|Balance/);
        for (const { id } of assets)
            for (const output of built(id)) expect(isValidAssetOutput(output)).toBe(true);
        expect(() => built('map-5')).toThrow(/no part called map-5/);
    });

    it.each([
        [0xffc0, 'another game'],
        [0xffdb, 'the first pressing'],
        [0xffde, 'a changed one'],
    ])('FFVI-07: no other file is taken: %i, %s', at => {
        const other = bytes.slice();
        other[at] = 0;
        const { assets, notes } = extractor.listAssets([fileOf(other)], 'folder');
        expect(assets).toEqual([]);
        expect(notes[0]).toMatch(/version 1\.1/);
        expect(() => extractor.buildAsset('map-3', [fileOf(other)])).toThrow(/no cartridge/);
        expect(extractor.listAssets([fileOf(bytes.slice(0, 0x9000))], 'folder').assets).toEqual([]);
    });

    it('FFVI-07: a copier’s header before the cartridge is passed over', () => {
        const headed = new Uint8Array(bytes.length + 512);
        headed.set(bytes, 512);
        expect(extractor.listAssets([fileOf(headed)], 'folder').assets).toHaveLength(12);
    });
});

describe('a room', () => {
    it('FFVI-02: is a place of its own, and shows nothing of the room beside it', () => {
        const left = pictureOf('map-3', 'map-3-1-1');
        expect([left.width, left.height]).toEqual([5 * 16, 4 * 16]);
        /* the wall's green, the ground's red */
        expect(pixel(left, 0, 0)).toEqual([0, 255, 0, 255]);
        expect(pixel(left, 24, 24)).toEqual([255, 0, 0, 255]);
        const right = pictureOf('map-3', 'map-3-8-2');
        expect([right.width, right.height]).toEqual([6 * 16, 4 * 16]);
    });

    it('FFVI-03: its outline has the ground, the walls and the doors apart', () => {
        const plan = built('map-3').find(o => o.kind === 'floorplan');
        const layers = plan?.kind === 'floorplan' ? plan.drawing.layers : [];
        expect(layers).toHaveLength(3);
        expect(new Set(layers.map(l => l.fill)).size).toBe(3);
    });

    it('FFVI-04: a spot of the game falls on its own tile of the picture', () => {
        const { affine, name } = layerOf(built('map-3'), 'map-3-8-2');
        const [a, b, c, d, e, f] = need(affine, 'no affine');
        /* the tile 9,3 is the second across and the second down; two units a tile */
        const [x, z] = [9 * 16, -3 * 16];
        expect([a * x + b * z + c, d * x + e * z + f]).toEqual([2, 2]);
        expect(name).toBe('River Town');
    });

    it('FFVI-05: a room with no name of its own takes the nearest place’s', () => {
        expect(layerOf(built('map-4'), 'map-4-0-0').name).toBe('River Town');
    });

    it('FFVI-05: a map the game leaves out and we name keeps that, whatever is beside it', () => {
        expect(layerOf(built('map-15'), 'map-15-0-0').name).toBe('Chocobo Stable');
        expect(() => fullName({ id: 'map-9-0-0', names: [] })).toThrow(/map-9-0-0 has no name/);
    });
});

describe('what is marked', () => {
    it('FFVI-10: each way out says where it leads, opens it, and is held back until he was there', () => {
        const [inside, ...rest] = pinsOf('map-3', 'map-3-1-1').filter(p => p.kind === 'exit');
        expect(rest).toEqual([]);
        expect(inside).toMatchObject({
            label: 'To another part of River Town',
            area: 'map-3-8-2',
            opensPlace: 'map-3-8-2',
            world: [3.5 * 16, 0, -4.5 * 16],
        });
        const cave = pinsOf('map-4', 'map-4-0-0').filter(p => p.kind === 'exit');
        expect(cave.map(p => [p.label, p.opensPlace])).toEqual([
            ['To the World Map', 'world-1'],
            ['To another part of River Town', 'map-3-8-2'],
        ]);
        /* a doorway of six tiles is one pin, in its middle */
        expect(cave[1]?.world).toEqual([7 * 16, 0, -0.5 * 16]);
    });

    it('FFVI-10: a way out all round a place is marked on its longest side, not in its middle', () => {
        const sky = pinsOf('map-3', 'map-3-8-2').find(p => p.label === 'To the World Map');
        expect(sky?.world).toEqual([11 * 16, 0, -5.5 * 16]);
    });

    it('FFVI-11: a chest ticks from its own mark, and what it holds waits', () => {
        const chest = pinsOf('map-3', 'map-3-1-1').find(p => p.category === 'chests');
        expect(chest).toMatchObject({
            label: 'Chest',
            holds: '300 GP',
            collectedBy: { bit: { set: 'chests', index: 1, mask: 2 } },
            world: [3.5 * 16, 0, -2.5 * 16],
        });
        expect(pinsOf('map-3', 'map-3-8-2').some(p => p.category === 'chests')).toBe(false);
    });

    it('FFVI-83: a room counts as visited by a chest of its own, and by nothing where the save tells of none', () => {
        const placeOf = (id: string) => {
            const found = built('map-3').find(o => o.kind === 'location' && o.id === id);
            return need(found?.kind === 'location' ? found.location : null, `no ${id}`);
        };
        expect(placeOf('map-3-1-1').reachedWhen).toEqual({ bit: { set: 'chests', index: 1, mask: 2 } });
        expect(placeOf('map-3-8-2')).not.toHaveProperty('reachedWhen');
    });

    it('FFVI-12: a shop is where its keeper stands, with what it sells', () => {
        const shop = pinsOf('map-3', 'map-3-8-2').find(p => p.category === 'shops');
        expect(shop).toMatchObject({ label: 'Item shop', context: 'Sells Tonic, Dirk.' });
    });

    it('FFVI-64: who has something to say is marked while they are there, and nobody else', () => {
        const people = pinsOf('map-3', 'map-3-8-2').filter(p => p.category === 'people');
        expect(people).toHaveLength(1);
        expect(people[0]).toMatchObject({
            label: 'Somebody to talk to',
            world: [10.5 * 16, 0, -3.5 * 16],
            hiddenWhen: { not: { bit: { set: 'events', index: 0x60, mask: 0x20 } } },
        });
    });

    it('FFVI-13: a save point is marked, and no other trigger is', () => {
        const saves = pinsOf('map-4', 'map-4-0-0').filter(p => p.category === 'saves');
        expect(saves.map(p => p.world)).toEqual([[7.5 * 16, 0, -7.5 * 16]]);
    });
});

describe('a world', () => {
    it('FFVI-06: is all of it from above, and says no more of itself than “World Map”', () => {
        for (const id of ['world-1', 'world-2']) {
            const picture = pictureOf(id, id);
            expect([picture.width, picture.height]).toEqual([4096, 4096]);
            expect(pixel(picture, 0, 0)).toEqual([0, 0, 255, 255]);
            expect(pixel(picture, 10 * 16, 20 * 16)).toEqual([0, 255, 0, 255]);
            expect(layerOf(built(id), id).name).toBe('World Map');
        }
    });

    it('FFVI-14: a place to go into is marked, one the story moves only while it is there', () => {
        const pins = pinsOf('world-1', 'world-1');
        expect(pins.map(p => [p.label, p.opensPlace, p.world[0], p.world[2]])).toEqual([
            ['River Town', 'map-3-1-1', 10.5 * 16, -20.5 * 16],
            ['River Town', 'map-3-8-2', 40.5 * 16, -50.5 * 16],
            ['River Town', 'map-4-0-0', 40.5 * 16, -50.5 * 16],
        ]);
        expect(pins[0]?.hiddenWhen).toBeUndefined();
        expect(pins[1]?.hiddenWhen).toEqual({
            any: [{ not: { bit: { set: 'events', index: 0x21, mask: 8 } } }],
        });
        /* the story puts another map in its place, never both at once */
        const moved = { bit: { set: 'events', index: 0x21, mask: 8 } };
        expect(pins[2]?.hiddenWhen).toEqual({ any: [{ not: { not: moved } }] });
        expect(new Set(pins.map(p => p.id)).size).toBe(3);
        expect(pinsOf('world-2', 'world-2')).toEqual([]);
    });
});
