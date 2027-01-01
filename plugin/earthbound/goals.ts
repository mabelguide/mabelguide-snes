import { need } from '../console/need.js';
import { STEPS, type Step } from './steps.js';

/*
 * The spot each step of the story is done at: whoever or whatever stands there, by the game's own number, and what the
 * spot is called. Next says it on the Map, so it is worded as the step is, and names nobody he hasn't met by then.
 */

const GOAL = /^goal-(\d+)$/;
const personOf = ({ pin }: Step): number | undefined => {
    const person = GOAL.exec(pin ?? '')?.[1];
    return person === undefined ? undefined : Number(person);
};

/** Whom a step is done with, by their numbers, and in which place: their pins are drawn for Next alone. */
export const GOALS: ReadonlyMap<number, string> = new Map(
    STEPS.flatMap(step => {
        const person = personOf(step);
        return person === undefined ? [] : [[person, step.place] as const];
    }),
);

const SPOTS: ReadonlyMap<number, string> = new Map([
    [161, 'The neighbour’s boy'],
    [124, 'Behind what fell'],
    [44, 'The boys’ father'],
    [146, 'Behind the arcade'],
    [86, 'The mayor'],
    [147, 'The shack in the north'],
    [67, 'The officer in charge'],
    [334, 'The boss of the park'],
    [221, 'The untidy inventor'],
    [437, 'Behind the bars'],
    [376, 'The end of the hall'],
    [253, 'The owner upstairs'],
    [373, 'The band’s bus'],
    [484, 'The stranger'],
    [594, 'The boy with the key'],
    [609, 'The helper for gum'],
    [630, 'The shore of the lake'],
    [615, 'Inside the laboratory'],
    [623, 'The flying machine'],
    [582, 'The tents by the edge'],
    [457, 'The middle of the big tent'],
    [483, 'The desk'],
    [590, 'Near the end of the passage'],
    [739, 'Who knows the password'],
    [697, 'The master of the base'],
    [757, 'The road in the desert'],
    [831, 'One of the five'],
    [770, 'The miner'],
    [839, 'The owner upstairs'],
    [941, 'The far room'],
    [952, 'Outside the cafe'],
    [1406, 'The statue'],
    [829, 'The far end of the caves'],
    [951, 'The maid'],
    [874, 'The top of the tower'],
    [1069, 'The cakes by the sea'],
    [1089, 'Your master'],
    [1037, 'The man upstairs'],
    [1038, 'The old writing'],
    [908, 'The keeper'],
    [1107, 'The rabbits of stone'],
    [1065, 'The ship'],
    [1143, 'Before the Sphinx'],
    [1195, 'The great casket'],
    [1196, 'The top of the tower'],
    [1197, 'The submarine'],
    [1231, 'Where the dark begins'],
    [1229, 'Before the village'],
    [1252, 'The one who talks'],
    [672, 'The far end of the base'],
    [1258, 'The big stone'],
    [1358, 'The middle of the sea'],
    [728, 'The inventor from the snow'],
    [198, 'What fell on the hill'],
    [1270, 'The last machine'],
    [14, 'Your mother'],
]);
/** What the spot is called that somebody of a step stands at. */
export const spotOf = (person: number): string =>
    need(SPOTS.get(person), `no name for the spot of ${person}`);

/* where nothing of a step may be shown yet: the end of the last way is where they arrive, and what in; and another of
 * the village stands for the one who talks */
const SHOWN_AT: Readonly<Partial<Record<Step['id'], number>>> = {
    'step-past': 1310,
    'step-read': 1253,
};
/** Who or what stands in a step's picture; none for a Sanctuary, where there is only the ground. */
export const standsIn = (step: Step): number | undefined => SHOWN_AT[step.id] ?? personOf(step);

/** The picture of the spot a step is done at. */
export const pictureOf = ({ id }: Step): string => `at-${id}`;
