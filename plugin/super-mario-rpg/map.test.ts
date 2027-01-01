import { isValidAssetOutput, type AssetOutput, type MapLandmark } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { ROOMS } from './addresses.js';
import {
    BRIDGE,
    DEEP,
    DOOR,
    fileOf,
    FIELD_AT,
    HUNG,
    LEDGE,
    madeUpCartridge,
    MOUND,
    NEVER_MARKS,
    SETS_DOWN,
    pack,
    POND,
    SEEN,
} from './cartridge.fixtures.js';
import { OUTLINE } from './colours.js';
import { superMarioRpgExtractor } from './extractor.js';
import { GraphicsStore, paintRoom, SQUARE_PX } from './graphics.js';
import { floorId, PLACES, type FloorPlan } from './places.js';
import { drawFloor } from './room-map.js';
import { tipAt } from './boss-pins.js';
import { storyPins, goalSpot, pinsOf as pinsOfFloor } from './room-pins.js';
import { roomOf, thingsOf, waysOf } from './rooms.js';
import { hiddenThingOf, leadsOf } from './scripts.js';
import { unpack } from './unpack.js';
import { reachedWhen } from './reached.js';

const bytes = madeUpCartridge();
const rom = new Cartridge(bytes, hirom);

function buildOf(id: string, file = fileOf(bytes)): readonly AssetOutput[] {
    return superMarioRpgExtractor().buildAsset(id, [file]);
}
const outputs = buildOf('marios-pad');

function layerOf(name: string) {
    const place = outputs.find(o => o.kind === 'location');
    if (place?.kind !== 'location') throw new Error('no place');
    return need(
        place.location.map?.layers.find(l => l.name === name),
        name,
    );
}
function pictureOf(id: string) {
    const picture = outputs.find(o => o.kind === 'image' && o.id === id);
    if (picture?.kind !== 'image') throw new Error('no picture');
    return picture;
}
const pinsOf = (name: string): MapLandmark[] =>
    layerOf(name).landmarks.filter(({ kind }) => kind !== 'calibration');
const pinCalled = (label: string): MapLandmark =>
    need(
        pinsOf('Outside').find(pin => pin.label === label),
        label,
    );
/** every chest of a place, whichever floor it is on */
const chestsOf = (place: string): MapLandmark[] =>
    buildOf(place)
        .flatMap(o => (o.kind === 'location' ? (o.location.map?.layers ?? []) : []))
        .flatMap(({ landmarks }) => landmarks)
        .filter(({ category }) => category === 'chests');
/** where a spot of the sheet is in the app's world */
const worldOf = (x: number, y: number): number[] => [x, 0, -y];

describe('what is taken', () => {
    it('SMRPG-01: the US cartridge is, and its list of places tells no name', () => {
        const { assets, notes } = superMarioRpgExtractor().listAssets([fileOf(bytes)], 'folder');
        expect(notes).toEqual([]);
        expect(assets.map(({ id }) => id)).toEqual([
            'lists',
            'enemies',
            'enemy-pictures',
            'people-pictures',
            'looks',
            ...PLACES.map(({ id }) => id),
        ]);
        expect(assets.map(({ label }) => label)).toEqual([
            'What things and moves do',
            'Enemies',
            'Pictures of the enemies',
            'Pictures of the people',
            'Pictures for the pages',
            ...PLACES.map((_, i) => `Rooms ${i + 1}`),
        ]);
    });

    it.each([
        ['another title', 0x7fc0],
        ['another checksum', 0x7fde],
        ['another version', 0x7fdb],
    ])('SMRPG-01: %s builds nothing, and says why', (_, at) => {
        const other = bytes.slice();
        other[at] = (other[at] ?? 0) + 1;
        const { assets, notes } = superMarioRpgExtractor().listAssets([fileOf(other)], 'folder');
        expect(assets).toEqual([]);
        expect(notes).toEqual(['No US cartridge file of Super Mario RPG here.']);
        expect(() => buildOf('marios-pad', fileOf(other))).toThrow(/no cartridge/);
    });
});

