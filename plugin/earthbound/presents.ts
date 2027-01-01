import { openedMark, PRESENTS } from './thing-places.js';

/** What counts the photographs taken, and the mark each of the 32 makes. */
export const PHOTOGRAPHS_TAKEN = 'photographsTaken';
const FIRST_TAKEN = 698;
export const PHOTOGRAPH_MARKS: readonly number[] = Array.from(
    { length: 32 },
    (_, i) => FIRST_TAKEN + i,
);

/** What counts the presents he has opened, by their marks in the save. */
export const PRESENTS_OPENED = 'presentsOpened';
export const PRESENT_MARKS: readonly number[] = PRESENTS.flatMap(({ presents }) =>
    presents.map(([present]) => openedMark(present)),
);
