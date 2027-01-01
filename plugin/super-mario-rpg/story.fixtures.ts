import type { GameState } from '@mabelguide/sdk';
import { placeOf, type Mark } from './marks.js';
import { MEMBERS } from './members.js';
import { PLACES } from './places.js';
import { STEPS, type Step } from './steps.js';
import { THING_NAMES } from './things.js';

/* A state with only the story's marks in it. */

/** Names a page may say though they are the pack's own things: that no page names a member or an
 * enemy too soon is a test of its own. */
export const TOLD_NAMES: readonly string[] = [...MEMBERS, ...THING_NAMES.values()];

const STORY_BYTES = 0x60;
export const storyOf = (marks: readonly Mark[]): number[] => {
    const bytes = new Array<number>(STORY_BYTES).fill(0);
    for (const mark of marks) {
        const { index, mask } = placeOf(mark);
        bytes[index] = (bytes[index] ?? 0) | mask;
    }
    return bytes;
};

export const stateWith = (marks: readonly Mark[] = []): GameState => ({
    phase: 'in_stage',
    locationId: 'elsewhere',
    position: null,
    objectives: {},
    inventory: [],
    counters: { member0_with: 1, against: 0 },
    flags: { fighting: false },
    flagSets: { story: storyOf(marks) },
    provenance: { source: 'ram', asOf: 0 },
});

export interface Moment {
    readonly step: Step;
    /** one mark of each step before it */
    readonly marks: readonly Mark[];
}

/** Each step as he comes to it, with the one before it just done. */
export function moments(): Moment[] {
    const marks: Mark[] = [];
    return STEPS.map(step => {
        const moment = { step, marks: [...marks] };
        marks.push(...step.over.slice(0, 1));
        return moment;
    });
}

/** Whom or what he meets, and the first step that may say so, the one after he does: none for the
 * story's own secrets. Held against the steps and side quests, and against every mark that moves. */
export const MAY_SAY: ReadonlyArray<readonly [RegExp, may: Step['id'] | null]> = [
    [/\bMallow\b/, 'step-thief'],
    [/\bCroco\b/, 'step-siege'],
    [/\bMack\b|\bBelome\b|\bBowyer\b|\bPunchinello\b/, 'step-cart'],
    [/\bGeno\b/, 'step-mines'],
    [/\bToadstool\b/, 'step-hill'],
    [/\bBowser\b/, 'step-tower'],
    [/\bBooster\b(?! (?:Pass|Tower|Hill))/, 'step-tower'],
    [/\bYaridovich\b/, 'step-shed'],
    [/\bNimbus Land\b/, 'step-statue-maker'],
    [/\bprince\b|\bValentina\b|\bDodo\b|\bAxem/i, null],
    [/\bfactory\b/i, 'step-clerk'],
    [/\bSmithy\b|\bExor\b|\bCulex\b|\bJinx\b/, null],
];

/** The places with a block to save at; `cartridge.test.ts` holds it to the cartridge. */
export const SAVE_PLACES: readonly string[] = [
    'marios-pad',
    'mushroom-kingdom',
    'bandits-way',
    'kero-sewers',
    'midas-river',
    'tadpole-pond',
    'rose-town',
    'forest-maze',
    'yoster-isle',
    'moleville',
    'moleville-mines',
    'booster-tower',
    'marrymore',
    'seaside-town',
    'sea',
    'sunken-ship',
    'lands-end',
    'bean-valley',
    'nimbus-land',
    'nimbus-castle',
    'barrel-volcano',
    'bowsers-keep-inside',
    'weapon-world',
    'factory',
];

/** Each sentence that says to save where there is no block: in the place it names, or else in `here`. */
export function savesWhereNone(text: string, here: string): string[] {
    return text.split(/(?<=[.!?])\s+/).filter(sentence => {
        if (!/\bsave\b/i.test(sentence)) return false;
        const named = PLACES.filter(({ name }) => sentence.includes(name)).map(({ id }) => id);
        return !(named.length > 0 ? named : [here]).every(id => SAVE_PLACES.includes(id));
    });
}