describe('a room’s picture', () => {
    it('SMRPG-02: is the room alone, though another is on its sheet', () => {
        const { width, height } = pictureOf('room-16');
        expect([width, height]).toEqual([FIELD_AT.width, FIELD_AT.height]);
        expect(outputs.every(o => isValidAssetOutput(o))).toBe(true);
    });

    it('SMRPG-02: has the colours the room puts on as it is entered, not those the story may', () => {
        expect([...pictureOf('room-16').pixels.subarray(0, 4)]).toEqual(SEEN.green);
        expect([...pictureOf('room-189').pixels.subarray(0, 4)]).toEqual(SEEN.red);
    });

    it('SMRPG-03: the Outline has the ground, water and what stands in the way', () => {
        const plan = outputs.find(o => o.kind === 'floorplan' && o.id === 'room-16');
        if (plan?.kind !== 'floorplan') throw new Error('no outline');
        expect(plan.drawing.layers.map(({ fill }) => fill)).toEqual([
            OUTLINE.wall,
            OUTLINE.water,
            OUTLINE.ground,
        ]);
        const [, water, ground] = plan.drawing.layers.map(({ paths }) => paths.join(''));
        const top = POND.row * 8 - POND.surface * 8 - 8 - FIELD_AT.top;
        expect(water).toBe(`M${POND.column * 32 - FIELD_AT.left} ${top}l16 8l-16 8l-16 -8Z`);
        /* 24 cells of ground in all, one of them the pond; the other room's floor is not here */
        expect(ground?.split('Z').length).toBe(24);
    });
});

describe('a room with no way out of its own', () => {
    it('SMRPG-02: is drawn from where the others set him down', () => {
        const built = buildOf('mushroom-kingdom').find(o => o.kind === 'image' && o.id === 'room-52');
        if (built?.kind !== 'image') throw new Error('no picture');
        expect([built.width, built.height]).toEqual([FIELD_AT.width, FIELD_AT.height]);
    });
});

describe('a room wholly under water', () => {
    it('SMRPG-03: has its bed on the Outline, for the surface is above the picture', () => {
        const built = buildOf('bandits-way');
        const picture = built.find(o => o.kind === 'image' && o.id === 'room-78');
        if (picture?.kind !== 'image') throw new Error('no picture');
        expect([picture.width, picture.height]).toEqual([DEEP.width, FIELD_AT.height]);
        const plan = built.find(o => o.kind === 'floorplan' && o.id === 'room-78');
        if (plan?.kind !== 'floorplan') throw new Error('no outline');
        const water = plan.drawing.layers.find(({ fill }) => fill === OUTLINE.water);
        const top = DEEP.row * 8 - DEEP.bed * 8 - 8 - FIELD_AT.top;
        const map = built.find(o => o.kind === 'location');
        if (map?.kind !== 'location') throw new Error('no place');
        const pins = map.location.map?.layers.find(({ id }) => id === 'room-78')?.landmarks;
        expect(pins?.find(({ kind }) => kind === 'exit')?.world).toEqual(
            worldOf(DEEP.column * 32, DEEP.row * 8 - DEEP.bed * 8),
        );
        expect(water?.paths).toEqual([`M${DEEP.column * 32 - DEEP.left} ${top}l16 8l-16 8l-16 -8Z`]);
    });
});

