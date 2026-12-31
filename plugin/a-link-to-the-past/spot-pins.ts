import type { MapLandmark } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { ROM } from './addresses.js';
import { HEART_PIECE, thingsIn, thingsOf, type Area } from './overworld.js';
import { toWorld, WATERFALL } from './overworld-size.js';
import { pathEndIn } from './path-end.js';
import type { Spot as Point } from './palace-things.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import type { WorldPlace } from './places.js';
import { metWhen, spotPin, spotPlace, SPOTS, type Spot } from './spots.js';
import type { WorldDoor } from './world-doors.js';
import { heartPin } from './world-pins.js';

/* Where the people, shops and finds of spots.ts are, by the player's own cartridge. */

export interface Open {
    readonly rom: Uint8Array;
    readonly machine: Machine;
    readonly areas: readonly Area[];
    /** the ways in from this world */
    readonly doors: readonly WorldDoor[];
}

const placesOf = ({ at }: Spot, { rom, machine, areas, doors }: Open): readonly Point[] => {
    if ('door' in at) {
        const ways = doors.filter(d => d.entrance === at.door);
        /* the cartridge lists a door again for the hole a bomb makes of it */
        return ways.filter((d, i) => ways.findIndex(w => w.x === d.x && w.y === d.y) === i);
    }
    const area = areas.find(a => a.index === at.area);
    if (!area) return [];
    if ('tile' in at) return [pathEndIn(rom, area, at.tile)].filter(p => p !== undefined);
    return thingsIn(machine, area)
        .filter(t => t.kind === at.kind)
        .slice(0, 1);
};

/** which of the Map's lists each is in */
const IN_LIST: Readonly<Record<Spot['group'], Pick<MapLandmark, 'category'>>> = {
    finds: { category: PIN_CATEGORIES.finds },
    places: { category: PIN_CATEGORIES.places },
    people: { category: PIN_CATEGORIES.people },
};

export function spotPins(open: Open, { id: place }: WorldPlace): MapLandmark[] {
    return SPOTS.filter(spot => spotPlace(spot) === place).flatMap(spot =>
        placesOf(spot, open).map(({ x, y }, n): MapLandmark => ({
            /* the first has the plain id, which Items and Missions open */
            id: n === 0 ? spotPin(spot.id) : `${spotPin(spot.id)}_${n + 1}`,
            label: spot.label,
            context: spot.text,
            world: toWorld(x, y),
            kind: 'poi',
            ...IN_LIST[spot.group],
            revealWhen: metWhen(spot),
            ...(spot.over ? { collectedBy: spot.over } : {}),
        })),
    );
}

/* the path that leaves the world for the waterfall, by the area it is in and the tile it is made of */
const WAY_THERE = { area: 0x0f, tile: 0xad } as const;

/** The one heart piece that lies off both maps: marked where the path leaves for it. */
export function farHeartPin({ rom, machine, areas }: Open): MapLandmark[] {
    const isThere = thingsOf(machine, ROM.areaThings[0], WATERFALL).some(
        t => t.kind === HEART_PIECE,
    );
    const area = areas.find(a => a.index === WAY_THERE.area);
    const at = isThere && area ? pathEndIn(rom, area, WAY_THERE.tile) : undefined;
    if (!at) return [];
    return [
        {
            ...heartPin({ area: WATERFALL, x: at.x, y: at.y }),
            context: 'It lies past here, off the edge of the map.',
        },
    ];
}
