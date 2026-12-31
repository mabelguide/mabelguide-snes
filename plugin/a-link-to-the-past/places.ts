import type { Condition } from '@mabelguide/sdk';
import { DARK_WORLD_SEEN } from './flags.js';
import { DARK } from './overworld-size.js';

/* The places of the game the Map draws, by the id a state names. */

export interface WorldPlace {
    readonly id: string;
    readonly name: string;
    /** what is added to its areas' numbers */
    readonly world: 0 | typeof DARK;
    readonly reachedWhen?: Condition;
}

export const LIGHT_WORLD: WorldPlace = { id: 'light-world', name: 'Light World', world: 0 };
export const DARK_WORLD: WorldPlace = {
    id: 'dark-world',
    name: 'Dark World',
    world: DARK,
    reachedWhen: { flag: DARK_WORLD_SEEN },
};
export const WORLDS: readonly WorldPlace[] = [LIGHT_WORLD, DARK_WORLD];
/** on the title and the file menus: nowhere in the game */
export const MENUS = 'menus';
