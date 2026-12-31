import type { ActorNotesReference } from '@mabelguide/sdk';
import { beenIn } from './flags.js';
import { PLACES } from './places.js';

/* The list of enemies in Ref, whose file is built on the player's PC (enemy-notes.ts). */

export const ENEMIES_ASSET = 'enemies';
export const ENEMIES_FILE = `notes/${ENEMIES_ASSET}.json`;
const STATION = 'ceres';
export const AREA_FILTER = 'area';
export const ENEMIES_REFERENCE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What hurts each, from your own cartridge. One is named here once you have been where it lives.',
    filters: [
        {
            id: AREA_FILTER,
            label: 'Area',
            startsOnHere: true,
            /* nobody but a boss lives on the station */
            choices: PLACES.flatMap(({ id, name }, area) =>
                id === STATION
                    ? []
                    : [{ id, label: name, locationId: id, revealWhen: { flag: beenIn(area) } }],
            ),
        },
    ],
};
