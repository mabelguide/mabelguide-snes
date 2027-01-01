import { evaluate, isValidAssetOutput, type AssetOutput } from '@mabelguide/sdk';
import { describe, expect, it, vi } from 'vitest';
import { Cartridge, hirom } from '../console/rom.js';
import { need } from '../console/need.js';
import {
    fileOf,
    KEEPER,
    madeUpCartridge,
    MONEY,
    PHONE,
    PRESENT,
    withFoes,
    withPictures,
} from './cartridge.fixtures.js';
import { OUTLINE } from './colours.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { placeNameOf, placeOutputs, reachedOf } from './room-map.js';
import { earthboundExtractor } from './extractor.js';
import { isOrdinaryHouse, pinsOf as pinsOn, wayName } from './room-pins.js';
import { stateWith } from './story.fixtures.js';
import { unpack } from './unpack.js';

const bytes = withPictures(withFoes(madeUpCartridge()));
const file = fileOf(bytes);
const extractor = earthboundExtractor();
const built = (id: string): AssetOutput[] => extractor.buildAsset(id, [file]);
const locationOf = (id: string) => {
    const found = built(id).find(o => o.kind === 'location');
    return need(found?.kind === 'location' ? found.location : null, `no ${id}`);
};
const floorsOf = (id: string) => need(locationOf(id).map, 'no map').layers;
/** A floor of a town, with nothing in it: only what it is called is asked. */
const floorOf = (area: string, part: string | null, name = area): Floor => ({
    id: 'room-1-1',
    place: 'place-1',
    room: { paint: 1, number: 1, left: 0, top: 0, across: 1, down: 1, sectors: [0] },
    area,
    part,
    name,
    doors: [],
    people: [],
});
const pinsOf = (id: string, floor = 0) =>
    need(floorsOf(id)[floor], 'no floor').landmarks.filter(l => l.kind !== 'calibration');
const pictureOf = (place: string, id: string) => {
    const found = built(place).find(o => o.kind === 'image' && o.id === id);
    return need(found?.kind === 'image' ? found : null, `no picture of ${id}`);
};
const pixel = ({ pixels, width }: ReturnType<typeof pictureOf>, x: number, y: number) => [
    ...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 3),
];
const [GREEN, RED, BLUE, BLACK] = [
    [0, 255, 0],
    [255, 0, 0],
    [0, 0, 255],
    [0, 0, 0],
];

describe('packed drawings', () => {
    const unpacked = (packed: readonly number[]): number[] => [
        ...unpack(new Cartridge(Uint8Array.from([...packed, 0xff]), hirom), 0xc00000),
    ];
    it.each<[string, number[], number[]]>([
        ['as they are', [0x02, 1, 2, 3], [1, 2, 3]],
        ['one over and over', [0x23, 9], [9, 9, 9, 9]],
        ['two over and over', [0x41, 5, 6], [5, 6, 5, 6]],
        ['counting up', [0x62, 254], [254, 255, 0]],
        ['again from the start', [0x02, 1, 2, 3, 0x81, 0, 1], [1, 2, 3, 2, 3]],
        ['again, turned', [0x01, 1, 0x0f, 0xa1, 0, 0], [1, 0x0f, 0x80, 0xf0]],
        ['again, backwards', [0x02, 1, 2, 3, 0xc1, 0, 2], [1, 2, 3, 3, 2]],
        ['a great many', [0xe5, 0x00, 7], new Array<number>(257).fill(7)],
    ])('EB-02: %s', (_, packed, out) => {
        expect(unpacked(packed)).toEqual(out);
    });

    it('EB-02: that go wrong stop the build', () => {
        expect(() => unpacked([0x81, 0, 9])).toThrow(/not there yet/);
        const endless = Array.from({ length: 65 }, () => [0xe7, 0xff, 0]).flat();
        expect(() => unpacked(endless)).toThrow(/past a bank/);
    });
});

