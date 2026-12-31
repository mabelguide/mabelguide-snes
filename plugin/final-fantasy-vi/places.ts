import type { Room } from './rooms.js';

/* The ids of the places the Map draws. A room is known by its map's number and by where its corner
 * is on the sheet, which the reader and the builder each work out for themselves. */

export const MENUS = 'menus';
export const WORLD_IDS = ['world-1', 'world-2'] as const;

export const roomId = (map: number, { left, top }: Pick<Room, 'left' | 'top'>): string =>
    `map-${map}-${left}-${top}`;

/** The app's world: east is x, and up the screen is north, a pixel of the game to a unit. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];

/** The way he faces, as the game counts it: up, right, down, left. */
export const headingOf = (facing: number): number => (facing & 3) * 90;
