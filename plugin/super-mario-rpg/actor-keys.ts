/* What the notes file, the built pictures and the live marks call one and the same actor. */

export const foeKey = (foe: number): string => `foe-${foe}`;
export const personKey = (sprite: number): string => `person-${sprite}`;

/**
 * Whether the Map draws an enemy or a person as its own picture. The app does so once a picture has
 * the name of the actor's notes, so off, each is filed under another and shows on the cards and in Ref alone.
 */
const PICTURES_AS_MARKS: boolean = false;
export const pictureId = (key: string, asMarks = PICTURES_AS_MARKS): string =>
    asMarks ? key : `${key}-card`;
