/* The outline's own colours: ours, not the game's. */
export const OUTLINE = {
    wall: '#2a2438',
    ground: '#8f8b5e',
    /* ground on the other of the two levels: one can't step from the one to the other */
    level: '#6f7f8f',
    stairs: '#b9a77a',
    /* bushes, stones and fences that a weapon clears away */
    blocked: '#4f7a45',
    water: '#2c5a86',
    door: '#f0c95a',
} as const;
