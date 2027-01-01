import type { Stretch } from './marks.js';
import type { Step } from './steps.js';

/*
 * Who is met where, by the numbers the cartridge has for them, from what stands on each map.
 * `cartridge.test.ts` goes through every map for it, and back from here to the maps.
 */

/** From this kind to the last one before the heroes they are bosses, and what belongs to one. */
export const FIRST_BOSS = 87;
export const FIRST_HERO = 128;
/** The three, and as a scene has one of them stand about. */
export const HERO_KINDS: readonly number[] = [128, 129, 130, 138, 139, 140];
/** The heroes' doubles, who wait in their room: fought once, and named no sooner than a boss. */
export const DOUBLES: readonly number[] = [32, 46, 63];
/** They come into a boss's fight and are none themselves. */
export const HELPERS: readonly number[] = [103, 108, 126];
/** They stand about with the enemies and are none: a crystal orb, a chest, and one without a name. */
export const NO_FOES: readonly number[] = [84, 85, 86];

interface Home {
    readonly place: string;
    readonly foes: readonly number[];
}

/** In the order of the story. */
export const HOMES: readonly Home[] = [
    { place: 'below-the-falls', foes: [0] },
    { place: 'potos-field', foes: [0, 2, 4, 6] },
    { place: 'pandora-field', foes: [0, 1, 2, 4] },
    { place: 'gaias-navel', foes: [1, 2, 4, 6, 8, 10] },
    { place: 'dwarf-village', foes: [0] },
    { place: 'haunted-forest', foes: [1, 2, 3, 7, 10, 31] },
    { place: 'witchs-castle', foes: [2, 3, 7, 10, 13, 31] },
    { place: 'underground-cave', foes: [5] },
    { place: 'underground-palace', foes: [8, 10, 11, 25] },
    { place: 'pandora-ruins', foes: [18, 25, 33, 34] },
    { place: 'water-palace', foes: [5, 12] },
    { place: 'moogle-village', foes: [22] },
    { place: 'upper-land', foes: [12, 16, 20, 21, 24] },
    { place: 'matango', foes: [12, 16, 24] },
    { place: 'matango-cave', foes: [12, 19, 21, 22, 24] },
    { place: 'desert', foes: [22, 23, 36, 37, 50] },
    { place: 'frosty-forest', foes: [22, 27, 29, 52] },
    { place: 'ice-castle', foes: [9, 29, 35, 51, 52, 56] },
    { place: 'fire-palace', foes: [15, 28, 36, 37, 39, 50] },
    { place: 'sewers', foes: [5, 37, 44, 56] },
    { place: 'northtown-ruins', foes: [8, 9, 15, 26, 28, 29, 30, 34, 35, 39, 51, 54, 55, 56] },
    { place: 'empire-castle', foes: [35, 38, 62, 72] },
    { place: 'mountain-road', foes: [40, 41, 43] },
    { place: 'dark-palace', foes: [38, 55, 58, 72, 78] },
    { place: 'gold-tower', foes: [26, 38, 53, 72] },
    { place: 'sea-of-stars', foes: [28] },
    { place: 'moon-palace', foes: [57] },
    { place: 'tasnica', foes: [77] },
    { place: 'sages-cave', foes: [32, 46, 57, 63, 66, 79] },
    { place: 'tree-palace', foes: [57, 67, 70, 74, 76, 81] },
    { place: 'lost-continent', foes: [44, 47, 49, 54, 57, 58, 64, 65, 69, 71, 77, 78, 79] },
    { place: 'pure-land', foes: [17, 42, 48, 59, 60, 64] },
    {
        place: 'mana-fortress',
        foes: [47, 49, 57, 61, 62, 65, 67, 68, 69, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83],
    },
];

const only = (mark: number, least: number, most: number): Stretch => ({ mark, least, most });

interface OnlyDuring {
    readonly place: string;
    readonly foes: readonly number[];
    /** the values of a mark between which they stand there */
    readonly during: Stretch;
    /** the step that can't be over without having met them */
    readonly past: Step['id'];
    /** nobody is told of before that step is over, not even there: the story springs them on you */
    readonly isSprung?: boolean;
}

/** Who isn't in a place from the first time one comes there, but only once the story is so far. */
export const ONLY_DURING: readonly OnlyDuring[] = [
    { place: 'potos-field', foes: [6], during: only(0x0a, 1, 1), past: 'step-palace' },
    { place: 'dwarf-village', foes: [0], during: only(0x15, 1, 1), past: 'step-show' },
    { place: 'water-palace', foes: [5, 12], during: only(0x50, 1, 3), past: 'step-return' },
    {
        place: 'empire-castle',
        foes: [35, 38, 62, 72],
        during: only(0x34, 4, 14),
        past: 'step-throne',
    },
    {
        place: 'tasnica',
        foes: [77],
        during: only(0x3c, 3, 3),
        past: 'step-tasnica',
        isSprung: true,
    },
    { place: 'lost-continent', foes: [44], during: only(0x02, 2, 2), past: 'step-clouds' },
];

/** Two who stand on no map: another enemy calls the one, or turns into the other. */
export const COMES_BY: readonly { readonly foe: number; readonly by: number }[] = [
    { foe: 14, by: 11 },
    { foe: 45, by: 79 },
];

/** A step that can't be over without having been there, for the places that no early step is set in. */
export const BEEN_THERE_BY: Readonly<Record<string, Step['id']>> = {
    'potos-field': 'step-palace',
    'pandora-field': 'step-navel',
    'sea-of-stars': 'step-moon',
    'frosty-forest': 'step-ice',
    sewers: 'step-southtown',
    'mountain-road': 'step-dark',
};

/** Every enemy that is told of, with the places it is met in, the first one first. */
export const TOLD_FOES: ReadonlyMap<number, readonly string[]> = (() => {
    const told = new Map<number, string[]>();
    for (const { place, foes } of HOMES)
        for (const foe of foes) {
            const by = COMES_BY.filter(one => one.by === foe).map(one => one.foe);
            for (const one of [foe, ...by]) told.set(one, [...(told.get(one) ?? []), place]);
        }
    return told;
})();
