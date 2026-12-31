import { ITEM_NAMES } from './names.js';

/* The game's one list of things runs by kind: where each begins, and the little picture before the
 * names of a kind, by its number among the game's letters. */

const STARTS = [
    ['weapons', 'Weapons', 'Dirk'],
    ['shields', 'Shields', 'Buckler'],
    ['helmets', 'Helmets', 'Leather Hat'],
    ['armor', 'Armor', 'LeatherArmor'],
    ['tools', 'Tools', 'NoiseBlaster'],
    ['throws', 'Skeans', 'Fire Skean'],
    ['relics', 'Relics', 'Goggles'],
    ['items', 'Items', 'Rename Card'],
] as const;
export type KindId = (typeof STARTS)[number][0];

export interface Kind {
    readonly id: KindId;
    readonly title: string;
    /** the numbers of its things, one after the other */
    readonly things: readonly number[];
}

const FROM = STARTS.map(([, , name]) => ITEM_NAMES.indexOf(name));
export const KINDS: readonly Kind[] = STARTS.map(([id, title], i) => ({
    id,
    title,
    things: Array.from(
        { length: (FROM[i + 1] ?? ITEM_NAMES.length) - (FROM[i] ?? 0) },
        (_, n) => (FROM[i] ?? 0) + n,
    ),
}));

const SIGNS = [
    ['Dirk', 0xd8],
    ['MithrilBlade', 0xd9],
    ['Mithril Pike', 0xda],
    ['Imperial', 0xd8],
    ['Ashura', 0xdb],
    ['Heal Rod', 0xdc],
    ['Chocobo Brsh', 0xdd],
    ['Shuriken', 0xde],
    ['Flail', 0xdf],
    ['Cards', 0xe0],
    ['MetalKnuckle', 0xe1],
    ['Buckler', 0xe2],
    ['Leather Hat', 0xe3],
    ['LeatherArmor', 0xe4],
    ['NoiseBlaster', 0xe5],
    ['Fire Skean', 0xe6],
    ['Goggles', 0xe7],
    ['Rename Card', null],
] as const;
const SIGN_FROM = SIGNS.map(([name, sign]) => ({ from: ITEM_NAMES.indexOf(name), sign }));

export const ALL_SIGNS: readonly number[] = [
    ...new Set(SIGNS.flatMap(([, sign]) => (sign === null ? [] : [sign]))),
];
export const signPictureId = (sign: number): string => `sign-${sign.toString(16)}`;
/** The little picture of a thing's kind; the bag's ordinary things have none. */
export const signOf = (item: number): number | null =>
    SIGN_FROM.filter(({ from }) => from <= item).at(-1)?.sign ?? null;
