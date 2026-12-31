import type { Catalogue, CatalogueMission, Condition, Walkthrough } from '@mabelguide/sdk';
import { atLeast, SEED_MARKS, within } from './marks.js';
import { CHAPTERS, sealed, STEPS, type Step } from './steps.js';

/*
 * The steps as the app's pages, and what the save says of them. A step is over by its own mark alone:
 * nearly every mark of the story can be had while some step in front of it is still to do, and a step
 * ticked for the sake of a later one would never be asked for again. Only where a place shuts behind
 * them are the steps that led there over too, for they can't be done any more.
 */

const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;

const ownEnd = ({ over }: Step): Condition[] => (over === null ? [] : [within(over)]);

export const CONDITIONS: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(({ steps }) =>
        steps
            .filter(({ over }) => over !== null)
            .map((step): [string, Condition] => {
                const shut = steps.slice(steps.indexOf(step) + 1).filter(s => s.isShut);
                return [overName(step), { any: [step, ...shut].flatMap(ownEnd) }];
            }),
    ),
);

/** Holds once it is behind them: done, or shut. */
const isOver = (step: Step): Condition | undefined =>
    step.over === null ? undefined : { ref: overName(step) };
/** Holds once they have come to this step: the one before it that isn't free is over. */
function reached(step: Step): Condition | undefined {
    const before = STEPS.slice(0, STEPS.indexOf(step)).filter(s => !s.isFree || !step.isFree);
    const last = before[before.length - 1];
    return last && isOver(last);
}

const pinOf = ({ goal, pin }: Step): string | undefined =>
    pin ?? (goal && `goal-${goal.map}-${goal.event}`);

const walkthrough: Walkthrough = {
    chapters: CHAPTERS.map(({ id, title, steps }) => {
        const [first] = steps;
        const begun = first && reached(first);
        return {
            id,
            title,
            ...(begun ? { revealWhen: begun } : {}),
            steps: steps.map(step => {
                const done = isOver(step);
                /* what lies ahead is counted, not read out; what can be done in any order is, at once */
                const come = reached(step);
                const told = step.isFree && come && done ? { any: [come, done] } : (done ?? come);
                const pinId = pinOf(step);
                return {
                    id: step.id,
                    title: step.title,
                    text: step.text,
                    locationId: step.place,
                    ...(pinId === undefined ? {} : { pinId }),
                    ...(done ? { done } : {}),
                    ...(told ? { revealWhen: told } : {}),
                };
            }),
        };
    }),
};

const SEEDS = 'Mana Seeds';
const FAVOURS = 'Worth the Way';

const [WATER, EARTH, WIND, FIRE, LIGHT, DARK, MOON] = SEED_MARKS;
/* each with its place there, its pin, and a mark that says the story has come near it */
const SEALS: readonly (readonly [
    title: string,
    mark: number,
    place: string,
    pin: string,
    where: string,
    near: Condition,
])[] = [
    ['The seed of water', WATER, 'water-palace', 'seed-139', 'Water Palace', atLeast(0x11, 8)],
    [
        'The seed of earth',
        EARTH,
        'underground-palace',
        'seed-276',
        'Below the Dwarf Village',
        atLeast(0x18, 2),
    ],
    [
        'The seed of wind',
        WIND,
        'wind-palace',
        'seed-273',
        'Behind the village the wood hides',
        atLeast(0x21, 2),
    ],
    ['The seed of fire', FIRE, 'fire-palace', 'seed-349', 'Kakkara Desert', atLeast(0x26, 6)],
    [
        'The seed of darkness',
        DARK,
        'dark-palace',
        'seed-375',
        'A cave on the Mountain Road',
        atLeast(0x35, 8),
    ],
    [
        'The seed of light',
        LIGHT,
        'gold-tower',
        'seed-120',
        'The tower of Gold City',
        atLeast(0x35, 8),
    ],
    [
        'The seed of the moon',
        MOON,
        'moon-palace',
        'seed-351',
        'At the end of the Kakkara Desert',
        atLeast(0x35, 8),
    ],
];

export const ISLANDER = { map: 449, event: 0x2f9 } as const;
export const KAKKARA_KING = { map: 89, event: 0x2b0 } as const;
export const DWARF_ELDER = { map: 287, event: 0x366 } as const;
export const giftPin = ({ map, event }: { map: number; event: number }): string =>
    `gift-${map}-${event}`;

const TAIL = atLeast(0x29, 1);
const BELT = atLeast(0x29, 2);
const MALLET = atLeast(0x5c, 1);

const missions: CatalogueMission[] = [
    ...SEALS.map(([title, mark, place, pin, where, near], i): CatalogueMission => {
        const done = within(sealed(mark));
        return {
            id: `seed-${i + 1}`,
            title,
            group: 'side',
            section: SEEDS,
            where,
            done,
            revealWhen: { any: [near, done] },
            pins: [{ locationId: place, pinId: pin }],
        };
    }),
    {
        id: 'favour-tail',
        title: 'Something for a king who is thirsty',
        group: 'side',
        section: FAVOURS,
        where: 'Turtle Island, far out at sea, then Kakkara',
        detail: 'Somebody inside the island has far too many of what the king needs. He thanks you with a belt.',
        steps: [
            { id: 'favour-tail-got', label: 'Ask inside Turtle Island', done: TAIL },
            { id: 'favour-tail-given', label: 'Bring it to the king in Kakkara', done: BELT },
        ],
        done: BELT,
        revealWhen: { any: [atLeast(0x35, 8), TAIL] },
        pins: [
            {
                locationId: 'turtle-island',
                pinId: giftPin(ISLANDER),
                when: { not: TAIL },
            },
            { locationId: 'kakkara', pinId: giftPin(KAKKARA_KING) },
        ],
    },
    {
        id: 'favour-mallet',
        title: 'A thank-you from the dwarves’ elder',
        group: 'side',
        section: FAVOURS,
        where: 'Dwarf Village',
        detail: 'Speak to him again once the thieves are gone and the seed is home.',
        done: MALLET,
        revealWhen: { any: [atLeast(0x1e, 5), MALLET] },
        pins: [{ locationId: 'dwarf-village', pinId: giftPin(DWARF_ELDER) }],
    },
];

export const GUIDE: Pick<Catalogue, 'conditions' | 'missions' | 'missionSections' | 'walkthrough'> =
    {
        conditions: CONDITIONS,
        missions,
        missionSections: [
            {
                section: SEEDS,
                note: 'Hold the sword up to each. The story asks for all of these.',
                revealWhen: atLeast(0x11, 8),
            },
            { section: FAVOURS, revealWhen: { any: [atLeast(0x1e, 5), MALLET, TAIL] } },
        ],
        walkthrough,
    };
