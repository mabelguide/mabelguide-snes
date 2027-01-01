import type { GameState } from '@mabelguide/sdk';
import { EVERYBODY, ITEM_NAMES } from './names.js';
import { CHAPTERS, STEPS, type Step } from './steps.js';

/* A state with only the story's marks in it, and whoever is led. */

export interface Told {
    /** marks of the story that are set, by their numbers */
    readonly marks?: readonly number[];
    readonly met?: readonly number[];
    readonly opened?: readonly number[];
    readonly inventory?: readonly string[];
    /** things somebody has on, by their numbers */
    readonly worn?: readonly number[];
}

const setOf = (bits: readonly number[], length: number): number[] => {
    const bytes = new Array<number>(length).fill(0);
    for (const bit of bits) bytes[bit >> 3] = (bytes[bit >> 3] ?? 0) | (1 << (bit & 7));
    return bytes;
};

export const stateWith = ({
    marks = [],
    met = [],
    opened = [],
    inventory = [],
    worn = [],
}: Told = {}): GameState => ({
    phase: 'in_stage',
    locationId: 'world-1',
    position: null,
    objectives: {},
    inventory: [...inventory],
    counters: {},
    flags: { bagRead: true },
    flagSets: {
        chests: setOf(opened, 64),
        events: setOf(marks, 0xe0),
        met: setOf(met, 0x40),
        spells: setOf([], 7),
        worn: setOf(worn, 32),
    },
    provenance: { source: 'ram', asOf: 0 },
});

/** Names a page may say though the pack keeps a thing of that name back: a thing's name tells
 * nothing, and a step and its fight share a title. That no page names who can join is a test of its own. */
export const TOLD_NAMES: readonly string[] = [
    /* the story so far names these two: only once he has met them, by manual.test.ts */
    'Kefka',
    'General Leo',
    ...[...EVERYBODY.values()].map(({ name }) => name),
    ...ITEM_NAMES,
    ...STEPS.filter(s => s.fights).map(s => s.title),
];

export interface Moment {
    readonly step: Step;
    /** every mark the steps before it left */
    readonly marks: readonly number[];
    readonly inventory: readonly string[];
}

/* the castle's first place, which the cartridge's own new game sets */
const FROM_THE_START = 0x10b;
/* set at the gate itself, before the flight back that ends its step */
const ON_THE_WAY = new Map([['step-gate', 0x079]]);
/* and whoever stands somewhere until he is beaten */
const standing = (step: Step): number[] => [
    ...(step.stillThere === undefined ? [] : [step.stillThere]),
    ...(step.fights ?? []).flatMap(({ gone }) => gone ?? []),
];

/** Each step as he comes to it, with the one before it just done. */
export function moments(): Moment[] {
    let marks: number[] = [FROM_THE_START, ...STEPS.flatMap(standing)];
    return CHAPTERS.flatMap(({ steps, road }) =>
        steps.map(step => {
            /* while they are apart it is the party that says which road he is on */
            const inventory = (road?.people ?? []).map(person => `person_${person}`);
            const moment: Moment = { step, marks: [...marks], inventory };
            /* one is enough: another can be a later step’s too */
            for (const mark of step.takesAll ? step.over : step.over.slice(0, 1)) marks.push(mark);
            marks = marks.filter(mark => !standing(step).includes(mark));
            marks.push(...[ON_THE_WAY.get(step.id) ?? []].flat());
            return moment;
        }),
    );
}
