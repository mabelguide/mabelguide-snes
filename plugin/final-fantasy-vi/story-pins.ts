import type { Condition, MapLandmark, PinRule } from '@mabelguide/sdk';
import { fightAt, fightPin, reached, wonOf } from './guide.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { bossPictureId } from './pictures.js';
import { sidePin, SIDES } from './side-quests.js';
import { CHAPTERS, STEPS, type Spot } from './steps.js';

/*
 * What the story, and what it never asks for, mark in a room: where the next step sends him, whom he
 * fights and where an errand ends. The spots are the cartridge's own, where its scripts start
 * (cartridge.test.ts holds each to them).
 */

interface SpotPin {
    readonly spot: Spot;
    readonly pin: Omit<MapLandmark, 'world'>;
}

interface Boss {
    readonly id: string;
    readonly place: string;
    readonly spot: Spot;
    readonly label: string;
    readonly tip: string;
    readonly foes: readonly number[];
    /** whose picture stands for the fight; none where the game draws it as scenery */
    readonly drawnAs: number | undefined;
    /** he has come to it: nothing is marked before */
    readonly from: Condition | undefined;
    readonly done: Condition | undefined;
}

/** the one the game draws as scenery, not as an enemy */
const IS_SCENERY = 262;
const lastOf = (foes: readonly number[]): number | undefined =>
    foes.at(-1) === IS_SCENERY ? undefined : foes.at(-1);

/* the same one is fought more than once: each fight is marked by its step */
const storyBosses: readonly Boss[] = CHAPTERS.flatMap(chapter =>
    chapter.steps.flatMap(step =>
        (step.fights ?? []).flatMap((fight, i) => {
            const { name, place, spot, tip, foes = [] } = fight;
            return place === undefined || spot === undefined
                ? []
                : [
                      {
                          id: fightPin(step, i),
                          place,
                          spot,
                          label: name,
                          tip,
                          foes,
                          drawnAs: fight.drawnAs ?? lastOf(foes),
                          from: reached(chapter, step),
                          done: wonOf(chapter, step, fight),
                      },
                  ];
        }),
    ),
);

/* an errand's own title: its words name nobody he hasn't met */
const sideBosses: readonly Boss[] = SIDES.flatMap(side => {
    const { place, spot, foes, title, detail, from, done } = side;
    return place === undefined || spot === undefined || foes === undefined || side.fightIsElsewhere
        ? []
        : [
              {
                  id: sidePin(side),
                  place,
                  spot,
                  label: title,
                  tip: detail,
                  foes,
                  drawnAs: lastOf(foes),
                  from,
                  done,
              },
          ];
});
export const BOSSES: readonly Boss[] = [...storyBosses, ...sideBosses];

const ERRANDS = SIDES.filter(
    s => s.spot !== undefined && (s.foes === undefined || s.fightIsElsewhere),
);

const goalPins: ReadonlyArray<SpotPin & { place: string }> = STEPS.flatMap(
    ({ id, title, place, spot, fights }) =>
        /* where he fights at that very spot, the fight is the mark (guide.ts) */
        spot === undefined || fightAt({ place, spot, fights }) !== undefined
            ? []
            : [
                  {
                      place,
                      spot,
                      pin: {
                          id,
                          label: title,
                          kind: 'objective',
                          goal: { locationId: place, pinId: id },
                      },
                  },
              ],
);

const bossPins: ReadonlyArray<SpotPin & { place: string }> = BOSSES.map(
    ({ id, place, spot, label, tip }) => ({
        place,
        spot,
        pin: { id, label, kind: 'poi', category: PIN_CATEGORIES.bosses, context: tip },
    }),
);

const errandPins: ReadonlyArray<SpotPin & { place: string }> = ERRANDS.flatMap(side =>
    side.place === undefined || side.spot === undefined
        ? []
        : [
              {
                  place: side.place,
                  spot: side.spot,
                  pin: {
                      id: sidePin(side),
                      label: side.title,
                      kind: 'poi',
                      category: PIN_CATEGORIES.errands,
                      context: side.detail,
                  },
              },
          ],
);

/** All of these in a room. */
export const storyPinsIn = (place: string): SpotPin[] =>
    [...goalPins, ...bossPins, ...errandPins].filter(p => p.place === place);

/** The ways out a step sends him by, which are always drawn and are ringed while it is next. */
export const STEP_WAYS: ReadonlyMap<string, string> = new Map(
    STEPS.flatMap(({ pin, place }) => (pin === undefined ? [] : [[pin, place] as const])),
);

/* who is fought again at the same spot, as an errand: from then on that is the mark */
const laterAt = ({ id, place, spot }: Boss): Condition[] =>
    sideBosses
        .filter(b => b.id !== id && b.place === place && b.spot.join() === spot.join())
        .flatMap(b => b.from ?? []);

const rule = (
    id: string,
    from: Condition | undefined,
    done: Condition | undefined,
    drawnAs?: number,
    later: readonly Condition[] = [],
): PinRule => {
    return {
        id: `rule-${id}`,
        match: { ids: [id] },
        ...(from ? { hiddenWhen: { any: [{ not: from }, ...later] }, revealWhen: from, contextRevealWhen: from } : {}),
        ...(done ? { collectedBy: done } : {}),
        ...(drawnAs === undefined ? {} : { icon: bossPictureId(drawnAs) }),
    };
};

/** When each is there and when it is behind him. Written here, where a condition can be named. */
export const STORY_PIN_RULES: PinRule[] = [
    ...BOSSES.map(b => rule(b.id, b.from, b.done, b.drawnAs, laterAt(b))),
    ...ERRANDS.map(side => rule(sidePin(side), side.from, side.done)),
];