describe('a room that no way leads into', () => {
    it.each([
        ['the map of the world', 'room-206'],
        ['somebody in another room', 'room-77'],
    ])('SMRPG-02: is drawn from where %s sets him down', (_, id) => {
        const built = buildOf('bandits-way').find(o => o.kind === 'image' && o.id === id);
        if (built?.kind !== 'image') throw new Error('no picture');
        expect(built.width).toBe(FIELD_AT.width);
    });

    it('SMRPG-04: a picture goes as high as the chest that hangs highest', () => {
        const built = buildOf('bandits-way');
        const picture = built.find(o => o.kind === 'image' && o.id === 'room-77');
        const map = built.find(o => o.kind === 'location');
        if (picture?.kind !== 'image' || map?.kind !== 'location') throw new Error('no picture');
        const { affine, landmarks } = need(
            map.location.map?.layers.find(({ id }) => id === 'room-77'),
            'no floor',
        );
        const chestAt = HUNG.row * 8 - HUNG.steps * 16;
        expect(picture.height).toBe(FIELD_AT.top - chestAt + FIELD_AT.height);
        expect(affine[5]).toBe(-chestAt);
        expect(landmarks.find(({ category }) => category === 'chests')?.world).toEqual(
            worldOf(HUNG.column * 32, chestAt),
        );
        /* what is above the room is black, and the room is where it was */
        const pixelAt = (y: number): number[] => {
            const at = (y * picture.width + 8) * 4;
            return [...picture.pixels.subarray(at, at + 4)];
        };
        expect(pixelAt(0)).toEqual(SEEN.black);
        expect(pixelAt(FIELD_AT.top - chestAt)).toEqual(SEEN.green);
    });
});

