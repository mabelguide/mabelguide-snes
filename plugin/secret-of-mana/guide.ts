import type { Catalogue, CatalogueMission, Condition, Walkthrough } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { endsOf } from './been.js';
import { atLeast, SEED_MARKS, within } from './marks.js';
import { lookOfStep } from './looks.js';
import { CHAPTERS, goalPin, sealed, STEPS, type Step } from './steps.js';

/*
 * The steps as the app's pages, and what the save says of them. A step is over by its own mark alone:
 * nearly every mark of the story can be had while some step in front of it is still to do, and a step
 * ticked for the sake of a later one would never be asked for again. Only where a place shuts behind
 * them are the steps that led there over too, for they can't be done any more.
 */

const overName = ({ id }: Step): string => `over-${id.slice('step-'.length)}`;

export const CONDITIONS: Record<string, Condition> = Object.fromEntries(
    CHAPTERS.flatMap(chapter =>
        chapter.steps
            .filter(({ over }) => over !== null)
            .map((step): [string, Condition] => [overName(step), { any: endsOf(chapter, step) }]),
    ),
);

/** Holds once it is behind them, by name; a step nothing ends has none. */
export const overStep = (id: Step['id']): Condition =>
    need(
        isOver(
            need(
                STEPS.find(step => step.id === id),
                id,
            ),
        ),
        `${id} never ends`,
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

/** Holds while they are on it: come to, and not behind them. */
export function onStep(id: Step['id']): Condition {
    const step = need(
        STEPS.find(one => one.id === id),
        id,
    );
    const [come, done] = [reached(step), isOver(step)];
    return { all: [...(come ? [come] : []), ...(done ? [{ not: done }] : [])] };
}

const pinOf = ({ goal, pin }: Step): string | undefined => pin ?? (goal && goalPin(goal));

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
                    locationId: step.sets ?? step.place,
                    shows: [{ icon: lookOfStep(step.id) }],
                    ...(pinId === undefined ? {} : { pinId }),
                    ...(step.needs ? { needs: [...step.needs] } : {}),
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
export interface Seal {
    readonly title: string;
    readonly mark: number;
    readonly place: string;
    readonly pin: string;
    readonly where: string;
    readonly near: Condition;
    readonly reward: string;
}
/* the program holds the spirits' magic at a level that only these raise (README) */
const GROWS = 'All your magic can grow one level further.';
const SPIRIT_FOR = (who: string): string => `A spirit there gives ${who} its magic. ${GROWS}`;
const BOTH = 'the Girl and the Sprite';
const seal = (
    [title, mark, pin]: readonly [string, number, string],
    place: string,
    where: string,
    near: Condition,
    reward = GROWS,
): Seal => ({ title, mark, place, pin, where, near, reward });
const LAST_THREE = atLeast(0x35, 8);
export const SEALS: readonly Seal[] = [
    seal(
        ['The seed of water', WATER, 'seed-139'],
        'water-palace',
        'Water Palace',
        atLeast(0x11, 8),
    ),
    seal(
        ['The seed of earth', EARTH, 'seed-276'],
        'underground-palace',
        'Below the Dwarf Village',
        atLeast(0x18, 2),
        SPIRIT_FOR(BOTH),
    ),
    seal(
        ['The seed of wind', WIND, 'seed-273'],
        'wind-palace',
        'Behind the village the wood hides',
        atLeast(0x21, 2),
        SPIRIT_FOR(BOTH),
    ),
    seal(['The seed of fire', FIRE, 'seed-349'], 'fire-palace', 'Kakkara Desert', atLeast(0x26, 6)),
    seal(
        ['The seed of darkness', DARK, 'seed-375'],
        'dark-palace',
        'A cave on the Mountain Road',
        LAST_THREE,
        SPIRIT_FOR('the Sprite'),
    ),
    seal(
        ['The seed of light', LIGHT, 'seed-120'],
        'gold-tower',
        'The tower of Gold City',
        LAST_THREE,
        SPIRIT_FOR('the Girl'),
    ),
    seal(
        ['The seed of the moon', MOON, 'seed-351'],
        'moon-palace',
        'At the end of the Kakkara Desert',
        LAST_THREE,
        SPIRIT_FOR(BOTH),
    ),
];

export const ISLANDER = { map: 449, event: 0x2f9 } as const;
export const KAKKARA_KING = { map: 89, event: 0x2b0 } as const;
export const DWARF_ELDER = { map: 287, event: 0x366 } as const;
/** He stands there from the seed's return until they fly on. */
export const PALACE_KNIGHT = { map: 139, event: 0x212 } as const;
export const giftPin = ({ map, event }: { map: number; event: number }): string =>
    `gift-${map}-${event}`;

const TAIL = atLeast(0x29, 1);
const BELT = atLeast(0x29, 2);
const MALLET = atLeast(0x5c, 1);
const PALACE_ORB = atLeast(0x59, 1);
const SEED_IS_BACK = atLeast(0x1e, 5);
const FLOWN_ON = atLeast(0x1e, 8);
/** What each favour moves, once whoever gives it has given it. */
export const GIFT_MARKS = {
    tail: TAIL,
    belt: BELT,
    mallet: MALLET,
    palaceOrb: PALACE_ORB,
} as const;

const missions: CatalogueMission[] = [
    ...SEALS.map(({ title, mark, place, pin, where, near, reward }, i): CatalogueMission => {
        const done = within(sealed(mark));
        return {
            id: `seed-${i + 1}`,
            title,
            group: 'side',
            section: SEEDS,
            where,
            reward,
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
        detail: 'Somebody inside the island has far too many of what the king needs. He has something for you in return.',
        reward: 'The Moogle Belt. It turns one of you into a moogle, or back again.',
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
        id: 'favour-knight',
        title: 'A word with the knight',
        group: 'side',
        section: FAVOURS,
        where: 'Water Palace',
        detail: 'He came after the fight for the seed, and is gone once you fly on by cannon.',
        reward: 'An orb for the Whip.',
        done: PALACE_ORB,
        /* not had by then, it can't be had any more */
        when: { any: [PALACE_ORB, { not: FLOWN_ON }] },
        revealWhen: { any: [SEED_IS_BACK, PALACE_ORB] },
        pins: [{ locationId: 'water-palace', pinId: giftPin(PALACE_KNIGHT) }],
    },
    {
        id: 'favour-mallet',
        title: 'A thank-you from the dwarves’ elder',
        group: 'side',
        section: FAVOURS,
        where: 'Dwarf Village',
        detail: 'Speak to him again once the thieves are gone and the seed is home.',
        reward: 'The Midge Mallet. It makes one of you tiny, or as big as before.',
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
