import {
    createEvaluationContext,
    evaluate,
    LocalManifestSchema,
    type Condition,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fakeCartridge, fileOf, HOUSE, PALACE } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { BOSSES } from './bosses.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const inputs = [fileOf(fakeCartridge())];
const build = (id: string) => linkToThePastExtractor().buildAsset(id, inputs);
const outputs = build(PALACE.id);
const place = need(
    outputs.flatMap(o => (o.kind === 'location' ? [o.location] : []))[0],
    'no dungeon was built',
);
const layers = need(place.map, 'the dungeon has no map').layers;
const layerOf = (id: string) =>
    need(
        layers.find(l => l.id === id),
        `no floor ${id}`,
    );
const basement = layerOf('dungeon-3-b1');
const moved = layerOf('dungeon-3-b1-2');
const ground = layerOf('dungeon-3-1f');
const pinOf = (id: string, layer = basement): MapLandmark =>
    need(
        layer.landmarks.find(l => l.id === id),
        `no pin ${id}`,
    );
const { room: ROOM, beside: BESIDE, moved: MOVED } = PALACE.basement;

const holds = (condition: Condition | undefined, options: FakeGameOptions) => {
    const state = need(new FakeGame(options).state(), 'no state');
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(condition, 'no condition'), state, context);
};
const onPicture = ({ affine }: typeof basement, [x, , z]: readonly [number, number, number]) => {
    const [a, b, c, d, e, f] = affine;
    /* two units to a tile of eight pixels */
    return [a * x + b * z + c, d * x + e * z + f].map(n => n * 4);
};

describe('a dungeon’s floors', () => {
    it('ALTTP-30: are the game’s own, by its own names, each room where its pause map has it', () => {
        expect(layers.map(l => l.name)).toEqual(['B1', 'B1', '1F']);
        expect(basement.rooms).toEqual([ROOM, BESIDE]);
        expect(moved.rooms).toEqual([MOVED]);
        expect(ground.rooms).toEqual([PALACE.ground]);
        const pictures = outputs.flatMap(o => (o.kind === 'image' ? [o] : []));
        expect(pictures.map(p => p.id)).toEqual(['dungeon-3-b1', 'dungeon-3-b1-2', 'dungeon-3-1f']);
        /* columns 1 and 2 of the square and its rows 0 to 3, on every floor */
        for (const { width, height } of pictures) expect([width, height]).toEqual([1024, 2048]);
        expect(
            LocalManifestSchema.safeParse({ schemaVersion: 1, locations: { a: place } }).success,
        ).toBe(true);
    });

    it('ALTTP-31: have Link where he stands, in a room the pause map moves too', () => {
        const spot = (room: number): [number, number, number] => [
            (room % 16) * 512 + 30,
            0,
            -(Math.floor(room / 16) * 512 + 40),
        ];
        expect(onPicture(basement, spot(ROOM))).toEqual([30, 512 + 40]);
        expect(onPicture(basement, spot(BESIDE))).toEqual([512 + 30, 512 + 40]);
        expect(onPicture(moved, spot(MOVED))).toEqual([30, 3 * 512 + 40]);
    });

    it('ALTTP-34: draw a quarter that is no part of the dungeon as nothing', () => {
        const plan = need(
            outputs.flatMap(o => (o.kind === 'floorplan' && o.id === 'dungeon-3-1f' ? [o] : []))[0],
            'no outline',
        );
        const cells = plan.drawing.layers.flatMap(l => l.cells ?? []);
        expect(new Set(cells)).toEqual(new Set([`r${PALACE.ground}-0`]));
        expect(Object.keys(ground.exploredWhen ?? {})).toEqual([`r${PALACE.ground}-0`]);
    });

    it('ALTTP-35: are each listed once, and only once he has seen it or holds its map', () => {
        const listed = (options: FakeGameOptions) =>
            layers.filter(l => holds(l.revealWhen, options) === 'met').map(l => l.id);
        const inside = { indoors: true, palace: PALACE.number };
        expect(listed({})).toEqual([]);
        expect(listed({ ...inside, room: ROOM, rooms: { [ROOM]: 1 } })).toEqual(['dungeon-3-b1']);
        expect(listed({ ...inside, room: MOVED, rooms: { [MOVED]: 1 } })).toEqual([
            'dungeon-3-b1-2',
        ]);
        /* the third dungeon's map: the third bit from the top */
        expect(listed({ save: { 0x369: 0x20 } })).toEqual(['dungeon-3-b1', 'dungeon-3-1f']);
        expect(holds(place.reachedWhen, {})).toBe('unmet');
        expect(holds(place.reachedWhen, { rooms: { [PALACE.ground]: 8 } })).toBe('met');
    });
});

