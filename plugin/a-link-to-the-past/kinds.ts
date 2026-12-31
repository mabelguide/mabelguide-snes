import type { OUTLINE } from './colours.js';

/* What a tile is to the player, from how the game says it behaves. */

export type Kind = keyof typeof OUTLINE;

/** The first kind whose range holds the game's own number; the rest is ground. */
export type KindRange = readonly [kind: Kind, first: number, last: number];
export const kindIn = (ranges: readonly KindRange[], behaviour: number): Kind =>
    ranges.find(([, first, last]) => behaviour >= first && behaviour <= last)?.[0] ?? 'ground';
