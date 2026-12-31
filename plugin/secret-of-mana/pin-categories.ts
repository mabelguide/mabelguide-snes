import type { PinCategory } from '@mabelguide/sdk';

export const PIN_CATEGORIES = { ways: 'ways', places: 'places' } as const;

export const CATEGORY_LIST: PinCategory[] = [
    { id: PIN_CATEGORIES.ways, label: 'Ways out', shownByDefault: true, icon: 'exit' },
    { id: PIN_CATEGORIES.places, label: 'Where one can land', shownByDefault: true, icon: 'exit' },
];