describe('the parts to build', () => {
    it('EB-01: are the places of the sheet, by number only, each one the core takes', () => {
        const { assets, notes } = extractor.listAssets([fileOf(bytes, 'x.bin'), file], 'folder');
        expect(notes).toEqual([]);
        expect(assets).toEqual([
            { id: 'place-8', label: 'Rooms 1', locations: ['place-8'] },
            { id: 'place-81', label: 'Rooms 2', locations: ['place-81'] },
            { id: 'enemies', label: 'Enemies' },
            { id: 'manual', label: 'Pictures for the Manual' },
            { id: 'steps', label: 'Pictures for Missions' },
        ]);
        /* nobody of the story stands on this cartridge: the steps' are held to the real one */
        for (const { id } of assets.filter(asset => asset.id !== 'steps'))
            for (const output of built(id)) expect(isValidAssetOutput(output)).toBe(true);
        expect(() => built('place-9')).toThrow(/no part called place-9/);
    });

    it.each([
        [0xffc0, 'another game'],
        [0xffdb, 'another pressing'],
        [0xffde, 'a changed one'],
    ])('EB-06: no other file is taken: %i, %s', at => {
        const other = bytes.slice();
        other[at] = (other[at] ?? 0) + 1;
        const { assets, notes } = extractor.listAssets([fileOf(other)], 'folder');
        expect(assets).toEqual([]);
        expect(notes[0]).toMatch(/No US cartridge/);
        expect(() => extractor.buildAsset('place-8', [fileOf(other)])).toThrow(/no cartridge/);
    });
});

describe('a map', () => {
    it('EB-01: each room is a floor of its own, named after its town', () => {
        expect(locationOf('place-8').name).toBe('Onett');
        expect(floorsOf('place-8').map(f => f.name)).toEqual(['Onett']);
        expect(locationOf('place-81').name).toBe('Onett, Hotel');
        expect(floorsOf('place-81').map(f => f.name)).toEqual([
            'Onett, Hotel, corridor',
            'Onett, Hotel, by the cash machine',
        ]);
        /* a town is one he has been to once the save says so, and its hotel only when he is seen there */
        expect(locationOf('place-8').reachedWhen).toEqual({
            bit: { set: 'story', index: 26, mask: 1 },
        });
        expect(locationOf('place-81').reachedWhen).toBeUndefined();
        /* the third row of sectors, 32 to a row: both rooms lie in the seventh */
        expect(floorsOf('place-81').map(f => f.rooms)).toEqual([[70], [70]]);
        expect(floorsOf('place-8').map(f => f.rooms)).toEqual([[66]]);
    });

    it('EB-05: houses of a kind in several towns are called by it, and that is no secret', () => {
        const both = [floorOf('Onett', 'Hospital'), floorOf('Twoson', 'Hospital')];
        expect(placeNameOf(both)).toBe('Hospital');
        const known = need(reachedOf(both).reachedWhen, 'kept back');
        expect(evaluate(known, stateWith())).toBe('met');
        expect(placeNameOf([floorOf('Onett', 'House'), floorOf('Twoson', 'Hotel')])).toBe(
            'Indoors',
        );
        expect(placeNameOf([floorOf('A Cave', null), floorOf('A Tunnel', null)])).toBe(
            'On the Way',
        );
    });

    it('EB-08: a floor of another town isn’t listed before he has been to that town', () => {
        const gazetteer = new Gazetteer(bytes);
        const [here] = gazetteer.floors;
        const listed = (...areas: string[]) => {
            const floors = areas.map(area => ({ ...need(here, 'no floor'), area }));
            const found = placeOutputs(gazetteer, floors).find(o => o.kind === 'location');
            const map = found?.kind === 'location' ? found.location.map : undefined;
            return need(map, 'no map').layers.map(l => l.revealWhen);
        };
        const [onett, twoson, unmarked] = listed('Onett', 'Twoson', 'A Cave');
        const seen = (when: typeof onett, mark: number) =>
            evaluate(need(when, 'listed at once'), stateWith([mark]));
        expect([seen(onett, 209), seen(onett, 210)]).toEqual(['met', 'unmet']);
        expect([seen(twoson, 209), seen(twoson, 210)]).toEqual(['unmet', 'met']);
        /* no mark says he was there: only standing on it does */
        expect([seen(unmarked, 1), seen(unmarked, 2)]).toEqual(['unmet', 'unmet']);
        /* a cave is listed once what is at its end is beaten */
        const [spring] = listed('Fire Spring', 'Fire Spring Cave');
        expect([seen(spring, 197), seen(spring, 188)]).toEqual(['met', 'unmet']);
        /* rooms of one town keep nothing from him */
        expect(listed('Onett', 'Onett')).toEqual([undefined, undefined]);
    });

    it('EB-02: a room is drawn alone, a pixel for a pixel', () => {
        const town = pictureOf('place-8', 'room-8-1');
        expect([town.width, town.height]).toEqual([128, 96]);
        expect(pixel(town, 0, 0)).toEqual(RED);
        expect(pixel(town, 40, 40)).toEqual(GREEN);
        /* what is drawn over people, on nothing */
        expect(pixel(town, 127, 95)).toEqual(BLUE);
        /* of two colours in one spot, the block says which is seen */
        const hall = pictureOf('place-81', 'room-81-1');
        expect([pixel(hall, 0, 63), pixel(hall, 63, 63)]).toEqual([GREEN, BLUE]);
        const second = pictureOf('place-81', 'room-81-2');
        expect([second.width, second.height]).toEqual([64, 64]);
        expect(pixel(second, 0, 63)).toEqual(GREEN);
        expect(pixel(second, 0, 0)).not.toEqual(BLACK);
    });

    it('EB-03: the Outline has the ground, water, walls and doors apart', () => {
        const drawing = built('place-8').find(o => o.kind === 'floorplan');
        const layers = drawing?.kind === 'floorplan' ? drawing.drawing.layers : [];
        expect(layers.map(l => l.fill)).toEqual([
            OUTLINE.wall,
            OUTLINE.ground,
            OUTLINE.water,
            OUTLINE.door,
        ]);
    });

    it('EB-04: a spot of the game falls on its own spot of the picture', () => {
        const [floor] = floorsOf('place-8');
        const { affine, viewBox } = need(floor, 'no town');
        const [a, , c, , e, f] = affine;
        /* the town begins at block 17,8 and is 4 by 3 */
        const at = (x: number, y: number) => [a * x + c, e * -y + f];
        expect(at(17 * 32, 8 * 32)).toEqual([0, 0]);
        expect(at(21 * 32, 11 * 32)).toEqual(viewBox);
    });
});

