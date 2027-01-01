import type { Bytes, GameState } from '@mabelguide/sdk';
import { FIGHTER, FIGURES, RAM } from './addresses.js';
import { findBoss } from './bosses.js';
import { findFight, isInPlainSight } from './fights.js';
import { BUTTERFLY, foeName, FOES, isFoe, MET_BYTES, MET_SET } from './foes.js';
import { toWorld } from './places.js';

/*
 * Who is about him: in the open, the enemies that are on the screen with him, and in a fight, those
 * who are still in it. The game puts enemies there before they come into sight: those are not told.
 */

type Marks = Pick<GameState, 'enemies' | 'npcs'>;
type Actor = NonNullable<GameState['enemies']>[number];

export interface Spot {
    readonly x: number;
    readonly y: number;
}

/** One who walks or stands about, as the game has them. */
export interface Figure extends Spot {
    readonly slot: number;
    /** the enemy's own number, for a wild one and for who will fight him */
    readonly foe: number;
    /** whether the map has a mark of its own there, which shows once he has met one (room-pins.ts) */
    readonly isOnMap: boolean;
}
export interface Fighter {
    readonly slot: number;
    readonly foe: number;
    readonly left: number;
    readonly full: number;
}

const NONE = 0xffff;
const SEES = { across: 128, down: 112 } as const;
/* the top bit of a figure's number for its person: a wild enemy, and the fight it brings */
const IS_WILD = 0x8000;

/** How much of work RAM each read of the figures takes: a word for each. */
export const FIGURE_LIST_BYTES = FIGURES * 2;
export type FigureLists = Readonly<Record<keyof typeof RAM.figures, Bytes>>;

export function figuresIn(lists: FigureLists): Figure[] {
    return Array.from({ length: FIGURES }, (_, slot) => {
        const at = (key: keyof FigureLists): number => lists[key].readUInt16LE(slot * 2);
        /* one that is gone keeps its number: only what it is doing says that it is there */
        if (at('doing') === NONE) return [];
        const person = at('person');
        const fight = findFight(person);
        const foe =
            person >= IS_WILD && person !== NONE
                ? at('foe')
                : fight && isInPlainSight(fight)
                  ? fight.foe
                  : NONE;
        /* a boss's mark and its figure are one in the app */
        const isOnMap = person < IS_WILD && !findBoss(foe);
        return foe === BUTTERFLY || isFoe(foe)
            ? [{ slot, foe, x: at('x'), y: at('y'), isOnMap }]
            : [];
    }).flat();
}

const FOES_SIDE = 1;
/** From how many there are to the end of the last one's record. */
export const FIGHTERS_BYTES =
    RAM.fighters - RAM.foesInFight + FIGHTER.count * FIGHTER.bytes;

export function fightersIn(bytes: Bytes): Fighter[] {
    return Array.from({ length: FIGHTER.count }, (_, slot) => {
        const start = RAM.fighters - RAM.foesInFight + slot * FIGHTER.bytes;
        const foe = bytes.readUInt16LE(start + FIGHTER.id);
        const isOne =
            bytes.readUInt8(start + FIGHTER.isIn) !== 0 &&
            bytes.readUInt8(start + FIGHTER.side) === FOES_SIDE &&
            isFoe(foe);
        const left = bytes.readUInt16LE(start + FIGHTER.hp);
        /* beaten, it stays in the list for a moment */
        if (!isOne || left === 0) return [];
        return [{ slot, foe, left, full: bytes.readUInt16LE(start + FIGHTER.maxHp) }];
    }).flat();
}

const isSeen = (him: Spot, { x, y }: Figure): boolean =>
    Math.abs(x - him.x) <= SEES.across && Math.abs(y - him.y) <= SEES.down;

const KEYS: ReadonlyMap<number, string> = new Map(
    FOES.flatMap(({ key, numbers }) => numbers.map(number => [number, key] as const)),
);
const named = (foe: number): Pick<Actor, 'label' | 'notes' | 'boss'> => {
    const key = KEYS.get(foe);
    return {
        label: foeName(foe),
        ...(key === undefined ? {} : { notes: key }),
        ...(findBoss(foe) ? { boss: true } : {}),
    };
};
const placed = (x: number, y: number) => {
    const [worldX, worldY, worldZ] = toWorld(x, y);
    return { x: worldX, y: worldY, z: worldZ };
};

/** The marks of those on the screen, and who they are. */
export function figuresNear(figures: readonly Figure[], him: Spot): Marks & { met: number[] } {
    const seen = figures.filter(figure => isSeen(him, figure));
    const enemies = seen
        .filter(({ foe, isOnMap }) => foe !== BUTTERFLY && !isOnMap)
        .map(({ slot, foe, x, y }): Actor => ({ id: `foe-${slot}`, ...named(foe), ...placed(x, y) }));
    const npcs = seen
        .filter(({ foe }) => foe === BUTTERFLY)
        .map(({ slot, x, y }) => ({
            id: `foe-${slot}`,
            label: foeName(BUTTERFLY),
            ...placed(x, y),
        }));
    return {
        ...(enemies.length > 0 ? { enemies } : {}),
        ...(npcs.length > 0 ? { npcs } : {}),
        met: seen.map(({ foe }) => foe),
    };
}

/* a fight has no place of its own: whom he fights stand in a row before him */
const APART = 24;
const BEFORE_HIM = 32;

export function fightersNear(fighters: readonly Fighter[], him: Spot): Marks & { met: number[] } {
    const enemies = fighters.map(
        ({ slot, foe, left, full }, i): Actor => ({
            id: `fighter-${slot}`,
            ...named(foe),
            ...placed(him.x + (i - (fighters.length - 1) / 2) * APART, him.y - BEFORE_HIM),
            health: { left, full },
        }),
    );
    return { ...(enemies.length > 0 ? { enemies } : {}), met: fighters.map(({ foe }) => foe) };
}

/** Whom he has met, a bit for each by its number. */
export function withMet(before: readonly number[], foes: readonly number[]): number[] {
    const met = Array.from({ length: MET_BYTES }, (_, i) => before[i] ?? 0);
    for (const foe of foes) met[foe >> 3] = (met[foe >> 3] ?? 0) | (1 << (foe & 7));
    return met;
}
export const metFlags = (met: readonly number[]): Record<string, number[]> => ({
    [MET_SET]: withMet(met, []),
});
