import type { Condition, MapLandmark, PinRule } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { FOE_SPRITES } from './around.js';
import { FOE_NAMES } from './foe-names.js';
import { BOSSES, leadOf, type Boss } from './foe-places.js';
import { isFought } from './foes.js';
import { isOver, reached } from './guide.js';
import { lookId } from './looks.js';
import { happened } from './marks.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { STEPS, stepWith } from './steps.js';

/*
 * Where each big fight is. Once he can come to it, it is marked without a name; he is named, with his
 * picture and how he is beaten, as the fight begins. Where the step that is next ends at that very
 * spot, Next marks it until then, with how he is beaten on its card.
 */

const pinId = ({ id }: Boss): string => `boss-${id}`;
export const nameOfFight = (boss: Boss): string =>
    boss.name ?? need(FOE_NAMES.get(leadOf(boss)), 'a name');
const spriteOf = (boss: Boss): number => FOE_SPRITES + (boss.drawnAs ?? leadOf(boss));
/** two in one scene have one mark */
const withNext = (boss: Boss): Boss[] => {
    const next = BOSSES[BOSSES.indexOf(boss) + 1];
    return next?.follows ? [boss, next] : [boss];
};
/** The fights with a mark of their own. */
export const MARKED: readonly Boss[] = BOSSES.filter(({ follows }) => !follows);
export const BOSS_LOOKS: readonly number[] = MARKED.map(spriteOf);

const tipOf = (boss: Boss): string =>
    withNext(boss)
        .map(({ tip }) => tip)
        .join(' Then, with no rest between: ');

interface Spot {
    readonly room: number;
    readonly event?: number | undefined;
}
const isAt = (a: Spot, b: Spot): boolean => a.room === b.room && a.event === b.event;

/** How whoever waits at a goal's spot is beaten, for the card of a mark that names nobody. The app
 *  tells a goal's card at every level, so it has to be held back until the fight here too. */
export function tipAt(goal: Spot): Pick<MapLandmark, 'context' | 'contextRevealWhen'> {
    const boss = MARKED.find(b => isAt(b, goal));
    return boss ? { context: tipOf(boss), contextRevealWhen: { any: withNext(boss).map(isFought) } } : {};
}

/** Those fought in any of a floor's rooms. */
export const bossesIn = (rooms: readonly number[]): ReadonlyArray<Spot & { pin: Omit<MapLandmark, 'world'> }> =>
    MARKED.filter(({ room }) => rooms.includes(room)).map(boss => ({
        room: boss.room,
        event: boss.event,
        pin: {
            id: pinId(boss),
            label: withNext(boss).map(nameOfFight).join(' and '),
            kind: 'poi',
            category: PIN_CATEGORIES.bosses,
            context: tipOf(boss),
        },
    }));

function ruleOf(boss: Boss): PinRule {
    const step = boss.over && stepWith(boss.over);
    const own = boss.mark && happened(boss.mark);
    const isStepOver = step && isOver(step);
    const done = own ?? isStepOver;
    const met: Condition = {
        any: [...withNext(boss).map(isFought), ...(done ? [done] : [])],
    };
    const open: Condition[] = [
        (step ? reached(step) : boss.from && isOver(stepWith(boss.from))) ?? { all: [] },
        ...(boss.after ? [happened(boss.after)] : []),
    ];
    /* Next has the spot until then; and one whose end the game keeps no mark of would stand there for good */
    const isOnlyFought = !done || STEPS.some(s => isAt(s, boss));
    return {
        id: `rule-${pinId(boss)}`,
        match: { ids: [pinId(boss)] },
        hiddenWhen: {
            any: [
                isOnlyFought ? { not: met } : { not: { any: [met, { all: open }] } },
                /* passed by for good */
                ...(boss.canBePassed && own && isStepOver ? [{ all: [isStepOver, { not: own }] }] : []),
            ],
        },
        revealWhen: met,
        contextRevealWhen: met,
        ...(done ? { collectedBy: done } : {}),
        icon: lookId(spriteOf(boss)),
    };
}
export const BOSS_RULES: PinRule[] = MARKED.map(ruleOf);
