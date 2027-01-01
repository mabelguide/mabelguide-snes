import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    ways: 'ways',
    places: 'places',
    locks: 'locks',
    chests: 'chests',
    orbs: 'orbs',
    seeds: 'seeds',
    people: 'people',
    shops: 'shops',
    inns: 'inns',
    smiths: 'smiths',
    cannons: 'cannons',
    /* the app's own word: by it a boss is counted as one */
    bosses: 'bosses',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    { id: PIN_CATEGORIES.places, label: 'Where one can land', shownByDefault: true, icon: 'exit' },
    {
        id: PIN_CATEGORIES.locks,
        label: 'What bars the way',
        shownByDefault: true,
        icon: 'switch',
        doneWord: 'Unlocked',
    },
    {
        id: PIN_CATEGORIES.chests,
        label: 'Chests',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Opened',
    },
    { id: PIN_CATEGORIES.orbs, label: 'Weapon orbs', shownByDefault: true, icon: 'powerup' },
    {
        id: PIN_CATEGORIES.seeds,
        label: 'Mana Seeds',
        shownByDefault: true,
        icon: 'powerup',
        doneWord: 'Activated',
    },
    {
        id: PIN_CATEGORIES.people,
        label: 'Somebody with a gift',
        shownByDefault: true,
        icon: 'npc',
        doneWord: 'Collected',
    },
    { id: PIN_CATEGORIES.shops, label: 'Shops', shownByDefault: true, icon: 'npc' },
    { id: PIN_CATEGORIES.inns, label: 'Inns', shownByDefault: true, icon: 'start' },
    { id: PIN_CATEGORIES.smiths, label: 'Smiths', shownByDefault: true, icon: 'npc' },
    {
        id: PIN_CATEGORIES.bosses,
        label: 'Bosses',
        shownByDefault: true,
        icon: 'enemy',
        doneWord: 'Beaten',
    },
    { id: PIN_CATEGORIES.cannons, label: 'Cannons', shownByDefault: true, icon: 'exit' },
];
