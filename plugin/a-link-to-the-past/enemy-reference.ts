import type { ActorNotesReference } from '@mabelguide/sdk';
import { ACTOR_NOTES_FILE, BOSSES, metBoss } from './bosses.js';
import { ENEMIES } from './enemy-list.js';
import { DARK_WORLD_SEEN, MET_SET } from './flags.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { PALACES } from './palaces.js';
import { inPalace } from './place-seen.js';

/* The list of enemies in Ref, whose file is built on the player's PC (enemy-notes.ts). */

export const AREA_FILTER = 'area';
export const KIND_FILTER = 'kind';
export const BOSS_KIND = 'boss';
export const ENEMY_KIND = 'enemy';
/** houses, caves and wells: the Map has none of them */
export const UNDER_ROOFS = 'under-roofs';

/** He has had one of this kind on the screen since Mabel last saw the title. */
export const seenOne = (index: number) => ({
    bit: { set: MET_SET, index: index >> 3, mask: 1 << (index & 7) },
});
export const MET_BYTES = Math.ceil(ENEMIES.length / 8);

export const ENEMIES_REFERENCE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What each can take and what hurts it, from your own cartridge. One is named here once you have met it, or been in the part of a dungeon where it lives.',
    filters: [
        {
            id: KIND_FILTER,
            label: 'Kind',
            choices: [
                { id: ENEMY_KIND, label: 'Enemies' },
                { id: BOSS_KIND, label: 'Bosses', revealWhen: { any: BOSSES.map(boss => metBoss(boss)) } },
            ],
        },
        {
            id: AREA_FILTER,
            label: 'Place',
            startsOnHere: true,
            choices: [
                { id: LIGHT_WORLD.id, label: LIGHT_WORLD.name, locationId: LIGHT_WORLD.id },
                {
                    id: DARK_WORLD.id,
                    label: DARK_WORLD.name,
                    locationId: DARK_WORLD.id,
                    revealWhen: { flag: DARK_WORLD_SEEN },
                },
                { id: UNDER_ROOFS, label: 'Houses and caves' },
                ...PALACES.map(palace => ({
                    id: palace.id,
                    label: palace.name,
                    locationId: palace.id,
                    revealWhen: inPalace(palace),
                })),
            ],
        },
    ],
};
export const ENEMIES_FILE = ACTOR_NOTES_FILE;