describe('what is in a dungeon', () => {
    it('ALTTP-36: has each chest where the room has it, with what it holds, and ticks it', () => {
        const chest = pinOf(`chest0-${ROOM}`);
        const big = pinOf(`chest1-${ROOM}`);
        expect([chest.label, chest.holds]).toEqual(['Chest', 'Holds a small key.']);
        expect([big.label, big.holds]).toEqual(['Big chest', 'Holds the Bow.']);
        const { column, row } = PALACE.chest;
        expect(onPicture(basement, chest.world)).toEqual([(column + 1) * 8, 512 + (row + 1) * 8]);
        const opened = (rooms: Record<number, number>) =>
            [chest, big].map(p => holds(p.collectedBy, { rooms }));
        expect(opened({ [BESIDE]: 0xffff })).toEqual(['unmet', 'unmet']);
        expect(opened({ [ROOM]: 0x10 })).toEqual(['met', 'unmet']);
        expect(opened({ [ROOM]: 0x20 })).toEqual(['unmet', 'met']);
        /* the quarter it is in: top left, and bottom right */
        expect(holds(chest.revealWhen, { rooms: { [ROOM]: 7 } })).toBe('unmet');
        expect(holds(chest.revealWhen, { rooms: { [ROOM]: 8 } })).toBe('met');
        expect(holds(big.revealWhen, { rooms: { [ROOM]: 1 } })).toBe('met');
        /* the other rooms list no chest, though the loader put one there */
        expect(basement.landmarks.filter(l => l.category === 'chests')).toHaveLength(2);
    });

    it('ALTTP-37: has the keys that are in no chest, by who or what has them', () => {
        const [carried, underPot] = [pinOf(`key0-${ROOM}`), pinOf(`key1-${ROOM}`)];
        expect(carried.context).toMatch('enemy');
        expect(underPot.context).toMatch('pot');
        const taken = (word: number) =>
            [carried, underPot].map(p => holds(p.collectedBy, { rooms: { [ROOM]: word } }));
        expect(taken(0x400)).toEqual(['met', 'unmet']);
        expect(taken(0x200)).toEqual(['unmet', 'met']);
    });

    it('ALTTP-38: has one pin for a door both its rooms have, by the lock it is tried from', () => {
        const between = basement.landmarks.filter(l => {
            const [x = 0, y = 0] = onPicture(basement, l.world);
            return l.category === 'doors' && Math.abs(x - 512) < 40 && y < 1024;
        });
        expect(between).toHaveLength(1);
        const door = need(between[0], 'no door');
        expect(door.label).toBe('Big key door');
        expect(holds(door.collectedBy, { rooms: { [ROOM]: 0x8000 } })).toBe('met');
        expect(holds(door.collectedBy, { rooms: { [BESIDE]: 0x4000 } })).toBe('met');
        expect(holds(door.collectedBy, { rooms: { [ROOM]: 0x4000, [BESIDE]: 0x8000 } })).toBe(
            'unmet',
        );
    });

    it('ALTTP-39: has its boss, not before he has been in the room, and ticks it beaten', () => {
        const boss = pinOf(`boss-${ROOM}`);
        expect(boss.kind).toBe('enemy');
        /* nor is there a mark to say which room is his */
        expect(holds(boss.hiddenWhen, { rooms: { [BESIDE]: 0xf } })).toBe('met');
        expect(holds(boss.hiddenWhen, { rooms: { [ROOM]: 1 } })).toBe('unmet');
        expect(holds(boss.revealWhen, { rooms: { [BESIDE]: 0xf } })).toBe('unmet');
        expect(holds(boss.revealWhen, { rooms: { [ROOM]: 1 } })).toBe('met');
        expect(holds(boss.collectedBy, { rooms: { [ROOM]: 0x800 } })).toBe('met');
        expect(holds(boss.collectedBy, { rooms: { [ROOM]: 0xf7ff } })).toBe('unmet');
    });

    it('ALTTP-40: has the ways out and between floors', () => {
        expect(pinOf(`stairs0-${ROOM}`)).toMatchObject({ kind: 'exit', label: 'Stairs up to 1F' });
        const out = pinOf(`out${PALACE.entrance}`);
        expect(out.opensPlace).toBe('light-world');
        expect(out.world).toEqual([PALACE.start.x, 0, -PALACE.start.y]);
    });

    it('ALTTP-31: has each pin in one place on the floor, whichever part of it he is in', () => {
        for (const pin of basement.landmarks) {
            const [there, here] = [onPicture(moved, pinOf(pin.id, moved).world), pin.world];
            expect(there, pin.id).toEqual(onPicture(basement, here));
        }
    });
});

