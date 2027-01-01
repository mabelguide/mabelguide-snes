import type { AssetOutput } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { blankPicture, coloursAt, TILE_PX, tileDrawer } from '../console/tiles.js';
import { RAM, ROUTINE, SAVE } from './addresses.js';
import { MENU_TILES_AT } from './item-pictures.js';
import { ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { areasOf, eachTile, loadArea, TILES_IN_VRAM } from './overworld.js';

/*
 * What the game draws over play, for Ref's On screen page: a corner of the first place he walks in,
 * with the line at the top over it as the game itself lays it out, from the player's cartridge. What
 * he carries there is made up: enough to show each part.
 */

/** the display's own tilemap: five rows and a few words of 32 */
export const DISPLAY = { across: 32, words: 165 } as const;
/** the game leaves two rows empty over it */
export const DISPLAY_TOP = 2 * TILE_PX;
/* in front of his house */
const PLACE = { area: 0x2c, left: 128, top: 200 } as const;
/* the lamp, by its place in the menu: it lies in his own house */
const PICKED = 11;
const LAMP = 0x0a;
const ONE_KEY = 1;
const CARRIES: ReadonlyArray<readonly [offset: number, value: number]> = [
    [SAVE.healthMax, 40],
    [SAVE.health, 28],
    [SAVE.magic, 80],
    [SAVE.rupees, 125],
    [SAVE.items + 3, 8],
    [SAVE.items + LAMP, 1],
    [SAVE.arrows, 20],
    [SAVE.keys, ONE_KEY],
];

/** The display's tile words for the save and the picked thing in work RAM, laid out by the game itself. */
export function layDisplay(machine: Machine): number[] {
    machine.run(ROUTINE.layDisplay, { bank: 0x0d });
    return Array.from({ length: DISPLAY.words }, (_, i) => machine.word(RAM.display + i * 2));
}

export function onScreenPicture(rom: Uint8Array): AssetOutput {
    const machine = loadArea(rom, PLACE.area);
    machine.run(ROUTINE.loadMenuTiles, { bank: 0 });
    for (const [offset, value] of CARRIES) machine.wram[RAM.save + offset] = value;
    machine.wram[RAM.picked] = PICKED;
    const picture = blankPicture(SCREEN.width, SCREEN.height);
    const colours = coloursAt(machine, RAM.colours);
    for (let i = 0; i < SCREEN.width * SCREEN.height; i++)
        picture.pixels.set(colours.subarray(0, 4), i * 4);
    const area = need(
        areasOf(rom, 0).find(a => a.index === PLACE.area),
        'the cartridge has no first place',
    );
    const drawGround = tileDrawer({ vram: machine.vram, base: TILES_IN_VRAM, colours }, picture);
    eachTile(machine, area, (word, worldX, worldY) => {
        const [x, y] = [worldX - area.left - PLACE.left, worldY - area.top - PLACE.top];
        const isInside = x >= 0 && y >= 0 && x < SCREEN.width && y < SCREEN.height;
        if (isInside) drawGround(word, x, y);
    });
    const letters = { vram: machine.vram, base: MENU_TILES_AT, colours, depth: 2 as const };
    const draw = tileDrawer(letters, picture);
    layDisplay(machine).forEach((word, i) => {
        const row = Math.floor(i / DISPLAY.across);
        draw(word, (i % DISPLAY.across) * TILE_PX, DISPLAY_TOP + row * TILE_PX);
    });
    return {
        kind: 'image',
        id: ON_SCREEN_ICON,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...picture,
    };
}
