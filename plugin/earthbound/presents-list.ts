import type { CollectibleSet } from '@mabelguide/sdk';
import { happened } from './marks.js';
import { PRESENTS_OPENED } from './presents.js';
import { openedMark, PRESENTS } from './thing-places.js';
import { beenIn } from './thing-reference.js';

/** The presents, ticked from the save: where one is is told once he has been there. */
export const PRESENTS_SET = 'presents';
export const PRESENTS_LIST: CollectibleSet = {
    id: PRESENTS_SET,
    title: 'Presents',
    noun: 'Present',
    counter: PRESENTS_OPENED,
    rows: 'left',
    entries: PRESENTS.flatMap(({ area, place, presents }) =>
        presents.map(([present]) => ({
            id: `present-${present}`,
            name: `Present in ${area}`,
            locationId: place,
            locationName: area,
            pinId: `present-${present}`,
            collectedBy: happened(openedMark(present)),
            revealWhen: beenIn(area),
        })),
    ),
};
