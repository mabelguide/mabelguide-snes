import type { Catalogue } from '@mabelguide/sdk';

/* What she can carry: the bit the game keeps each by, and the order its items are placed in. */

interface Gear {
    readonly id: string;
    readonly label: string;
    readonly bit: number;
}

export const SUITS: readonly Gear[] = [
    { id: 'varia_suit', label: 'Varia Suit', bit: 0x0001 },
    { id: 'gravity_suit', label: 'Gravity Suit', bit: 0x0020 },
];
export const ABILITIES: readonly Gear[] = [
    { id: 'morph_ball', label: 'Morph Ball', bit: 0x0004 },
    { id: 'bombs', label: 'Bombs', bit: 0x1000 },
    { id: 'spring_ball', label: 'Spring Ball', bit: 0x0002 },
    { id: 'screw_attack', label: 'Screw Attack', bit: 0x0008 },
    { id: 'hi_jump_boots', label: 'Hi-Jump Boots', bit: 0x0100 },
    { id: 'space_jump', label: 'Space Jump', bit: 0x0200 },
    { id: 'speed_booster', label: 'Speed Booster', bit: 0x2000 },
    { id: 'grappling_beam', label: 'Grappling Beam', bit: 0x4000 },
    { id: 'x_ray_scope', label: 'X-Ray Scope', bit: 0x8000 },
];
export const BEAMS: readonly Gear[] = [
    { id: 'charge_beam', label: 'Charge Beam', bit: 0x1000 },
    { id: 'ice_beam', label: 'Ice Beam', bit: 0x0002 },
    { id: 'wave_beam', label: 'Wave Beam', bit: 0x0001 },
    { id: 'spazer', label: 'Spazer', bit: 0x0004 },
    { id: 'plasma_beam', label: 'Plasma Beam', bit: 0x0008 },
];

const heldOf = (list: readonly Gear[], bits: number): string[] =>
    list.filter(({ bit }) => (bits & bit) !== 0).map(({ id }) => id);

/** What she has found, worn or not. */
export const readGear = (items: number, beams: number): string[] => [
    ...heldOf([...SUITS, ...ABILITIES], items),
    ...heldOf(BEAMS, beams),
];

/** What each of the 21 kinds of item in the ground is, in the order of the game's own ids. */
export const IN_THE_GROUND: readonly string[] = [
    'Energy Tank',
    'Missiles',
    'Super Missiles',
    'Power Bombs',
    'Bombs',
    'Charge Beam',
    'Ice Beam',
    'Hi-Jump Boots',
    'Speed Booster',
    'Wave Beam',
    'Spazer',
    'Spring Ball',
    'Varia Suit',
    'Gravity Suit',
    'X-Ray Scope',
    'Plasma Beam',
    'Grappling Beam',
    'Space Jump',
    'Screw Attack',
    'Morph Ball',
    'Reserve Tank',
];
/** The picture of each: named as the thing itself is, or as what there are many of. */
export const PICTURE_IDS: ReadonlyMap<string, string> = new Map([
    ...[...SUITS, ...ABILITIES, ...BEAMS].map(({ id, label }) => [label, id] as const),
    ['Energy Tank', 'energy_tank'],
    ['Reserve Tank', 'reserve_tank'],
    ['Missiles', 'missile'],
    ['Super Missiles', 'super_missile'],
    ['Power Bombs', 'power_bomb'],
]);
const KINDS_OF_AMMO = 3;
/** What there are many of: tanks of energy (the first and the last), and more to shoot. */
export const isTank = (kind: number): boolean => kind === 0 || kind === IN_THE_GROUND.length - 1;
export const isAmmo = (kind: number): boolean => kind >= 1 && kind <= KINDS_OF_AMMO;

const GROUPS = [
    ['suits', 'Suits', SUITS],
    ['abilities', 'Abilities', ABILITIES],
    ['beams', 'Beams', BEAMS],
] as const;

export const ITEMS: Catalogue['items'] = [...SUITS, ...ABILITIES, ...BEAMS].map(
    ({ id, label }) => ({ id, label, icon: id }),
);

export const ITEM_LAYOUTS: Catalogue['inventoryLayouts'] = GROUPS.map(([id, title, list]) => ({
    kind: 'slotGrid',
    id,
    title,
    columns: 4,
    /* what she hasn't found isn't there, nor counted as missing */
    count: false,
    slots: list.map(({ id: item }) => ({ id: item, when: { has: item } })),
    revealWhen: { any: list.map(gear => ({ has: gear.id })) },
}));
