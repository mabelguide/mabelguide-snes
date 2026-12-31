import type { Condition } from '@mabelguide/sdk';
import { AREA_NOW, HERE_SET } from './flags.js';

/* The save keeps no word of which parts of the open he has been in: only where he is now says it. */

/** He is out in this area now. */
export const inArea = (area: number): Condition => ({
    byte: { set: HERE_SET, index: AREA_NOW, eq: area },
});
