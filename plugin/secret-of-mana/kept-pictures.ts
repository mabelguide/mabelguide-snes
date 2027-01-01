import type { PinRule } from '@mabelguide/sdk';
import { KEPT, unnamedId } from './keepers.js';
import { lookId } from './looks.js';

/** How those look who sell, let a bed or forge. */
export const KEPT_LOOKS: readonly number[] = [...new Set(KEPT.map(({ looks }) => looks))];

/** Each is drawn on the Map as who stands there. */
export const KEPT_PICTURES: PinRule[] = KEPT_LOOKS.map(looks => ({
    id: `kept-${looks}`,
    match: {
        ids: KEPT.filter(one => one.looks === looks).flatMap(({ id, namedWhen }) =>
            namedWhen === undefined ? [id] : [id, unnamedId(id)],
        ),
    },
    icon: lookId(looks),
}));
