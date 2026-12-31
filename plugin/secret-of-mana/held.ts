import type { Catalogue, CatalogueLayout, Condition } from '@mabelguide/sdk';
import { GIRL, HEROES, SPELLS, SPRITE, WEAPONS, type Spell } from './names.js';
import { heroCounter, orbCounter, spellSet, weaponCounter } from './source.js';

/* What each of the three has: level, HP, MP, the weapon in hand and the spells, and how far each kind
 * of weapon is forged. A weapon or a spell is named once it is there. */

const NAMES_ACROSS = 3;

const known = ({ who, index, mask }: Spell): Condition => ({
    bit: { set: spellSet(who), index, mask },
});

export const ITEMS: Catalogue['items'] = SPELLS.map(spell => ({
    id: spell.id,
    label: spell.label,
    category: spell.spirit,
    revealWhen: known(spell),
}));

const WEAPON_NAMES = Object.fromEntries(WEAPONS.map((name, i) => [String(i), name]));

export const COUNTERS: Catalogue['counters'] = [
    { id: 'money', label: 'GP', amount: true },
    ...HEROES.flatMap((name, i): Catalogue['counters'] => {
        const id = (key: Parameters<typeof heroCounter>[1]): string => heroCounter(i + 1, key);
        return [
            { id: id('level'), label: 'Level', amount: true },
            { id: id('hp'), label: 'HP', max: id('maxHp'), amount: true },
            { id: id('mp'), label: 'MP', max: id('maxMp'), amount: true },
            { id: id('maxHp'), label: `${name} Max HP`, amount: true },
            { id: id('maxMp'), label: `${name} Max MP`, amount: true },
            { id: id('weapon'), label: 'In hand', display: WEAPON_NAMES, amount: true },
        ];
    }),
    ...WEAPONS.map((label, kind) => ({ id: weaponCounter(kind), label, amount: true as const })),
    ...WEAPONS.map((label, kind) => ({
        id: orbCounter(kind),
        label: `${label} orbs`,
        amount: true as const,
    })),
];

const spellList = (who: Spell['who']): CatalogueLayout => {
    const spells = SPELLS.filter(spell => spell.who === who);
    return {
        kind: 'slotGrid',
        id: `spells-${who}`,
        title: `${HEROES[who - 1] ?? ''}’s Magic`,
        columns: NAMES_ACROSS,
        count: false,
        revealWhen: { any: spells.map(known) },
        slots: spells.map(spell => ({ id: spell.id, when: known(spell) })),
    };
};

export const LAYOUTS: Catalogue['inventoryLayouts'] = [
    ...HEROES.map((title, i): CatalogueLayout => ({
        kind: 'counters',
        id: `hero-${i + 1}`,
        title,
        hideMissing: true,
        counters: (['level', 'hp', 'mp', 'weapon'] as const).map(key => heroCounter(i + 1, key)),
    })),
    {
        kind: 'counters',
        id: 'weapons',
        title: 'Weapon Levels',
        hideMissing: true,
        counters: WEAPONS.map((_, kind) => weaponCounter(kind)),
    },
    {
        kind: 'counters',
        id: 'orbs',
        title: 'Weapon Orbs Found',
        hideMissing: true,
        counters: WEAPONS.map((_, kind) => orbCounter(kind)),
    },
    spellList(GIRL),
    spellList(SPRITE),
];
