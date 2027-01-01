import type { ActorNotesReference } from '@mabelguide/sdk';
import { BOSSES, metBoss } from './bosses.js';
import { FOE_AREAS } from './foe-areas.js';

/* The list of enemies in Ref, whose file is built on the player's PC (foe-notes.ts). */

export const FOE_NOTES = 'enemies';
export const FOE_NOTES_FILE = `notes/${FOE_NOTES}.json`;
export const KIND_FILTER = 'kind';
export const AREA_FILTER = 'area';
export const FOE_KIND = 'enemy';
export const BOSS_KIND = 'boss';

export const FOES_REFERENCE: ActorNotesReference = {
    id: FOE_NOTES,
    title: 'Enemies',
    intro: 'What each can take, what works on it and what it leaves, from your own cartridge. One is named here once you have met it, or been through the place where it lives.',
    filters: [
        {
            id: KIND_FILTER,
            label: 'Kind',
            choices: [
                { id: FOE_KIND, label: 'Enemies' },
                { id: BOSS_KIND, label: 'Bosses', revealWhen: { any: BOSSES.map(metBoss) } },
            ],
        },
        {
            id: AREA_FILTER,
            label: 'Place',
            startsOnHere: true,
            choices: [...FOE_AREAS.values()].map(({ id, name, places, been }) => ({
                id,
                label: name,
                ...(places.length > 0 ? { locationIds: [...places] } : {}),
                revealWhen: been,
            })),
        },
    ],
};