describe('what is marked', () => {
    it('EB-10: a way out says where it leads, and opens it', () => {
        expect(pinsOf('place-8').filter(p => p.kind === 'exit')).toEqual([
            {
                id: 'way-8-1-1',
                label: 'To Hotel, corridor',
                world: [620, 0, -276],
                kind: 'exit',
                category: 'ways',
                opensPlace: 'place-81',
                context: 'Shut at times: it opens with the story.',
                contextRevealWhen: { not: { bit: { set: 'story', index: 6, mask: 2 } } },
            },
        ]);
        /* a room of the same place, by the floor it is */
        const ways = pinsOf('place-81').filter(p => p.kind === 'exit');
        expect(ways.map(p => [p.label, p.opensPlace])).toEqual([
            ['To Onett', 'place-8'],
            ['To Hotel, by the cash machine', undefined],
        ]);
        expect(ways.map(p => p.area)).toEqual([undefined, undefined]);
        /* a tap on the way to another room of the place opens that floor */
        expect(ways.map(p => p.opensFloor)).toEqual([undefined, floorsOf('place-81')[1]?.id]);
    });

    it('EB-10: the name of another town waits until he has been there', () => {
        const gazetteer = new Gazetteer(bytes);
        const town = need(
            gazetteer.floors.find(f => f.place === 'place-8'),
            'no town',
        );
        const areaTo = (there: Floor) => {
            vi.spyOn(gazetteer, 'at').mockReturnValue(there);
            return pinsOn(gazetteer, town)
                .filter(p => p.kind === 'exit')
                .map(p => p.area);
        };
        /* an open door and one that waits, side by side: each has its own mark */
        expect(areaTo(floorOf('Twoson', 'Hotel'))).toEqual(['place-1', 'place-1']);
        expect(areaTo(floorOf('Onett', 'Hotel'))).toEqual([undefined, undefined]);
    });

    it('EB-14: where a step is done is drawn for Next alone, in the step’s own place', () => {
        const town = floorOf('Onett', null);
        const [someone] = new Gazetteer(bytes).floors.flatMap(f => f.people);
        const people = [{ ...need(someone, 'nobody'), id: 124 }];
        const goalsIn = (place: string) =>
            pinsOn(new Gazetteer(bytes), { ...town, place, people }).filter(p => p.goal);
        expect(goalsIn('place-8')).toMatchObject([
            {
                id: 'goal-124',
                label: 'Behind what fell',
                goal: { locationId: 'place-8', pinId: 'goal-124' },
            },
        ]);
        expect(goalsIn('place-9')).toEqual([]);
    });

    it('EB-10: within a town or cave a sign leaves its name off', () => {
        const [town, cave, far] = [
            floorOf('Onett', null),
            floorOf('Gold Mine', null),
            floorOf('Gold Mine', null, 'Gold Mine, east side'),
        ];
        expect(wayName(town, floorOf('Onett', 'House', 'Onett, House'))).toBe('To House');
        expect(wayName(cave, far)).toBe('To east side');
        expect(wayName(far, cave)).toBe('To Gold Mine');
        expect(wayName(town, far)).toBe('To Gold Mine, east side');
        expect(wayName(town, undefined)).toBe('A way out');
        /* a number alone says nothing */
        const caves = floorOf('Monkey Caves', null, 'Monkey Caves 2');
        expect(wayName(caves, floorOf('Monkey Caves', null, 'Monkey Caves 3'))).toBe('To Caves 3');
    });

    it('EB-15: an ordinary house is of a quiet kind, off at first', () => {
        const [town, house] = [floorOf('Onett', null), floorOf('Onett', 'House')];
        expect(isOrdinaryHouse(town, house, false)).toBe(true);
        expect(CATEGORY_LIST.filter(c => !c.shownByDefault).map(c => c.id)).toEqual(['houses']);
        /* one with a shop in it, any other door, and the way on inside a house are plain ways */
        expect(isOrdinaryHouse(town, house, true)).toBe(false);
        expect(isOrdinaryHouse(town, floorOf('Onett', 'Library'), false)).toBe(false);
        expect(isOrdinaryHouse(house, house, false)).toBe(false);
        expect(isOrdinaryHouse(house, town, false)).toBe(false);
    });

    it('EB-11: a present ticks from its own mark, and what it holds waits', () => {
        const pins = pinsOf('place-8');
        expect(pins.find(p => p.id === `present-${PRESENT}`)).toMatchObject({
            label: 'Present',
            world: [572, 0, -296],
            holds: 'Cookie',
            collectedBy: { bit: { set: 'story', index: 4, mask: 128 } },
        });
        expect(pins.find(p => p.id === `present-${MONEY}`)).toMatchObject({
            label: 'Trash can',
            holds: '$25',
        });
    });

    it('EB-12: a telephone and a shop with its prices are where they stand', () => {
        const [hall, back] = [pinsOf('place-81', 0), pinsOf('place-81', 1)];
        expect(hall.find(p => p.id === `help-${PHONE}`)).toMatchObject({
            label: 'Telephone',
            hiddenWhen: { not: { bit: { set: 'story', index: 7, mask: 8 } } },
        });
        expect(back.find(p => p.id === `shop-${KEEPER}`)).toMatchObject({
            label: 'Shop',
            context: 'Sells Cookie ($7), Hamburger ($12).',
        });
    });

    it('EB-13: a Sanctuary ticks once its melody is heard', () => {
        const heard = pinsOf('place-8').filter(p => p.id.startsWith('sanctuary-'));
        expect(heard).toHaveLength(1);
        expect(heard[0]).toMatchObject({
            id: 'sanctuary-1',
            world: [560, 0, -304],
            collectedBy: { bit: { set: 'story', index: 22, mask: 32 } },
        });
        /* it waits as the side quest does: for the key of the shack, or the melody itself */
        const hidden = (marks: number[]) =>
            evaluate(need(heard[0]?.hiddenWhen, 'always there'), stateWith(marks));
        expect([hidden([]), hidden([80]), hidden([182])]).toEqual(['met', 'unmet', 'unmet']);
    });
});
