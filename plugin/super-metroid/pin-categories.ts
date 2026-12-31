import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    items: 'items',
    tanks: 'tanks',
    ammo: 'ammo',
    doors: 'doors',
    stations: 'stations',
    refills: 'refills',
    ways: 'ways',
    bosses: 'bosses',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    {
        id: PIN_CATEGORIES.items,
        label: 'Items',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.tanks,
        label: 'Energy and reserve tanks',
        shownByDefault: true,
        icon: 'health',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.ammo,
        label: 'Missiles and power bombs',
        shownByDefault: true,
        icon: 'ammo',
        doneWord: 'Found',
    },
    {
        id: PIN_CATEGORIES.stations,
        label: 'Save and map rooms',
        shownByDefault: true,
        icon: 'start',
        stillAPlace: true,
        doneWord: 'Activated',
    },
    {
        id: PIN_CATEGORIES.refills,
        label: 'Energy and missile refills',
        shownByDefault: true,
        icon: 'powerup',
    },
    {
        id: PIN_CATEGORIES.doors,
        label: 'Doors that need more than a shot',
        shownByDefault: true,
        icon: 'door',
    },
    {
        id: PIN_CATEGORIES.ways,
        label: 'Ways to other areas',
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
];
