import type { Condition } from '@mabelguide/sdk';
import { isPast } from './guide.js';
import { happened } from './marks.js';
import { ALL_HEARD } from './melodies.js';
import type { Step } from './steps.js';
import { townOf } from './thing-places.js';

/*
 * Where he can get to at each point of the story, for a button that opens the Map on a place: a town he has been in can be shut off
 * from him, for a while or for good.
 */

/* he leaves them once, and no way leads back: what was there is told, and never pointed to */
const SHUT_FOR_GOOD: readonly string[] = ['Moonside', 'Magicant', 'Sea of Eden', 'Cave of the Past'];
export const isShutForGood = (area: string): boolean => SHUT_FOR_GOOD.includes(townOf(area));

type Part = 'snow' | 'mountains' | 'graves' | 'rest';
const PARTS: ReadonlyMap<string, Part> = new Map<string, Part>([
    ['Winters', 'snow'],
    ['Winters, Cave', 'snow'],
    ['Brick Road’s Dungeon', 'snow'],
    ['Rainy Circle Cave', 'snow'],
    ['Stonehenge Base', 'snow'],
    ['Dalaam', 'mountains'],
    ['Pink Cloud Cave', 'mountains'],
    ['Threed', 'graves'],
    ['Underground Passage', 'graves'],
    ['Grapefruit Falls', 'graves'],
    ['Cave by Grapefruit Falls', 'graves'],
    ['Belch’s Base', 'graves'],
    ['Saturn Valley', 'graves'],
    ['Milky Well Cave', 'graves'],
]);

const not = (condition: Condition): Condition => ({ not: condition });
const between = (from: Step['id'], to: Step['id']): Condition => ({ all: [isPast(from), not(isPast(to))] });
const inTheSnow = between('step-ghosts', 'step-machine');
const inTraining = between('step-cake', 'step-trial');
/* under the tunnel's ghosts, who let nobody back */
const amongGhosts = between('step-bus', 'step-belch');
const nowhereElse: readonly Condition[] = [
    /* by the game's own pair, the cafe's counter and the statue: a later mark can be made before he goes in */
    { all: [happened(145), not(happened(75))] },
    { all: [ALL_HEARD, not(isPast('step-mind'))] },
    between('step-distorter', 'step-past'),
];
const noneOf = (conditions: readonly Condition[]): Condition => not({ any: [...conditions] });

const nameOf = (part: Part): string => `reach-${part}`;
/** By names of their own, since every mark on the Map that a thing opens asks for one. */
export const REACH_CONDITIONS: Readonly<Record<string, Condition>> = {
    /* by the flying machine, which is mended once the tower is behind him */
    [nameOf('snow')]: {
        any: [inTheSnow, { all: [isPast('step-top'), noneOf([inTraining, ...nowhereElse])] }],
    },
    [nameOf('mountains')]: {
        any: [inTraining, { all: [isPast('step-trial'), noneOf([...nowhereElse])] }],
    },
    [nameOf('graves')]: noneOf([inTheSnow, inTraining, ...nowhereElse]),
    /* he walks in the snow while the ghosts hold the others, so that one covers both */
    [nameOf('rest')]: noneOf([inTraining, amongGhosts, ...nowhereElse]),
};
export const canReach = (area: string): Condition => ({ ref: nameOf(PARTS.get(townOf(area)) ?? 'rest') });
