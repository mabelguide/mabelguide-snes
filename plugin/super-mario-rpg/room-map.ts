import { guard, type AssetOutput, type MapLandmark, type MapLayer } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { OUTLINE } from './colours.js';
import { GraphicsStore, paintRoom } from './graphics.js';
import { CELL_HIGH, CELL_WIDE, groundOf, type Cell } from './ground.js';
import { partOf, wholeOf, type Part } from './part.js';
import { floorId, toWorld, type FloorPlan, type PlacePlan } from './places.js';
import { reachedWhen } from './reached.js';
import { storyPins, pinsOf, type PicturedFloor } from './room-pins.js';
import { floorsOf, roomOf, thingsOf, waysOf, type Spot } from './rooms.js';
import { leadsFromWorld, leadsOf } from './scripts.js';

/* A place as the app's Map has it: a floor for each of its rooms, a pixel of the game to a unit. */

const HYSTERESIS_MS = 200;
const ENCODING = { format: 'webp', lossless: true } as const;
const [HALF_WIDE, HALF_HIGH] = [CELL_WIDE / 2, CELL_HIGH / 2];

/** Where the ways and things of a place's own rooms, or the map of the world, set him down in a
 * room: some rooms are only come into. */
const arrivalsIn = (rom: Cartridge, place: PlacePlan, { rooms }: FloorPlan): Spot[] =>
    [
        ...leadsFromWorld(rom),
        ...place.floors
            .flatMap(floor => floor.rooms)
            .flatMap(n => [
                ...waysOf(rom, n),
                ...[...floorsOf(rom, n), ...thingsOf(rom, n)].flatMap(({ event }) => leadsOf(rom, event)),
            ]),
    ].flatMap(({ to, arrives }) =>
            to.kind === 'room' && arrives && rooms.includes(to.number) ? [arrives] : [],
        );

/** Where the event named for a floor sets him down in it. */
function startsOf(rom: Cartridge, { name, rooms, startsBy }: FloorPlan): Spot[] {
    if (startsBy === undefined) return [];
    const starts = leadsOf(rom, startsBy).flatMap(({ to, arrives }) =>
        to.kind === 'room' && arrives && rooms.includes(to.number) ? [arrives] : [],
    );
    guard(starts.length > 0, () => `${name}: event ${startsBy} doesn't lead there`);
    return starts;
}

export function drawFloor(rom: Cartridge, store: GraphicsStore, place: PlacePlan, plan: FloorPlan): PicturedFloor {
    const [first] = plan.rooms;
    const room = roomOf(rom, first);
    const graphics = store.of(room);
    /* a way out of any state of the room is a spot he can stand on */
    const spots = plan.rooms.flatMap(n => [...waysOf(rom, n), ...floorsOf(rom, n)].map(({ at }) => at));
    const from = [...spots, ...startsOf(rom, plan), ...arrivalsIn(rom, place, plan)];
    const cells = groundOf(rom, store, graphics, from);
    /* a chest hangs in the air, higher than anything drawn in some rooms, and a way may lie just below */
    const marks = pinsOf(rom, place, { plan, cells }).map(({ world: [, , down] }) => -down);
    const painted = paintRoom(graphics, room);
    const part = plan.isWhole ? wholeOf(painted, room) : partOf(painted, room, cells, marks);
    return { plan, cells, part };
}

/** What is walked on is drawn over what stands in the way, and both a diamond at a time. */
function outlineOf({ cells, part }: PicturedFloor) {
    const diamond = ({ x, y }: Cell): string =>
        `M${x - part.left} ${y - part.top - HALF_HIGH}l${HALF_WIDE} ${HALF_HIGH}l-${HALF_WIDE} ${HALF_HIGH}l-${HALF_WIDE} -${HALF_HIGH}Z`;
    return (['wall', 'water', 'ground'] as const).flatMap(kind => {
        const path = cells
            .filter(cell => cell.kind === kind)
            .map(diamond)
            .join('');
        return path === '' ? [] : [{ fill: OUTLINE[kind], paths: [path] }];
    });
}

/** Three corners the app may measure a map by. */
const cornersOf = ({ left, top, width, height }: Part): MapLandmark[] =>
    (
        [
            [left, top],
            [left + width, top],
            [left, top + height],
        ] as const
    ).map(([x, y], i) => ({
        id: `corner${i + 1}`,
        label: `Corner ${i + 1}`,
        world: toWorld(x, y),
        kind: 'calibration',
    }));

const layerOf = (rom: Cartridge, place: PlacePlan, floor: PicturedFloor): MapLayer => {
    const { plan, part } = floor;
    return {
    id: floorId(plan),
    name: plan.name,
    priority: 1,
    rooms: [...plan.rooms],
    svg: `maps/${floorId(plan)}.svg`,
    viewBox: [part.width, part.height],
    affine: [1, 0, -part.left, 0, -1, -part.top],
    headingOffsetDeg: 0,
    headingSign: 1,
    landmarks: [
        ...pinsOf(rom, place, floor),
        ...storyPins(rom, place, floor),
        ...cornersOf(part),
    ],
    };
};

export function placeOutputs(rom: Cartridge, place: PlacePlan): AssetOutput[] {
    const store = new GraphicsStore(rom);
    const floors = place.floors.map(plan => drawFloor(rom, store, place, plan));
    const [first] = floors;
    if (!first) return [];
    const reached = reachedWhen(place.id);
    return [
        ...floors.flatMap((floor): AssetOutput[] => {
            const { width, height, pixels } = floor.part;
            const id = floorId(floor.plan);
            return [
                { kind: 'floorplan', id, drawing: { width, height, layers: outlineOf(floor) } },
                { kind: 'image', id, purpose: 'map', encoding: ENCODING, width, height, pixels },
            ];
        }),
        {
            kind: 'location',
            id: place.id,
            location: {
                name: place.name,
                ...(reached ? { reachedWhen: reached } : {}),
                map: {
                    viewBox: [first.part.width, first.part.height],
                    hysteresisMs: HYSTERESIS_MS,
                    layers: floors.map(floor => layerOf(rom, place, floor)),
                },
            },
        },
    ];
}
