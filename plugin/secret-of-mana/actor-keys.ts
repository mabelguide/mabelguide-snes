import { HERO_KINDS } from './foe-places.js';

/* What the notes file, the built pictures and the live marks call one and the same actor. */

export const foeKey = (kind: number): string => `foe-${kind}`;
export const personKey = (kind: number): string => `person-${kind}`;

/**
 * The app draws an actor on the Map as the picture that has the name of its notes. The three heroes keep the
 * plain mark, so theirs has another name, and shows on the card alone.
 */
export const pictureId = (key: string): string =>
    HERO_KINDS.some(kind => personKey(kind) === key) ? `${key}-card` : key;
