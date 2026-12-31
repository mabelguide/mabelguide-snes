/* The names of the pictures the pack shows that are neither an item nor an enemy. */

/** the game's name, as its title screen draws it */
export const LOGO = 'game_logo';

const PORTRAIT_IDS = {
    hatchling: 'who_hatchling',
    chozo: 'who_chozo',
    climber: 'who_climber',
    runner: 'who_runner',
    leader: 'who_leader',
    brain: 'who_brain',
    pirate: 'who_pirate',
    ship: 'your_ship',
} as const;
export type Portrait = keyof typeof PORTRAIT_IDS;
export const portraitId = (portrait: Portrait): string => PORTRAIT_IDS[portrait];
