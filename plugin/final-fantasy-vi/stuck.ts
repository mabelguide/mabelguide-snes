import type { Condition } from '@mabelguide/sdk';
import { FOES_SET, happened } from './flags.js';
import { FOE_COUNT } from './foe-names.js';
import { onStep } from './guide.js';

/* When somebody is stuck: on a step, or in the part of one that has a beginning of its own. */

/* what the game's own scenes set: as he sits down at the table, and as the clock on the way back starts */
const AT_TABLE = happened(0x13c);
const CLOCK_RUNS = happened(0x2bc);

const PARTS: Readonly<Record<string, Condition>> = {
    'dinner-soldiers': { all: [{ ref: onStep('step-dinner') }, { not: AT_TABLE }] },
    'dinner-table': { all: [{ ref: onStep('step-dinner') }, AT_TABLE] },
    'edge-clock': { all: [{ ref: onStep('step-edge') }, CLOCK_RUNS] },
};

/** Holds while he is in this part of the story: a name of the list above, or a step's. */
export const isIn = (moment: string): Condition => PARTS[moment] ?? { ref: onStep(`step-${moment}`) };

const IN_A_FIGHT = 'in-a-fight';
const FOE_BYTES = Array.from({ length: FOE_COUNT / 8 }, (_, index) => index);
/** What it asks by name, for the pack's table. */
export const FIGHT_CONDITIONS: Record<string, Condition> = {
    [IN_A_FIGHT]: { any: FOE_BYTES.map(index => ({ bit: { set: FOES_SET, index, mask: 0xff } })) },
};
export const NOT_FIGHTING: Condition = { not: { ref: IN_A_FIGHT } };
