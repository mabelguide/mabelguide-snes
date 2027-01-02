import type { HintGraph } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { GAME_ID } from './game-id.js';
import { HINTS } from './hints.js';
import { nextFlag } from './next.js';
import { PLACES } from './places.js';
import { STEPS, told } from './walkthrough.js';

/*
 * The chat's own hints as the registry has them: `hints.json` is made from this by its test. One answers only while Next is
 * its step, which the state says by a flag, and wherever she is.
 */
export const hintGraph = (): HintGraph => ({
    schemaVersion: 1,
    gameId: GAME_ID,
    hints: STEPS.map(step => {
        const { id } = step;
        const [nudge, more] = need(HINTS[id], `no hint for ${id}`);
        return {
            id: `hint-${id}`,
            locationIds: PLACES.map(place => place.id),
            requires: { flags: [nextFlag(id)] },
            excludes: {},
            reveals: [],
            isPlotSpoiler: false,
            tiers: { '1': nudge, '2': more, '3': told(step) },
        };
    }),
});
