import type { Condition } from '@mabelguide/sdk';
import { everHappened } from './guide.js';
import { happened } from './marks.js';

/* The mark of the city's own, and the one a scene in Threed ends with, which makes that and takes it back. */
const CITY = 214;
const BUS_GONE = 300;
/* The one of the world below is gone for a scene; what guards its last melody was beaten before. */
const BELOW = 220;
const BEATEN_BELOW = 197;

/**
 * He has been to a place, by the mark that says so. A scene in Threed makes the city's for as long as
 * it lasts, long before he gets there: it counts only once that scene is over.
 */
export function beenSince(mark: number): Condition {
    if (mark === CITY) return { all: [happened(CITY), everHappened(BUS_GONE)] };
    if (mark === BELOW) return { any: [happened(BELOW), happened(BEATEN_BELOW)] };
    return everHappened(mark);
}
