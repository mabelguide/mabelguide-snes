/* The game's own names, in its own order. The three heroes have none but what the player gives them. */

export const HEROES = ['Hero', 'Girl', 'Sprite'] as const;

export const WEAPONS = [
    'Glove',
    'Sword',
    'Axe',
    'Spear',
    'Whip',
    'Bow',
    'Boomerang',
    'Javelin',
] as const;

type Three = readonly [string, string, string];
interface Spirit {
    readonly name: string;
    readonly girl?: Three;
    readonly sprite?: Three;
}

/** Each spirit, with the spells it has for the girl and for the sprite. */
export const SPIRITS: readonly Spirit[] = [
    {
        name: 'Gnome',
        girl: ['Stone Saber', 'Speed Up', 'Defender'],
        sprite: ['Earth Slide', 'Gem Missile', 'Speed Down'],
    },
    {
        name: 'Undine',
        girl: ['Ice Saber', 'Remedy', 'Cure Water'],
        sprite: ['Freeze', 'Acid Storm', 'Energy Absorb'],
    },
    {
        name: 'Salamando',
        girl: ['Flame Saber', 'Fire Bouquet', 'Blaze Wall'],
        sprite: ['Fireball', 'Exploder', 'Lava Wave'],
    },
    {
        name: 'Sylphid',
        girl: ['Thunder Saber', 'Balloon', 'Analyzer'],
        sprite: ['Air Blast', 'Thunderbolt', 'Silence'],
    },
    {
        name: 'Luna',
        girl: ['Moon Saber', 'Lunar Boost', 'Moon Energy'],
        sprite: ['Change Form', 'Magic Absorb', 'Lunar Magic'],
    },
    {
        name: 'Dryad',
        girl: ['Revivifier', 'Wall', 'Mana Magic'],
        sprite: ['Sleep Flower', 'Burst', 'Mana Magic'],
    },
    { name: 'Shade', sprite: ['Evil Gate', 'Dark Force', 'Dispel Magic'] },
    { name: 'Lumina', girl: ['Light Saber', 'Lucent Beam', 'Lucid Barrier'] },
];

export const GIRL = 2;
export const SPRITE = 3;
/* where in a spirit's byte the three spells of each begin */
const FIRST_BIT = { [GIRL]: 3, [SPRITE]: 0 } as const;

export interface Spell {
    readonly id: string;
    readonly label: string;
    readonly spirit: string;
    /** whose it is, and the byte and the bit it is kept in */
    readonly who: typeof GIRL | typeof SPRITE;
    readonly index: number;
    readonly mask: number;
}

export const SPELLS: readonly Spell[] = ([GIRL, SPRITE] as const).flatMap(who =>
    SPIRITS.flatMap(({ name, girl, sprite }, index) =>
        ((who === GIRL ? girl : sprite) ?? []).map((label, i) => ({
            id: `spell-${who}-${index}-${i}`,
            label,
            spirit: name,
            who,
            index,
            mask: 1 << (FIRST_BIT[who] + i),
        })),
    ),
);
