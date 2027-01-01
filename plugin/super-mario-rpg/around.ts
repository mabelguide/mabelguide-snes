import type { GameState } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { foeKey, personKey } from './actor-keys.js';
import { BOSS_FOES, LEADS, TOLD_FOES } from './foe-places.js';
import { FOE_NAMES } from './foe-names.js';
import { personName } from './people.js';
import { toWorld } from './places.js';

/* Who is about in a room, and whom he fights, as marks for the Map. */

type Actor = NonNullable<GameState['enemies']>[number];

/** Somebody or something the room has beside him. */
export interface Standing {
    /** its place in the room's list */
    readonly place: number;
    /** in sixteenths of a pixel of the room's sheet */
    readonly x: number;
    readonly y: number;
    readonly height: number;
    readonly way: number;
    /** not there for a scene, or beaten, or not come yet: the game draws nobody */
    readonly isShown: boolean;
    /** 0 a person or thing, 1 a chest, 2 a monster */
    readonly kind: number;
    /** what it takes to start its event: 1 to 5 his talking to it */
    readonly starts: number;
    readonly event: number;
    /** a monster's: which pack of enemies it brings, the low eight bits */
    readonly pack: number;
    readonly sprite: number;
}

/** One of the eight a fight has room for, as it stands. */
export interface Foe {
    readonly place: number;
    readonly foe: number;
    readonly left: number;
    readonly full: number;
}

export const KINDS = { person: 0, monster: 2 } as const;
const PIXEL = 16;
/* from right and on clockwise: a slanting way goes twice as far across as down */
const HEADINGS = [90, 117, 180, 243, 270, 297, 0, 63] as const;
export const headingOf = (way: number): number => need(HEADINGS[way], 'a way');

/* an enemy's picture in the field is its number on from here, but for these */
export const FOE_SPRITES = 0x100;
const LAST_FOE_SPRITE = 0x1ff;
const LOOKS_LIKE: ReadonlyMap<number, number> = new Map([
    /* the small ones, drawn apart for the field */
    [126, 22],
    [138, 7],
    [140, 37],
    [141, 101],
    [145, 89],
    [175, 86],
    [137, 21],
    /* the head of the long one: its other parts aren't told */
    [127, 31],
    /* the copies on the belts */
    [150, 164],
    [151, 165],
    [152, 166],
    [0x191, 120],
]);
/** the flames of the volcano look like another's */
const FLAME = { sprite: 0x115, pack: 106, foe: 85 } as const;

/**
 * Things of a room that start a fight as he touches them, by their event: the cartridge has them as
 * people. `cartridge.test.ts` asks it for each. A boss waiting in his room isn't among them, for
 * nobody is named before he fights.
 */
/* prettier-ignore */
export const FIGHTS_AT_A_TOUCH: readonly number[] = [
    1424, 1428, 378, 389, 402, 403, 405, 407, 410, 411, 412, 1695, 1712, 1717, 3119, 3151, 1556,
    436, 437, 438, 439, 498, 3192, 3193, 3194, 2586, 1323, 3246, 1883, 1884, 1885, 1886, 1887, 1806, 1807,
    3681, 3698, 3705, 3718, 3318, 3319, 1904, 1907, 1908, 1909, 1910, 1911, 1921,
];
const TOUCHED = { first: 6, last: 12 } as const;

/** The enemy a thing of the field stands for: none for one that is none, and for a boss. */
export function foeAt({ kind, starts, event, pack, sprite }: Standing): number | undefined {
    const isMonster = kind === KINDS.monster;
    const isTouched =
        kind === KINDS.person &&
        starts >= TOUCHED.first &&
        starts <= TOUCHED.last &&
        FIGHTS_AT_A_TOUCH.includes(event);
    if (!isMonster && !isTouched) return undefined;
    if (isMonster && sprite === FLAME.sprite && pack === FLAME.pack) return FLAME.foe;
    const isFoeSprite = sprite >= FOE_SPRITES && sprite <= LAST_FOE_SPRITE;
    const foe = LOOKS_LIKE.get(sprite) ?? (isFoeSprite ? sprite - FOE_SPRITES : undefined);
    return foe === undefined || BOSS_FOES.has(foe) || !FOE_NAMES.has(foe) ? undefined : foe;
}

const LAST_TALK = 5;
const personAt = ({ kind, starts, event, sprite }: Standing): string | undefined =>
    kind === KINDS.person && starts >= 1 && starts <= LAST_TALK
        ? personName(sprite, event)
        : undefined;

const whoIs = (foe: number): Pick<Actor, 'label' | 'notes'> => ({
    label: FOE_NAMES.get(foe) ?? 'Enemy',
    /* one of a lesson has no card */
    ...(TOLD_FOES.has(foe) ? { notes: foeKey(foe) } : {}),
});

/** Everybody the picture shows, each where it stands there. */
export function aroundHim(
    standing: readonly Standing[],
    room: number,
): Pick<GameState, 'enemies' | 'npcs'> {
    const at = ({ place, x, y, height, way }: Standing) => {
        const [wx, wy, wz] = toWorld(x / PIXEL, (y - height) / PIXEL);
        return { id: `about-${place}`, x: wx, y: wy, z: wz, headingDeg: headingOf(way), roomId: room };
    };
    const shown = standing.filter(({ isShown }) => isShown);
    return {
        enemies: shown.flatMap(one => {
            const foe = foeAt(one);
            return foe === undefined ? [] : [{ ...at(one), ...whoIs(foe) }];
        }),
        npcs: shown.flatMap(one => {
            const label = personAt(one);
            return label === undefined ? [] : [{ ...at(one), label, notes: personKey(one.sprite) }];
        }),
    };
}

/* in the map's units. A fight has no place on the Map, so they stand in a row before him */
const APART = 40;
const BEFORE_HIM = 48;

export const inFight = (
    foes: readonly Foe[],
    { x, y, z }: NonNullable<GameState['position']>,
    room: number,
): Actor[] =>
    foes.map(({ place, foe, left, full }, i) => ({
        id: `foe-${place}`,
        ...whoIs(foe),
        x: x + (i - (foes.length - 1) / 2) * APART,
        y,
        z: z + BEFORE_HIM,
        roomId: room,
        /* one that blows do nothing to has none to show */
        ...(full > 0 ? { health: { left, full } } : {}),
        ...(LEADS.has(foe) ? { boss: true as const } : {}),
    }));
