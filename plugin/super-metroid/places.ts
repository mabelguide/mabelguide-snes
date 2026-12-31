/* The places of the game the Map draws, by the id a state names, in the game's own order. */

export interface Place {
    readonly id: string;
    readonly name: string;
}

export const PLACES: readonly Place[] = [
    { id: 'crateria', name: 'Crateria' },
    { id: 'brinstar', name: 'Brinstar' },
    { id: 'norfair', name: 'Norfair' },
    { id: 'wrecked-ship', name: 'Wrecked Ship' },
    { id: 'maridia', name: 'Maridia' },
    { id: 'tourian', name: 'Tourian' },
    { id: 'ceres', name: 'Ceres Station' },
];
/** on the title and its menus: nowhere in the game */
export const MENUS = 'menus';

/** The app's world: east is x, and up the screen is north, a pixel of the game to a unit. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];
