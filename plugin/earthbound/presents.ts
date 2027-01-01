import { openedMark, PRESENTS } from './thing-places.js';

/** What counts the presents he has opened, by their marks in the save. */
export const PRESENTS_OPENED = 'presentsOpened';
export const PRESENT_MARKS: readonly number[] = PRESENTS.flatMap(({ presents }) =>
    presents.map(([present]) => openedMark(present)),
);
