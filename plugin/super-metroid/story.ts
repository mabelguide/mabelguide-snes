import type { Condition } from '@mabelguide/sdk';
import { bossBeaten, happened } from './flags.js';

/* How far she is: who is beaten, and what the game itself marks as having happened. */

const [CRATERIA, BRINSTAR, NORFAIR, WRECKED_SHIP, MARIDIA, TOURIAN] = [0, 1, 2, 3, 4, 5] as const;
/* which of an area's fights: its last one, its middle one, or a statue that gets up */
const [LAST, MIDDLE, STATUE] = [1, 2, 4] as const;

export const FIRST_STATUE = bossBeaten(CRATERIA, STATUE);
export const SPORE_SPAWN = bossBeaten(BRINSTAR, MIDDLE);
export const KRAID = bossBeaten(BRINSTAR, LAST);
export const CROCOMIRE = bossBeaten(NORFAIR, MIDDLE);
export const GOLD_STATUE = bossBeaten(NORFAIR, STATUE);
export const RIDLEY = bossBeaten(NORFAIR, LAST);
export const PHANTOON = bossBeaten(WRECKED_SHIP, LAST);
export const BOTWOON = bossBeaten(MARIDIA, MIDDLE);
export const DRAYGON = bossBeaten(MARIDIA, LAST);
export const MOTHER_BRAIN = bossBeaten(TOURIAN, MIDDLE);

/** the planet wakes: pirates are in the rooms that were empty */
export const ZEBES_AWAKE = happened(0x00);
export const GLASS_BROKEN = happened(0x02);
/** the four statues have gone, and the way down is open */
export const WAY_DOWN_OPEN = happened(0x0a);
export const TUBE_BROKEN = happened(0x0b);
export const ACID_GONE = happened(0x0c);
export const ESCAPING: Condition = { any: [happened(0x0e), MOTHER_BRAIN] };
/** each of the four rooms of Metroids, once none is left in it */
export const METROIDS_GONE: Condition = {
    all: [0x10, 0x11, 0x12, 0x13].map(happened),
};

/** the four whose statues bar the way down */
export const THE_FOUR = [KRAID, PHANTOON, DRAYGON, RIDLEY] as const;
