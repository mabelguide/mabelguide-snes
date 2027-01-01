import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    ways: 'ways',
    chests: 'chests',
    saves: 'saves',
    shops: 'shops',
    bosses: 'bosses',
    errands: 'errands',
    people: 'people',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    {
        id: PIN_CATEGORIES.chests,
        label: 'Chests',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Opened',
    },
    { id: PIN_CATEGORIES.saves, label: 'Save points', shownByDefault: true, icon: 'start' },
    { id: PIN_CATEGORIES.shops, label: 'Shops', shownByDefault: true, icon: 'npc' },
    {
        id: PIN_CATEGORIES.bosses,
        label: 'Bosses',
        shownByDefault: true,
        icon: 'enemy',
        doneWord: 'Beaten',
    },
    {
        id: PIN_CATEGORIES.errands,
        label: 'Errands and lost friends',
        shownByDefault: true,
        icon: 'bonus',
    },
    /* a town is full of them: for who looks for somebody to speak to */
    { id: PIN_CATEGORIES.people, label: 'People', shownByDefault: false, icon: 'npc' },
];
