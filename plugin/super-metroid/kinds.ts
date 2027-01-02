import type { CatalogueCounter, CollectibleSet } from '@mabelguide/sdk';

/*
 * What there are many of in the ground: five kinds, each a list of its own on Items. The bits are
 * the game's own number of each item; the cartridge test holds them to what lies there.
 */

export const LISTS_ASSET = 'lists';
export const LISTS_FILE = `notes/${LISTS_ASSET}.json`;

export interface Kind {
    readonly id: string;
    /** the count of them the state gives, once there is one */
    readonly counter: string;
    readonly title: string;
    /** as the Map names it */
    readonly label: string;
    /** one of them, in a question. Not the pins' own label: Chat would then ask of each kind by its
     * list's long title, and leave no room for the questions of `chips.ts` */
    readonly noun: string;
    readonly icon: string;
    readonly bits: readonly number[];
}

const ENERGY_TANKS: Kind = {
    id: 'energy-tanks',
    counter: 'energyTanksFound',
    title: 'Energy Tanks',
    label: 'Energy Tank',
    noun: 'energy tank',
    icon: 'energy_tank',
    bits: [
        5, 8, 29, 30, 33, 35, 43, 52, 56, 78, 80, 132, 138, 152,
    ],
};
const RESERVE_TANKS: Kind = {
    id: 'reserve-tanks',
    counter: 'reserveTanksFound',
    title: 'Reserve Tanks',
    label: 'Reserve Tank',
    noun: 'reserve tank',
    icon: 'reserve_tank',
    bits: [
        17, 61, 129, 145,
    ],
};
const MISSILE_PACKS: Kind = {
    id: 'missile-packs',
    counter: 'missilesFound',
    title: 'Missiles',
    label: 'Missiles',
    noun: 'missile pack',
    icon: 'missile',
    bits: [
        1, 2, 3, 4, 6, 9, 10, 12, 15, 18, 19, 21, 22, 25, 28, 34, 36, 37, 41, 44, 49, 51, 54,
        55, 58, 59, 62, 63, 64, 65, 67, 70, 73, 74, 77, 128, 130, 131, 136, 139, 141, 142, 144,
        146, 148, 151,
    ],
};
const SUPER_MISSILE_PACKS: Kind = {
    id: 'super-missile-packs',
    counter: 'superMissilesFound',
    title: 'Super Missiles',
    label: 'Super Missiles',
    noun: 'super missile pack',
    icon: 'super_missile',
    bits: [
        11, 14, 16, 31, 71, 133, 134, 137, 140, 149,
    ],
};
const POWER_BOMB_PACKS: Kind = {
    id: 'power-bomb-packs',
    counter: 'powerBombsFound',
    title: 'Power Bombs',
    label: 'Power Bombs',
    noun: 'power bomb pack',
    icon: 'power_bomb',
    bits: [
        0, 13, 24, 27, 39, 40, 57, 75, 76, 147,
    ],
};

export const KINDS: readonly Kind[] = [
    ENERGY_TANKS,
    RESERVE_TANKS,
    MISSILE_PACKS,
    SUPER_MISSILE_PACKS,
    POWER_BOMB_PACKS,
];
export const SUPER_MISSILES_AT = SUPER_MISSILE_PACKS.bits;
export const POWER_BOMBS_AT = POWER_BOMB_PACKS.bits;

export const FOUND_COUNTERS: readonly CatalogueCounter[] = KINDS.map(
    ({ counter, title, icon }) => ({ id: counter, label: `${title} found`, icon }),
);
/* which places are hidden, and where each lies, is read from the player's own cartridge */
export const FOUND_LISTS: readonly CollectibleSet[] = KINDS.map(
    ({ id, counter, title, noun, icon }) => ({
        id,
        title: `${title}. Hidden ones aren’t counted until found`,
        noun,
        icon,
        counter,
        localSource: { file: LISTS_FILE, key: id },
    }),
);

/** How many of each kind she has found, by the bits of the save. A kind she has none of isn't said. */
export const foundIn = (taken: readonly number[]): Record<string, number> =>
    Object.fromEntries(
        KINDS.map(
            ({ counter, bits }) =>
                [counter, bits.filter(bit => ((taken[bit >> 3] ?? 0) >> (bit & 7)) & 1).length] as const,
        ).filter(([, count]) => count > 0),
    );