describe('where the story’s next step is', () => {
    it('ALTTP-52: is pinned at its chest and its boss, for the Map to draw while it is next', () => {
        for (const [step, on] of [
            ['bow', `chest1-${ROOM}`],
            ['eastern-master', `boss-${ROOM}`],
        ] as const) {
            const pin = pinOf(`step-${step}`);
            expect(pin.goal).toEqual({ locationId: PALACE.id, pinId: pin.id });
            expect(pin.world).toEqual(pinOf(on).world);
        }
    });

    it('ALTTP-84: says how its boss is beaten, once he has been in the room', () => {
        const pin = pinOf('step-eastern-master');
        expect(pin.context).toBe(BOSSES.find(b => b.name === pinOf(`boss-${ROOM}`).label)?.how);
        expect(holds(pin.contextRevealWhen, { rooms: { [BESIDE]: 0xf } })).toBe('unmet');
        expect(holds(pin.contextRevealWhen, { rooms: { [ROOM]: 1 } })).toBe('met');
        expect(pinOf('step-bow').context).toBeUndefined();
    });
});

describe('the ways in from the open', () => {
    const light = need(
        build('light-world').flatMap(o => (o.kind === 'location' ? [o.location] : []))[0]?.map
            ?.layers[0],
        'no world',
    );
    const at = ({ area, column, row }: { area: number; column: number; row: number }) => [
        (area % 8) * 512 + column * 16 + 8,
        0,
        -(row * 16 + 8),
    ];

    it('ALTTP-41: are where the cartridge has them, and open the dungeon', () => {
        const door = pinOf(`dungeon_door_${PALACE.entrance}_0`, light);
        expect(door).toMatchObject({ label: 'Eastern Palace', opensPlace: PALACE.id });
        expect(door.world).toEqual(at(PALACE.way));
        /* and is named only to one who has been in */
        expect(holds(door.revealWhen, {})).toBe('unmet');
        expect(holds(door.revealWhen, { rooms: { [PALACE.basement.room]: 0x01 } })).toBe('met');
    });

    it('ALTTP-42: say what is behind a door that leads into no dungeon, and when it is found', () => {
        const inside = light.landmarks.filter(l => l.category === 'indoors');
        expect(inside).toHaveLength(1);
        const house = need(inside[0], 'no house');
        expect(house.label).toBe('Inside: a chest');
        expect(house.world).toEqual(at(HOUSE.way));
        expect(holds(house.collectedBy, { rooms: { [HOUSE.room]: 0x0f } })).toBe('unmet');
        expect(holds(house.collectedBy, { rooms: { [HOUSE.room]: 0x10 } })).toBe('met');
    });
});
