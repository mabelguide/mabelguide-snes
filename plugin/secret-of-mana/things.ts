import { WEAPONS } from './names.js';

/* What one carries, wears and strikes with, by the game's own numbers and in its own words. */

export const GOODS = [
    'Candy',
    'Chocolate',
    'Royal Jam',
    'Faerie Walnut',
    'Medical Herb',
    'Cup of Wishes',
    'Magic Rope',
    'Flammie Drum',
    'Moogle Belt',
    'Midge Mallet',
    'Barrel',
] as const;

interface Worn {
    readonly id: 'head' | 'body' | 'arms';
    readonly title: string;
    /** the number of its first piece: the others follow */
    readonly first: number;
    readonly names: readonly string[];
}

/** The three places a piece is worn. */
/* prettier-ignore */
export const WORN: readonly Worn[] = [
    {
        id: 'head',
        title: 'Head',
        first: 1,
        names: [
            'Bandanna', 'Hair Ribbon', 'Rabite Cap', 'Head Gear', 'Quill Cap', 'Steel Cap', 'Golden Tiara',
            'Raccoon Cap', 'Quilted Hood', 'Tiger Cap', 'Circlet', 'Ruby Armet', 'Unicorn Helm', 'Dragon Helm',
            'Duck Helm', 'Needle Helm', 'Cockatrice Cap', 'Amulet Helm', 'Griffin Helm', 'Faerie Crown',
        ],
    },
    {
        id: 'body',
        title: 'Body',
        first: 22,
        names: [
            'Overalls', 'Kung Fu Suit', 'Midge Robe', 'Chain Vest', 'Spiky Suit', 'Kung Fu Dress', 'Fancy Overalls',
            'Chest Guard', 'Golden Vest', 'Ruby Vest', 'Tiger Suit', 'Tiger Bikini', 'Magical Armor', 'Tortoise Mail',
            'Flower Suit', 'Battle Suit', 'Vestguard', 'Vampire Cape', 'Power Suit', 'Faerie Cloak',
        ],
    },
    {
        id: 'arms',
        title: 'Arms',
        first: 43,
        names: [
            'Faerie’s Ring', 'Elbow Pad', 'Power Wrist', 'Cobra Bracelet', 'Wolf’s Band', 'Silver Band', 'Golem Ring',
            'Frosty Ring', 'Ivy Amulet', 'Gold Bracelet', 'Shield Ring', 'Lazuri Ring', 'Guardian Ring', 'Gauntlet',
            'Ninja Gloves', 'Dragon Ring', 'Watcher Ring', 'Imp’s Ring', 'Amulet Ring', 'Wristband',
        ],
    },
];
export const ARMOR: ReadonlyMap<number, string> = new Map(
    WORN.flatMap(({ first, names }) => names.map((name, i) => [first + i, name] as const)),
);

/** Each kind's nine, in the order they are forged. */
/* prettier-ignore */
const FORMS: readonly (readonly string[])[] = [
    ['Spike Knuckle', 'Power Glove', 'Moogle Claws', 'Chakra Hand', 'Heavy Glove', 'Hyper-Fist', 'Griffin Claws', 'Dragon Claws', 'Aura Glove'],
    ['Rusty Sword', 'Broad Sword', 'Herald Sword', 'Claymore', 'Excalibur', 'Masamune', 'Gigas Sword', 'Dragon Buster', 'Mana Sword'],
    ['Watt’s Axe', 'Lode Axe', 'Stout Axe', 'Battle Axe', 'Golden Axe', 'Were-Buster', 'Great Axe', 'Gigas Axe', 'Doom Axe'],
    ['Spear', 'Heavy Spear', 'Sprite’s Spear', 'Partisan', 'Halberd', 'Oceanid Spear', 'Gigas Lance', 'Dragon Lance', 'Daedalus Lance'],
    ['Whip', 'Black Whip', 'Backhand Whip', 'Chain Whip', 'Flail of Hope', 'Morning Star', 'Hammer Flail', 'Nimbus Chain', 'Gigas Flail'],
    ['Chobin’s Bow', 'Short Bow', 'Long Bow', 'Great Bow', 'Bow of Hope', 'Elfin Bow', 'Wing Bow', 'Doom Bow', 'Garuda Buster'],
    ['Boomerang', 'Chakram', 'Lode Boomerang', 'Rising Sun', 'Red Cleaver', 'Cobra Shuttle', 'Frizbar', 'Shuriken', 'Ninja’s Trump'],
    ['Pole Dart', 'Javelin', 'Light Trident', 'Lode Javelin', 'Fork of Hope', 'Imp’s Fork', 'Elf’s Harpoon', 'Dragon Dart', 'Valkyrian'],
];
export const FORMS_A_KIND = 9;

export interface Weapon {
    readonly number: number;
    readonly kind: number;
    /** from one */
    readonly level: number;
    readonly name: string;
}
export const WEAPON_FORMS: readonly Weapon[] = WEAPONS.flatMap((_, kind) =>
    (FORMS[kind] ?? []).map((name, i) => ({
        number: kind * FORMS_A_KIND + i,
        kind,
        level: i + 1,
        name,
    })),
);

export const goodId = (good: number): string => `good-${good}`;
export const armorId = (armor: number): string => `armor-${armor}`;
export const weaponId = (weapon: number): string => `weapon-${weapon}`;
/** The item with the number the lists of shops, chests and enemies have for it, if it is one that is carried. */
const FIRST_GOOD = 0x40;
export function itemWith(number: number): string | undefined {
    const good = number - FIRST_GOOD;
    if (good >= 0 && good < GOODS.length) return goodId(good);
    return ARMOR.has(number) ? armorId(number) : undefined;
}
