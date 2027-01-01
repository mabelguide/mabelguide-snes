import type { HintGraph } from '@mabelguide/sdk';
import { GAME_ID } from './game-id.js';
import { HINTS } from './hints.js';
import { PLACE_NUMBERS } from './hint-places.js';
import { nextFlag } from './next.js';
import { placeId } from './places.js';
import { STEPS } from './steps.js';

/*
 * The chat's own hints as the registry has them: `hints.json` is made from this by its test. One answers only while Next is its
 * step, which the state says by a flag, and wherever he is.
 */
export const hintGraph = (): HintGraph => ({
    schemaVersion: 1,
    gameId: GAME_ID,
    hints: STEPS.map(({ id, text }) => {
        const [nudge, more] = HINTS[id] ?? [text, text];
        return {
            id: `hint-${id}`,
            locationIds: PLACE_NUMBERS.map(placeId),
            requires: { flags: [nextFlag(id)] },
            excludes: {},
            reveals: [],
            isPlotSpoiler: false,
            tiers: { '1': nudge, '2': more, '3': text },
        };
    }),
});
