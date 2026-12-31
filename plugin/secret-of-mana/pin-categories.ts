import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    ways: 'ways',
    places: 'places',
    chests: 'chests',
    orbs: 'orbs',
    seeds: 'seeds',
    people: 'people',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    { id: PIN_CATEGORIES.places, label: 'Where one can land', shownByDefault: true, icon: 'exit' },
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
];
