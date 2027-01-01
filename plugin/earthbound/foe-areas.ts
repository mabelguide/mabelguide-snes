import type { Condition } from '@mabelguide/sdk';
import { beenSince } from './been.js';
import { AREAS, BEEN_THERE } from './names.js';
import { placeId } from './places.js';

/*
 * The towns and caves an enemy is listed under. The save says of a town that he has been there; of a
 * cave it says so only once what is at its end is done, so till then its enemies wait to be met.
 */

const BEEN_THROUGH: ReadonlyMap<string, number> = new Map([
    ...BEEN_THERE,
    ['Giant Step Cave', 190],
    ['Cave by Twoson', 86],
    ['Peaceful Rest Valley', 86],
    ['Cave by Happy Happy Village', 86],
    ['Lilliput Steps Cave', 191],
    ['Underground Passage', 603],
    ['Winters, Cave', 14],
    ['Brick Road’s Dungeon', 127],
    ['Rainy Circle Cave', 192],
    ['Stonehenge Base', 70],
    ['Grapefruit Falls', 213],
    ['Belch’s Base', 71],
    ['Milky Well Cave', 193],
    ['Milky Well', 193],
    ['Road to the Desert', 370],
    ['Monkey Caves', 554],
    ['Gold Mine', 282],
    ['Fourside, Sewers', 194],
    ['Moonside', 75],
    ['Pink Cloud Cave', 195],
    ['Pyramid', 348],
    ['Dungeon Man', 218],
    ['Lumine Hall Cave', 196],
    ['Fire Spring Cave', 197],
    ['Fire Spring', 197],
    ['Magicant', 74],
    ['Sea of Eden', 74],
    ['Cave of the Past', 73],
]);

export interface FoeArea {
    readonly id: string;
    readonly name: string;
    /** the app's places that are this town's or cave's alone */
    readonly places: readonly string[];
    /** holds once he has been through it */
    readonly been: Condition;
}

const slugOf = (name: string): string =>
    name
        .toLowerCase()
        .replace(/[’']/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '');

/* rooms are named by tiles and colours, or by those and a number of their own */
function placesOf(name: string): string[] {
    const paints = new Map<string, Set<string>>();
    for (const [key, area] of AREAS) {
        const [paint = key] = key.split('/');
        paints.set(paint, (paints.get(paint) ?? new Set()).add(area));
    }
    return [...paints]
        .filter(([, areas]) => areas.size === 1 && areas.has(name))
        .map(([paint]) => placeId(Number(paint)));
}

export const FOE_AREAS: ReadonlyMap<string, FoeArea> = new Map(
    [...new Set(AREAS.values())].flatMap(name => {
        const mark = BEEN_THROUGH.get(name);
        return mark === undefined
            ? []
            : [
                  [
                      name,
                      { id: slugOf(name), name, places: placesOf(name), been: beenSince(mark) },
                  ] as const,
              ];
    }),
);
