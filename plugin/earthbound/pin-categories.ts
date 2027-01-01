import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    ways: 'ways',
    houses: 'houses',
    presents: 'presents',
    phones: 'phones',
    shops: 'shops',
    healers: 'healers',
    cash: 'cash',
    desks: 'desks',
    hints: 'hints',
    sanctuaries: 'sanctuaries',
    photographs: 'photographs',
    bosses: 'bosses',
    fights: 'fights',
    gives: 'gives',
    people: 'people',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    /* there are eight in the first town alone, and nothing in them helps him */
    { id: PIN_CATEGORIES.houses, label: 'Ordinary houses', shownByDefault: false, icon: 'exit' },
    {
        id: PIN_CATEGORIES.presents,
        label: 'Presents',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Opened',
    },
    { id: PIN_CATEGORIES.phones, label: 'Telephones', shownByDefault: true, icon: 'start' },
    { id: PIN_CATEGORIES.shops, label: 'Shops', shownByDefault: true, icon: 'npc' },
    { id: PIN_CATEGORIES.healers, label: 'Healers', shownByDefault: true, icon: 'npc' },
    { id: PIN_CATEGORIES.cash, label: 'Cash machines', shownByDefault: true, icon: 'item' },
    { id: PIN_CATEGORIES.desks, label: 'Hotels and hospitals', shownByDefault: true, icon: 'npc' },
    { id: PIN_CATEGORIES.hints, label: 'Hint Shops', shownByDefault: true, icon: 'npc' },
    {
        id: PIN_CATEGORIES.sanctuaries,
        label: 'Your Sanctuary',
        shownByDefault: true,
        icon: 'powerup',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.photographs,
        label: 'Photographs',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Collected',
    },
    {
        id: PIN_CATEGORIES.bosses,
        label: 'Bosses',
        shownByDefault: true,
        icon: 'enemy',
        doneWord: 'Beaten',
    },
    {
        id: PIN_CATEGORIES.fights,
        label: 'Others who stand and fight',
        shownByDefault: true,
        icon: 'enemy',
        doneWord: 'Beaten',
    },
    {
        id: PIN_CATEGORIES.gives,
        label: 'Something for you',
        shownByDefault: true,
        icon: 'npc',
        doneWord: 'Collected',
    },
    { id: PIN_CATEGORIES.people, label: 'People you know', shownByDefault: true, icon: 'npc' },
];
