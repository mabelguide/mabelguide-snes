/* What both halves of the plugin know of a world's size: the running one mustn't bring in the
 * console that draws it (live.test.ts). */
/** the dark world's areas are numbered from here, each over the light one it mirrors */
export const DARK = 0x40;
/** the first of the areas off the edge of both worlds */
export const FIRST_FAR_AREA = 0x80;
/** the Zoras' waterfall: the last of the far areas the save has a word of that anything here asks for */
export const WATERFALL = 0x81;
export const SCREENS_ACROSS = 8;
export const SCREEN_PX = 512;
export const WORLD_PX = SCREENS_ACROSS * SCREEN_PX;
/** the pack's world: a pixel east is +x, a pixel north is +z */
export const toWorld = (x: number, y: number): [number, number, number] => [x, 0, -y];
