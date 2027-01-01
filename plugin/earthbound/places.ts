/*
 * How the app's places follow from what the running game says. It keeps no name or number for the
 * place he is in, only which tiles and colours are loaded and where on the one great sheet he
 * stands. So a place is all that is drawn with one set of tiles and colours, each room of it is a
 * floor, and a floor is known by the sectors it lies in: README.md, "Which place he is in".
 */

import { SECTOR_PX, SECTORS_ACROSS } from './sheet.js';

export const MENUS = 'menus';

export const TILE_SETS = 32;
export const COLOURS_A_SET = 8;
/** Tiles and colours as one number: the sector's own byte. */
export const paintNumber = (tiles: number, colours: number): number =>
    tiles * COLOURS_A_SET + colours;

export const placeId = (paint: number): string => `place-${paint}`;

/** The sector a spot of the sheet is in, in pixels. */
export const sectorAt = (x: number, y: number): number =>
    Math.floor(y / SECTOR_PX.down) * SECTORS_ACROSS + Math.floor(x / SECTOR_PX.across);

/** The app's world: east is x, and up the screen is north, a pixel of the game to a unit. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];
export const fromWorld = ([x, , z]: readonly [number, number, number]) => ({
    x,
    y: z === 0 ? 0 : -z,
});

const WAYS = 8;
/** The way he faces, as the game counts it: up, up and right, right, and so on round. */
export const headingOf = (facing: number): number => (facing % WAYS) * (360 / WAYS);
