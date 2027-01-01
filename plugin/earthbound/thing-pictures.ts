import { figureId } from './figures.js';

/* A thing's record in the cartridge names no picture, and the game lists things by name. These alone are drawn somewhere, as
 * a figure that stands in the world or walks behind him: the thing's number, and the figure's. */

export const THING_FIGURES: ReadonlyMap<number, number> = new Map([
    [2, 379],
    [105, 248],
    [175, 353],
    [176, 211],
]);

/** The picture of a thing, where the game has one. */
export const thingPicture = (thing: number): string | undefined => {
    const figure = THING_FIGURES.get(thing);
    return figure === undefined ? undefined : figureId(figure);
};
