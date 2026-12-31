import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = {
    ways: 'ways',
    chests: 'chests',
    hidden: 'hidden',
    saves: 'saves',
} as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    {
        id: PIN_CATEGORIES.chests,
        label: 'Treasure chests',
        shownByDefault: true,
        icon: 'item',
        doneWord: 'Opened',
    },
    /* nobody sees one until he jumps into it: finding them is the game */
    {
        id: PIN_CATEGORIES.hidden,
        label: 'Hidden chests',
        shownByDefault: false,
        icon: 'item',
        doneWord: 'Opened',
    },
    { id: PIN_CATEGORIES.saves, label: 'Save blocks', shownByDefault: true, icon: 'start' },
];
