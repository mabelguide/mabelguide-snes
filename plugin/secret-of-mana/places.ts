/* How the app's places and spots follow from what the running game says. */

export const MENUS = 'menus';

/** The app's world: east is x, and up the screen is north, a dot of the game to a unit. */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, y === 0 ? 0 : -y];

/* the way somebody faces, as the game has it: up, down and right, and turned over for left */
const HEADINGS = new Map([
    [0x00, 0],
    [0x80, 0],
    [0x01, 180],
    [0x81, 180],
    [0x02, 90],
    [0x82, 270],
]);
const FACING = 0x83;
export const headingOf = (facing: number): number | undefined => HEADINGS.get(facing & FACING);

/** The room number of the world seen in flight: one more than any map has. */
export const WORLD_ROOM = 512;

const FULL_CIRCLE = 0x400;
/** The heading of a flight: the game counts 1024 steps, and against the clock. */
export const flightHeading = (heading: number): number =>
    (((FULL_CIRCLE - (heading % FULL_CIRCLE)) * 360) / FULL_CIRCLE) % 360;
