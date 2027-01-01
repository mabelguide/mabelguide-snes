import type { CollectibleSet } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { happened } from './marks.js';
import { PRESENT_SPOTS } from './present-spots.js';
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
            /* the word before it keeps "north" alone from being a name */
            name: `Present: ${need(PRESENT_SPOTS.get(present), `nothing says where ${present} lies`)}`,
            locationId: place,
            locationName: area,
            pinId: `present-${present}`,
            collectedBy: happened(openedMark(present)),
            revealWhen: beenIn(area),
        })),
    ),
};