describe('a room of a kind of its own', () => {
    const store = new GraphicsStore(rom);
    const drawn = (floor: FloorPlan) =>
        drawFloor(rom, store, { id: 'made-up', name: 'Made Up', floors: [floor] }, floor);

    it('SMRPG-02: one that only a script comes into is drawn from where the event named for it sets him down', () => {
        expect(() => drawn({ name: 'Fall', rooms: [300] })).toThrow(/no picture where its ground is/);
        const { part } = drawn({ name: 'Fall', rooms: [300], startsBy: SETS_DOWN });
        expect([part.width, part.height]).toEqual([FIELD_AT.width, FIELD_AT.height]);
        expect(() => drawn({ name: 'Fall', rooms: [301], startsBy: SETS_DOWN })).toThrow(/doesn't lead there/);
    });

    it('SMRPG-02: one whose pieces hang apart in the air is all that is within its edges', () => {
        const { part } = drawn({ name: 'Air', rooms: [301], isWhole: true });
        expect([part.left, part.top, part.width, part.height]).toEqual([0, 0, 10 * SQUARE_PX, 12 * SQUARE_PX]);
    });

    it('SMRPG-05: a way of the room beside it on the sheet is not marked', () => {
        const floor = { name: 'Alone', rooms: [301] } satisfies FloorPlan;
        const place = { id: 'made-up', name: 'Made Up', floors: [floor] };
        const labels = pinsOfFloor(rom, place, drawFloor(rom, store, place, floor)).map(({ label }) => label);
        expect(labels).toEqual(['To Mario’s Pad']);
    });

    it('SMRPG-02: a sky behind it holds no two rooms of a sheet together', () => {
        const room = { ...roomOf(rom, 16), screens: { main: 5, sub: 0, math: 0 } };
        const graphics = store.of(room);
        const [first = new Uint8Array()] = graphics.layers;
        const countDrawn = (third: Uint8Array): number =>
            paintRoom({ ...graphics, layers: [first, first, third] }, room).drawn.reduce((a, b) => a + b, 0);
        const sky = new Uint8Array(first.length).fill(1);
        const field = countDrawn(new Uint8Array(first.length));
        expect(field).toBeGreaterThan(0);
        expect(countDrawn(sky)).toBe(field);
        /* with one gap it is part of the room */
        sky[first.length - 1] = 0;
        expect(countDrawn(sky)).toBe(20 * 12 * SQUARE_PX * SQUARE_PX);
    });
});

describe('what is marked', () => {
    it('SMRPG-04: a spot of the game falls on its own spot of the picture', () => {
        const { affine, viewBox } = layerOf('Outside');
        expect(affine).toEqual([1, 0, -FIELD_AT.left, 0, -1, -FIELD_AT.top]);
        expect(viewBox).toEqual([FIELD_AT.width, FIELD_AT.height]);
    });

    it('SMRPG-05: each way out says where it leads, and another place opens its own map', () => {
        expect(pinCalled('To Mario’s House').world).toEqual(worldOf(64, 48));
        expect(pinCalled('To Mario’s House').opensPlace).toBeUndefined();
        /* in the middle of its two squares */
        expect(pinCalled('To the map of the world').world).toEqual(worldOf(56, 84));
        const away = pinCalled('To Mushroom Way');
        expect(away.opensPlace).toBe('mushroom-way');
        expect(away.area).toBe('mushroom-way');
    });

    it('SMRPG-05: a way that a script opens stands on the ground there, however high', () => {
        expect(pinCalled('To Mushroom Way').world).toEqual(
            worldOf(MOUND.column * 32, MOUND.row * 8 - MOUND.level * 8),
        );
    });

    it('SMRPG-05: a way under water stands where it lies, not on the surface', () => {
        expect(pinCalled('To Bandit’s Way').world).toEqual(worldOf(POND.column * 32, POND.row * 8));
    });

    it('SMRPG-05: a pipe one goes down is a way out, once it is there', () => {
        const pipes = pinsOf('Mario’s House').filter(({ label }) => label === 'To Mushroom Way');
        expect(pipes.map(({ world }) => world)).toEqual([worldOf(3 * 32, 80)]);
    });

    it('SMRPG-10: a way that may bring him back where he is names no place', () => {
        const at = worldOf(2 * 32 + 16, 56);
        const there = pinsOf('Mario’s House').filter(({ world }) => String(world) === String(at));
        expect(there.map(({ label, opensPlace }) => [label, opensPlace])).toEqual([
            ['Where this leads depends on the ways taken before', undefined],
        ]);
        /* beside such a way, one that always brings him back is the wrong way: it says no less */
        const wrong = worldOf(32, 14 * 8);
        expect(
            pinsOf('Mario’s House')
                .filter(({ world }) => String(world) === String(wrong))
                .map(({ label }) => label),
        ).toEqual(['Where this leads depends on the ways taken before']);
    });

    it('SMRPG-48: a place says what of the save tells that he has been there', () => {
        const place = buildOf('mushroom-way').find(o => o.kind === 'location');
        if (place?.kind !== 'location') throw new Error('no place');
        expect(place.location.reachedWhen).toEqual(need(reachedWhen('mushroom-way'), 'no step ends there'));
    });

    it.each([
        ['in the side of a mound', 0, 'To Mario’s Pad', MOUND.column * 32, MOUND.row, 0],
        ['deep in a ledge', 1, 'To Last Path', LEDGE.column * 32 + 16, LEDGE.row, 0],
        ['under a bridge', 1, 'To Mario’s Pad', BRIDGE.column * 32 + 16, BRIDGE.row, 0],
        ['of a script under a bridge', 1, 'Down Midas River', BRIDGE.column * 32 + 16, BRIDGE.row, 0],
        ['on a bridge', 1, 'To First Path', BRIDGE.column * 32 + 16, BRIDGE.row, BRIDGE.level],
        ['in a doorway', 1, 'To Bandit’s Way', DOOR.column * 32, DOOR.row, DOOR.level],
    ])('SMRPG-05: a way %s stands as high as he does there', (_, floor, label, x, row, level) => {
        const place = buildOf('mushroom-way').find(o => o.kind === 'location');
        if (place?.kind !== 'location') throw new Error('no place');
        const pins = need(place.location.map?.layers[floor], 'no floor').landmarks;
        expect(pins.filter(pin => pin.label === label).map(({ world }) => world)).toContainEqual(
            worldOf(x, row * 8 - level * 8),
        );
    });

    it('SMRPG-05: whoever only plays a scene, here or off the floor, is no way out', () => {
        const labels = pinsOf('Mario’s House').map(({ label }) => label);
        expect(labels).not.toContain('To Yo’ster Isle');
        expect(labels.filter(label => label === 'To Mushroom Way')).toHaveLength(1);
        /* nor is a bed, for all that he dreams in a room of its own */
        expect(labels).not.toContain('A way out');
    });

    it('SMRPG-05: a way to the world’s map says so, though a scene once takes its place', () => {
        const labels = pinsOf('Outside').map(({ label }) => label);
        expect(labels.filter(label => label === 'To the map of the world')).toHaveLength(2);
        expect(labels).not.toContain('To Mushroom Kingdom');
    });

    it('SMRPG-10: a spot that only starts the same room again is no way out', () => {
        const labels = pinsOf('Outside').map(({ label }) => label);
        expect(labels).toContain('To Mushroom Way');
        expect(labels).not.toContain('Where this leads depends on the ways taken before');
    });

    it('SMRPG-05: who takes him down the river says so, though the river has no map', () => {
        const rides = pinsOf('Mario’s House').filter(({ label }) => label === 'Down Midas River');
        expect(rides.map(({ world, opensPlace }) => [world, opensPlace])).toEqual([
            [worldOf(3 * 32, 12 * 8), undefined],
        ]);
    });

    it('SMRPG-06: a chest says what is in it only after a tap, and only where the game says so', () => {
        const chests = pinsOf('Outside').filter(({ category }) => category === 'chests');
        expect(chests.map(({ label, holds }) => [label, holds])).toEqual([
            ['Treasure chest', 'Flower'],
            ['Treasure chest', 'Coins'],
            ['Treasure chest', undefined],
        ]);
    });

    it('SMRPG-04: a mark is as high as the cartridge says, 16 pixels to a step', () => {
        const [chest] = pinsOf('Outside').filter(({ category }) => category === 'chests');
        expect(chest?.world).toEqual(worldOf(2 * 32, 10 * 8 - 3 * 16));
    });

    it('SMRPG-18: a chest is ticked once its own mark says it was opened: they count on from room to room', () => {
        const opened = (index: number, mask: number) => ({
            not: { bit: { set: 'chestsFull', index, mask } },
        });
        expect(
            pinsOf('Outside')
                .filter(({ label }) => label.endsWith('chest'))
                .map(({ collectedBy }) => collectedBy),
        ).toEqual([1, 2, 4, 8].map(mask => opened(0, mask)));
        /* the fifth is the inn's */
        expect(chestsOf('bandits-way').map(({ collectedBy }) => collectedBy)).toEqual([
            opened(0, 32),
        ]);
    });

    it('SMRPG-18: a chest that is there again in a later state of its room is never ticked', () => {
        expect(chestsOf('mushroom-kingdom').map(({ collectedBy }) => collectedBy)).toEqual([
            undefined,
        ]);
    });

    it('SMRPG-07: a hidden chest is of a kind of its own', () => {
        const { category, holds } = pinCalled('Hidden chest');
        expect([category, holds]).toEqual(['hidden', 'Cookie']);
    });

    it('SMRPG-07: what is hidden and no chest to the game has the story’s own mark for it', () => {
        const store = new GraphicsStore(rom);
        const floor = { name: 'Two', rooms: [302], startsBy: SETS_DOWN } satisfies FloorPlan;
        const place = { id: 'made-up', name: 'Made Up', floors: [floor] };
        const pins = pinsOfFloor(rom, place, drawFloor(rom, store, place, floor)).filter(p => !p.goal);
        const found = (index: number, mask: number) => ({ bit: { set: 'story', index, mask } });
        /* 7093.3 and 7059.2, counted from 7040; both, though one spot has them one after the other */
        expect(pins.map(({ label, category, holds, collectedBy }) => [label, category, holds, collectedBy])).toEqual([
            ['Hidden chest', 'hidden', 'Cookie', found(0x53, 8)],
            ['Hidden chest', 'hidden', 'Frog Coin', found(0x19, 4)],
        ]);
        expect(() => hiddenThingOf(rom, NEVER_MARKS)).toThrow(/never marks it/);
    });

    it('SMRPG-08: a save block is marked, and somebody who talks is not', () => {
        expect(pinCalled('Save block').world).toEqual(worldOf(32, 64));
        expect(pinsOf('Outside').filter(({ goal }) => !goal)).toHaveLength(10);
    });
});

describe('the places', () => {
    it('SMRPG-09: no room is on two floors, and no two floors of a place read alike', () => {
        const rooms = PLACES.flatMap(({ floors }) => floors.flatMap(floor => floor.rooms));
        expect(new Set(rooms).size).toBe(rooms.length);
        expect(rooms.every(room => room < ROOMS)).toBe(true);
        for (const { floors } of PLACES)
            expect(new Set(floors.map(({ name }) => name)).size).toBe(floors.length);
    });

    it('SMRPG-09: a floor is known by every number the game has for its room', () => {
        const place = need(PLACES[3], 'a place');
        const built = buildOf(place.id).find(o => o.kind === 'location');
        if (built?.kind !== 'location') throw new Error('no place');
        expect(built.location.map?.layers.map(({ id, rooms }) => [id, rooms])).toEqual(
            place.floors.map(floor => [floorId(floor), [...floor.rooms]]),
        );
    });
});

describe('data gone wrong stops the build', () => {
    const packed = (orders: readonly number[]): Uint8Array => {
        const at = 0x1000;
        const made = new Uint8Array(0x2000);
        made.set([0, ...orders, 0xff], at);
        return unpack(new Cartridge(made, address => address), at);
    };

    it.each<[string, number[], number[]]>([
        ['bytes as they are', [2, 7, 8, 9], [7, 8, 9]],
        ['a small byte over again', [0xf0, 0x52], [5, 5, 5, 5, 5]],
        ['a byte over again', [0xf1, 0, 9], [9, 9, 9, 9]],
        ['two small bytes in turn', [0xf2, 0, 0x21], [1, 2, 1, 2]],
        ['two bytes in turn', [0xf3, 0, 7, 8], [7, 8, 7, 8]],
        ['three bytes in turn', [0xf4, 0, 7, 8, 9], [7, 8, 9, 7, 8, 9]],
        ['a byte in front of each', [0xf5, 0, 9, 1, 2, 3, 4], [9, 1, 9, 2, 9, 3, 9, 4]],
        ['two in front of each', [0xf6, 0, 8, 9, 1, 2, 3], [8, 9, 1, 8, 9, 2, 8, 9, 3]],
        ['three in front of each', [0xf7, 0, 7, 8, 9, 1, 2], [7, 8, 9, 1, 7, 8, 9, 2]],
        ['counting up', [0xf8, 0, 254], [254, 255, 0, 1]],
        ['counting down', [0xf9, 0, 1], [1, 0, 255, 254]],
        ['counting by a step', [0xfa, 0, 0, 3], [0, 3, 6, 9, 12]],
        ['words counting back', [0xfb, 0, 1, 1, 0xff], [1, 1, 0, 1, 255, 0]],
        ['a copy from far back', [1, 7, 8, 0xfc, 1, 0], [7, 8, 7, 8, 7, 8]],
        ['a long copy', [0, 7, 0xfd, 0, 0], Array.from({ length: 21 }, () => 7)],
        [
            'a copy from eights back',
            [7, 1, 2, 3, 4, 5, 6, 7, 8, 0xfe, 0],
            [1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3],
        ],
    ])('SMRPG-02: unpacks %s', (_, orders, want) => {
        expect([...packed(orders)]).toEqual(want);
    });

    it('SMRPG-02: a copy of what is not there yet, and a block past a bank, throw', () => {
        expect(() => packed([0xfc, 1, 0])).toThrow(/not there yet/);
        const long = Array.from({ length: 300 }, () => [0xf1, 0xff, 1]).flat();
        expect(() => packed(long)).toThrow(/past a bank/);
    });

    it('SMRPG-02: a list that ends elsewhere than the next begins throws', () => {
        const broken = bytes.slice();
        /* room 17's part begins a byte late */
        for (const list of [0x1d8000, 0x148000]) broken[list + 17 * 2] = (broken[list + 34] ?? 0) - 1;
        const other = new Cartridge(broken, hirom);
        expect(() => waysOf(other, 16)).toThrow(/ways out don't end/);
        expect(() => thingsOf(other, 16)).toThrow(/things don't end/);
    });

    it('SMRPG-02: an order the game has not got throws', () => {
        const broken = bytes.slice();
        const at = 0x1e0000 + rom.word(0xde0000 + 5 * 2);
        broken[at] = 0x43;
        expect(() => leadsOf(new Cartridge(broken, hirom), 5)).toThrow(/has not got/);
    });

    it('SMRPG-27: a goal is on its own picture, on ground there if there is any', () => {
        const place = need(
            PLACES.find(({ id }) => id === 'marios-pad'),
            'the pad',
        );
        const plan: FloorPlan = { name: 'Outside', rooms: [16] };
        const ground = (x: number, y: number) => ({
            column: 0,
            row: 0,
            x,
            y,
            kind: 'ground' as const,
            floors: [0],
            bed: 0,
        });
        const pixels = new Uint8Array(0);
        const part = { left: 100, top: 100, width: 80, height: 60, pixels };
        const at = (cells: ReturnType<typeof ground>[], game = rom) =>
            storyPins(game, place, { plan, cells, part }).map(({ world }) => world);
        /* most of the ground on the sheet is another room's */
        const others = [ground(900, 900), ground(910, 900), ground(920, 900)];
        expect(at([ground(110, 120), ...others])).toEqual([worldOf(110, 120)]);
        expect(at(others)).toEqual([worldOf(140, 130)]);
        /* somebody in the room has the step's own scene now, but stands off this picture */
        const changed = bytes.slice();
        const saveBlock = [0x01, 0, 0, 0, 0, 0, 80, 0, 0, 1, 8];
        const from = changed.findIndex((_, i) => saveBlock.every((b, n) => changed[i + n] === b));
        changed.set([1396 & 0xff, 1396 >> 8], from + 6);
        const game = new Cartridge(changed, hirom);
        const spot = need(goalSpot(game, { room: 16, event: 1396 }), 'no spot');
        expect(at([ground(110, 120), ...others], game)).toEqual([worldOf(110, 120)]);
        const around = { ...part, left: spot.x - 9, top: spot.y - 9 };
        const [pin] = storyPins(game, place, { plan, cells: others, part: around });
        expect(pin?.world).toEqual(worldOf(spot.x, spot.y));
    });

    it('SMRPG-34: a goal’s mark at a big fight holds its advice back', () => {
        const place = need(PLACES.find(({ id }) => id === 'mushroom-kingdom'), 'the kingdom');
        const plan: FloorPlan = { name: 'Castle, Throne Room', rooms: [326] };
        const part = { left: 0, top: 0, width: 80, height: 60, pixels: new Uint8Array(0) };
        const pins = storyPins(rom, place, { plan, cells: [], part });
        const goal = need(pins.find(({ id }) => id === 'goal-siege'), 'no goal');
        expect(goal).toMatchObject(tipAt({ room: 326, event: 373 }));
        expect(goal.contextRevealWhen).toBeDefined();
    });

    it('the fixture packs what the reader unpacks', () => {
        const some = [1, 2, 3, 9, 9, 9, 9, 9, 4];
        const at = 0x100;
        const made = new Uint8Array(0x200);
        made.set(pack(some), at);
        expect([...unpack(new Cartridge(made, address => address), at)]).toEqual(some);
    });
});
