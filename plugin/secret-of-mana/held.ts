import type { Catalogue, CatalogueLayout, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { GIRL, HEROES, SPELLS, SPIRITS, SPRITE, WEAPONS, type Spell } from './names.js';
import { namedAtShop } from './keepers.js';
import { LIST_COUNTERS } from './lists.js';
import { atLeast, ORB_MARKS } from './marks.js';
import {
    goodCounter,
    FORGE_FIRST,
    heroCounter,
    LED,
    magicCounter,
    orbCounter,
    skillCounter,
    spellSet,
} from './source.js';
import {
    ARMOR,
    armorId,
    goodId,
    GOODS,
    weaponId,
    WEAPON_FORMS,
    WORN,
    type Weapon,
} from './things.js';

/* What each of the three has: level, HP, MP, the weapon in hand, what they wear and the spells; and what they
 * carry between them. A thing is drawn once it is there. */

const NAMES_ACROSS = 3;

const known = ({ who, index, mask }: Spell): Condition => ({
    bit: { set: spellSet(who), index, mask },
});

/* always true: a thing comes and goes, and a row of none isn't drawn at all */
const HAS_PLAYED: Condition = { counter: 'money', gte: 0 };
const SAFE_TO_NAME: Condition = { any: [HAS_PLAYED, { not: HAS_PLAYED }] };

const held = (
    id: string,
    label: string,
    category: string,
    named?: Condition,
): Catalogue['items'][number] => ({
    id,
    label,
    icon: id,
    category,
    ...(named ? { revealWhen: named } : {}),
});
/* he wears them as the game begins, and a better pair on sale has their name in its own */
const FIRST_SUIT = 'Overalls';
const goodNamed = (good: number): { revealWhen?: Condition } => {
    const atShop = namedAtShop({ good });
    return atShop ? { revealWhen: { any: [{ has: goodId(good) }, atShop] } } : {};
};
const pieceNamed = (label: string, armor: number): Condition | undefined =>
    label === FIRST_SUIT ? SAFE_TO_NAME : namedAtShop({ armor });

const anyForm = (kind: number, least = 1): Condition[] =>
    WEAPON_FORMS.filter(form => form.kind === kind && form.level >= least).map(({ number }) => ({
        has: weaponId(number),
    }));
/** They have a weapon of this kind, however far it is forged. */
export const kindHeld = (kind: number): Condition => ({ any: anyForm(kind) });
/* an orb is counted by the name of its kind, which is the plain name of one form of four of them */
export const kindKnown = (kind: number): Condition => ({
    any: [...anyForm(kind), atLeast(need(ORB_MARKS[kind], `no kind ${kind}`), 1)],
});
/* forging one leaves the forms before it behind, which they have seen all the same */
const formNamed = ({ kind, level, name }: Weapon): Condition =>
    name === WEAPONS[kind] ? kindKnown(kind) : { any: anyForm(kind, level) };

export const ITEMS: Catalogue['items'] = [
    ...SPELLS.map(spell => ({
        id: spell.id,
        label: spell.label,
        icon: spell.id,
        category: spell.spirit,
        revealWhen: known(spell),
    })),
    ...GOODS.map((label, good) => ({
        ...held(goodId(good), label, 'Things'),
        ...goodNamed(good),
        count: goodCounter(good),
    })),
    ...WEAPON_FORMS.map(form =>
        held(weaponId(form.number), form.name, WEAPONS[form.kind] ?? '', formNamed(form)),
    ),
    ...WORN.flatMap(({ title, first, names }) =>
        names.map((label, i) =>
            held(armorId(first + i), label, title, pieceNamed(label, first + i)),
        ),
    ),
];

/** What each of them can get better at: a weapon once they have one of its kind, a spirit's magic once they have some. */
const LEARNED = HEROES.map((_, i): Catalogue['counters'] => {
    const who = i + 1;
    return [
        ...WEAPONS.map((label, kind) => ({
            id: skillCounter(who, kind),
            label,
            amount: true as const,
            revealWhen: kindKnown(kind),
        })),
        ...SPIRITS.flatMap(({ name }, spirit) => {
            const spells = SPELLS.filter(spell => spell.who === who && spell.index === spirit);
            return spells.length === 0
                ? []
                : [
                      {
                          id: magicCounter(who, spirit),
                          label: `${name}’s magic`,
                          amount: true as const,
                          revealWhen: { any: spells.map(known) },
                      },
                  ];
        }),
    ];
});

/** At this many points the program gives the next level with a weapon. */
const SKILL_POINTS = 99;
const WEAPON_NAMES = Object.fromEntries(WEAPON_FORMS.map(w => [String(w.number), w.name]));
const ARMOR_NAMES = Object.fromEntries([...ARMOR].map(([piece, name]) => [String(piece), name]));

export const LEVEL_PROGRESS: Catalogue['levelProgress'] = { toNext: LED.toNext, level: LED.level };

export const COUNTERS: Catalogue['counters'] = [
    { id: 'money', label: 'GP', amount: true },
    { id: LED.level, label: 'Level of the one you lead', amount: true },
    { id: LED.toNext, label: 'Experience to the next level', amount: true },
    ...HEROES.flatMap((name, i): Catalogue['counters'] => {
        const id = (key: Parameters<typeof heroCounter>[1]): string => heroCounter(i + 1, key);
        return [
            { id: id('level'), label: 'Level', amount: true },
            { id: id('hp'), label: 'HP', max: id('maxHp'), amount: true },
            { id: id('mp'), label: 'MP', max: id('maxMp'), amount: true },
            { id: id('maxHp'), label: `${name} Max HP`, amount: true },
            { id: id('maxMp'), label: `${name} Max MP`, amount: true },
            { id: id('toNext'), label: 'To next level', amount: true },
            { id: id('weapon'), label: 'In hand', display: WEAPON_NAMES, amount: true },
            {
                id: id('skillPoints'),
                label: 'Skill to next level',
                max: SKILL_POINTS,
                display: { [FORGE_FIRST]: 'Forge it first' },
                amount: true,
            },
            ...WORN.map(({ id: key, title }) => ({
                id: id(key),
                label: title,
                display: ARMOR_NAMES,
                amount: true as const,
            })),
        ];
    }),
    ...GOODS.map((label, good) => ({
        id: goodCounter(good),
        label,
        amount: true as const,
        ...goodNamed(good),
    })),
    ...WEAPONS.map((label, kind) => ({
        id: orbCounter(kind),
        label: `${label} orbs`,
        amount: true as const,
        revealWhen: kindKnown(kind),
    })),
    ...LEARNED.flat(),
    ...LIST_COUNTERS,
];

/** A row of whatever of these is held. */
const bagOf = (id: string, title: string, items: readonly string[]): CatalogueLayout => ({
    kind: 'slotGrid',
    id,
    title,
    columns: NAMES_ACROSS,
    count: false,
    revealWhen: SAFE_TO_NAME,
    slots: items.map(item => ({ id: item, when: { has: item } })),
});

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

const HERO_ROW = [
    'level',
    'toNext',
    'hp',
    'mp',
    'weapon',
    'skillPoints',
    'head',
    'body',
    'arms',
] as const;

export const LAYOUTS: Catalogue['inventoryLayouts'] = [
    ...HEROES.map((title, i): CatalogueLayout => ({
        kind: 'counters',
        id: `hero-${i + 1}`,
        title,
        hideMissing: true,
        counters: HERO_ROW.map(key => heroCounter(i + 1, key)),
    })),
    bagOf(
        'goods',
        'Things',
        GOODS.map((_, good) => goodId(good)),
    ),
    bagOf(
        'weapons',
        'Weapons',
        WEAPON_FORMS.map(({ number }) => weaponId(number)),
    ),
    bagOf('armor', 'Armor', [...ARMOR.keys()].map(armorId)),
    {
        kind: 'counters',
        id: 'orbs',
        title: 'Weapon Orbs Found',
        hideMissing: true,
        counters: WEAPONS.map((_, kind) => orbCounter(kind)),
    },
    spellList(GIRL),
    spellList(SPRITE),
    ...LEARNED.map((counters, i): CatalogueLayout => ({
        kind: 'counters',
        id: `skill-${i + 1}`,
        title: `${HEROES[i] ?? ''}’s Skill`,
        hideMissing: true,
        counters: counters.map(({ id }) => id),
    })),
    {
        kind: 'counters',
        id: 'lists',
        title: 'Seeds and Chests',
        hideMissing: true,
        counters: LIST_COUNTERS.map(({ id }) => id),
    },
];
