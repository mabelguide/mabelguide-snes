import type { Condition } from '@mabelguide/sdk';
import { VAULT_PASSED } from './foe-places.js';
import { marksSince } from './foes.js';
import { anyOf, happened } from './marks.js';
import { floorWith } from './places.js';
import { STEPS, stepWith, type Step } from './steps.js';

/*
 * What says that he has been to a place though this device never saw him there, as on the first evening with Mabel in the
 * middle of a game: a step that ends in it, or beyond it, is over. Without it the app keeps back whatever names the place.
 */

/* no step ends in these, and there is no other way to the one after: cartridge.test.ts asks for each. The way from Rose Town to
 * Moleville leads past Pipe Vault, so that counts by its own mark */
const ON_THE_WAY: Readonly<Record<string, Step['id']>> = {
    'rose-way': 'step-rose-town',
    moleville: 'step-mines',
    'booster-pass': 'step-door',
    'lands-end': 'step-desert',
};

/* its last pipe sets this, and sets him down on the isle */
const BY_VAULT: readonly string[] = ['pipe-vault', 'yoster-isle'];

/** None for a place he can leave out that has no mark of its own. */
export function reachedWhen(placeId: string): Condition | undefined {
    if (BY_VAULT.includes(placeId)) return happened(VAULT_PASSED);
    const onTheWay = ON_THE_WAY[placeId];
    const step = onTheWay ? stepWith(onTheWay) : STEPS.find(({ room }) => floorWith(room)?.place.id === placeId);
    return step && anyOf(marksSince(step));
}
