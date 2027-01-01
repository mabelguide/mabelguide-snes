import type { Bytes, GameState } from '@mabelguide/sdk';
import { RAM } from './addresses.js';
import { FOES_SET } from './flags.js';
import { FOE_COUNT, FOE_KEYS } from './foe-names.js';
import { SIDES } from './side-quests.js';
import { STEPS } from './steps.js';

/*
 * Whom he fights, as the fight's own lists have them. A fight has no place on the map of its own, so
 * they stand in a row before him.
 */

/* the story's own, and whoever an errand is about */
const BOSSES: ReadonlySet<number> = new Set([
    ...STEPS.flatMap(({ fights = [] }) => fights.flatMap(({ foes = [] }) => foes)),
    ...SIDES.flatMap(({ foes = [] }) => foes),
]);

const PLACES = 6;
export const FOE_LIST_BYTES = PLACES * 2;

export interface Fighter {
    readonly place: number;
    readonly foe: number;
    readonly left: number;
    readonly full: number;
}

/** The fight's lists, from the mark of who is there to the end of the last one asked for. */
export const FOES = { from: RAM.foesThere, bytes: RAM.foeMaxHp + FOE_LIST_BYTES - RAM.foesThere } as const;

/** Whom he fights now: the fallen, the empty places and those yet to come in left out. */
export function fightersIn(numbers: Bytes, lists: Bytes): Fighter[] {
    const there = lists.readUInt8(0);
    return Array.from({ length: PLACES }, (_, place) => {
        const word = (list: number): number => lists.readUInt16LE(list - FOES.from + place * 2);
        return {
            place,
            foe: numbers.readUInt16LE(place * 2),
            left: word(RAM.foeHp),
            full: word(RAM.foeMaxHp),
        };
    }).filter(
        ({ place, foe, left, full }) =>
            ((there >> place) & 1) === 1 && foe < FOE_COUNT && left > 0 && left <= full,
    );
}

const APART = 24;
const BEFORE_HIM = 32;

/** Their marks on the Map, and who they are for the pages that wait until he has met them. */
export function foesNear(
    fighters: readonly Fighter[],
    position: GameState['position'],
): Pick<GameState, 'enemies' | 'flagSets'> {
    const seen = Array.from({ length: FOE_COUNT / 8 }, () => 0);
    for (const { foe } of fighters) seen[foe >> 3] = (seen[foe >> 3] ?? 0) | (1 << (foe & 7));
    const enemies = position
        ? fighters.flatMap(({ place, foe, left, full }, i) => {
              const known = FOE_KEYS.get(foe);
              /* a part of a scene the game itself gives no name */
              if (!known) return [];
              return [
                  {
                      id: `foe-${place}`,
                      label: known.name,
                      notes: known.key,
                      ...(BOSSES.has(foe) ? { boss: true as const } : {}),
                      x: position.x + (i - (fighters.length - 1) / 2) * APART,
                      y: position.y,
                      z: position.z + BEFORE_HIM,
                      health: { left, full },
                  },
              ];
          })
        : [];
    return { ...(enemies.length > 0 ? { enemies } : {}), flagSets: { [FOES_SET]: seen } };
}
