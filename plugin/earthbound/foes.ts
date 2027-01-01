import { actorLabelToSlug, type Condition } from '@mabelguide/sdk';
import { FOE_NAMES } from './foe-names.js';

/*
 * Whom one can fight, by the game's own numbers. It has some of them twice, with the same strength
 * under two numbers: those are one enemy here, with one card.
 */

/** Touching it gives PP back, and no fight. */
export const BUTTERFLY = 225;
/* no enemies: those who fight beside him, and what clings to one of them in a fight */
const ON_HIS_SIDE: ReadonlySet<number> = new Set([160, 161, 162, 163, 164, 165, 166, 167, 168, 213, 215]);
/* doubles nobody in the world has, but for one that walks, and two that a fight turns into */
const UNUSED = { from: 169, to: 208 } as const;
const USED_ALL_THE_SAME: ReadonlySet<number> = new Set([169, 192, 195]);
/* one of two with a name and different strength: that of the snow is far weaker */
const NAMED_APART: ReadonlyMap<number, string> = new Map([
    [210, 'Struttin’ Evil Mushroom, a weaker kind'],
]);

export const isFoe = (number: number): boolean =>
    number > 0 &&
    number < FOE_NAMES.length &&
    number !== BUTTERFLY &&
    !ON_HIS_SIDE.has(number) &&
    (number < UNUSED.from || number > UNUSED.to || USED_ALL_THE_SAME.has(number));

export const foeName = (number: number): string =>
    NAMED_APART.get(number) ?? FOE_NAMES[number] ?? `Enemy ${number}`;

export interface Foe {
    readonly name: string;
    /** its card's own name in the notes file, which a mark of that label finds by itself */
    readonly key: string;
    /** every number the game has it under */
    readonly numbers: readonly number[];
}

const byName = new Map<string, number[]>();
for (const number of FOE_NAMES.keys()) {
    if (!isFoe(number)) continue;
    const numbers = byName.get(foeName(number)) ?? [];
    numbers.push(number);
    byName.set(foeName(number), numbers);
}
/* two names can differ in nothing but how loud they are: the later one's card has a number */
const keys = new Set<string>();
function keyOf(name: string): string {
    const slug = actorLabelToSlug(name);
    const key = keys.has(slug) ? `${slug}_2` : slug;
    keys.add(key);
    return key;
}
export const FOES: readonly Foe[] = [...byName].map(([name, numbers]) => ({
    name,
    key: keyOf(name),
    numbers,
}));

/** Whom he has had before him since Mabel last saw the title: the save keeps no word of it. */
export const MET_SET = 'met';
export const MET_BYTES = Math.ceil(FOE_NAMES.length / 8);
export const isMet = ({ numbers }: Pick<Foe, 'numbers'>): Condition => ({
    any: numbers.map(number => ({
        bit: { set: MET_SET, index: number >> 3, mask: 1 << (number & 7) },
    })),
});
