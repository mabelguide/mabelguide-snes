import { actorLabelToSlug, type Condition } from '@mabelguide/sdk';
import { FOE_NAMES } from './foe-names.js';

/*
 * Whom one can fight, by the game's own numbers. It has some of them twice, with the same strength
 * under two numbers: those are one enemy here, with one card. Who knows more than four tricks has the
 * rest under a second number, and goes over to that and back in the midst of a fight.
 */

/** Touching it gives PP back, and no fight. */
export const BUTTERFLY = 225;
/* no enemies: those who fight beside him, and what clings to one of them in a fight */
const ON_HIS_SIDE: ReadonlySet<number> = new Set([160, 161, 162, 163, 164, 165, 166, 167, 168, 213, 215]);
/* doubles that are in no fight, called into none, and that nobody turns into */
export const UNUSED: ReadonlySet<number> = new Set([170, 183, 189, 193, 196, 198, 207]);
/* one of two with a name and different strength: that of the snow is far weaker */
const NAMED_APART: ReadonlyMap<number, string> = new Map([
    [210, 'Struttin’ Evil Mushroom, a weaker kind'],
]);

export const isFoe = (number: number): boolean =>
    number > 0 &&
    number < FOE_NAMES.length &&
    number !== BUTTERFLY &&
    !ON_HIS_SIDE.has(number) &&
    !UNUSED.has(number);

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

const GROUPS: ReadonlyMap<number, readonly number[]> = new Map(
    FOES.flatMap(({ numbers }) => numbers.map(number => [number, numbers] as const)),
);
/** These and every other number the same enemies have. */
export const withDoubles = (numbers: readonly number[]): number[] => [
    ...new Set(numbers.flatMap(number => [number, ...(GROUPS.get(number) ?? [])])),
];

/** Whom he has had before him since Mabel last saw the title: the save keeps no word of it. */
export const MET_SET = 'met';
export const MET_BYTES = Math.ceil(FOE_NAMES.length / 8);
export const isMet = ({ numbers }: Pick<Foe, 'numbers'>): Condition => ({
    any: numbers.map(number => ({
        bit: { set: MET_SET, index: number >> 3, mask: 1 << (number & 7) },
    })),
});
