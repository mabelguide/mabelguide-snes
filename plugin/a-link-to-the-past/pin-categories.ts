import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    chests: 'chests',
    keys: 'keys',
    heart_pieces: 'heart_pieces',
    indoors: 'indoors',
    doors: 'doors',
    stairs: 'stairs',
    ways: 'ways',
    bosses: 'bosses',
    finds: 'finds',
    places: 'places',
    people: 'people',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    {
        id: PIN_CATEGORIES.chests,
        label: 'Chests',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Opened',
    },
    {
        id: PIN_CATEGORIES.keys,
        label: 'Keys outside chests',
        shownByDefault: true,
        icon: 'key',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.heart_pieces,
        label: 'Heart pieces',
        shownByDefault: true,
        icon: 'health',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.indoors,
        label: 'Finds in caves and houses',
        shownByDefault: true,
        icon: 'secret',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.doors,
        label: 'Locked doors and weak walls',
        shownByDefault: true,
        icon: 'door',
        stillAPlace: true,
        doneWord: 'Opened',
    },
    {
        id: PIN_CATEGORIES.stairs,
        label: 'Stairs',
        shownByDefault: false,
        icon: 'door',
    },
    {
        id: PIN_CATEGORIES.ways,
        label: 'Ways in and out',
        shownByDefault: true,
        icon: 'exit',
    },
    {
        id: PIN_CATEGORIES.bosses,
        label: 'Bosses',
        shownByDefault: true,
        icon: 'enemy',
        doneWord: 'Beaten',
    },
    {
        id: PIN_CATEGORIES.finds,
        label: 'Other finds in the open',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.places,
        label: 'Shops, fairies and games',
        shownByDefault: true,
        icon: 'door',
    },
    {
        id: PIN_CATEGORIES.people,
        label: 'People',
        shownByDefault: true,
        icon: 'npc',
        doneWord: 'Found',
    },
];
