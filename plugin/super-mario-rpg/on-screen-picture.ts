import type { AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, type Picture } from '../console/tiles.js';
import { AT, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { spritePicture } from './sprites.js';

/*
 * A fight as his turn begins. Who is there, his face and the four buttons are the cartridge's own drawings; the ground,
 * the frame and the figures in it are ours, and so is how much HP he has.
 */

/* the face, his back as he waits for his turn, and the enemy of the first fight, by the cartridge's numbers */
const FACE = 40;
const HERO = 0;
const FOE = 256;
/* the buttons come apart in the first two of their pictures */
const BUTTONS = { sprite: 512, picture: 2 } as const;
/* an iPad has the room, and the letters are small */
const TIMES = 2;

type Colour = readonly [red: number, green: number, blue: number];
const COLOURS = {
    behind: [22, 78, 52],
    edge: [70, 70, 44],
    ground: [116, 112, 76],
    sand: [226, 158, 82],
    frame: [255, 255, 255],
    inside: [20, 20, 24],
    figures: [248, 192, 80],
} as const satisfies Record<string, Colour>;

/* a slanted square: how far out it goes across, half as far down */
const MIDDLE = { x: 128, y: 100 } as const;
const GROUND = [
    { across: 168, colour: COLOURS.edge },
    { across: 160, colour: COLOURS.ground },
    { across: 104, colour: COLOURS.sand },
] as const;

/* three across and five down, a row to a number */
const FIGURES: Readonly<Record<string, readonly number[]>> = {
    '0': [7, 5, 5, 5, 7],
    '1': [2, 6, 2, 2, 7],
    '2': [7, 1, 7, 4, 7],
    '5': [7, 4, 7, 1, 7],
    '/': [1, 1, 2, 4, 4],
};
const HP_WORDS = '15/20';
const FIGURE = { dots: 2, step: 10 } as const;
const PANEL = { width: 64, height: 16 } as const;

function dot(picture: Picture, x: number, y: number, [red, green, blue]: Colour): void {
    if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) return;
    picture.pixels.set([red, green, blue, 255], (y * picture.width + x) * 4);
}

function box(
    picture: Picture,
    { x, y, width, height }: { x: number; y: number; width: number; height: number },
    colour: Colour,
): void {
    for (let i = 0; i < width * height; i++) dot(picture, x + (i % width), y + Math.floor(i / width), colour);
}

function drawGround(picture: Picture): void {
    for (let y = 0; y < SCREEN.height; y++)
        for (let x = 0; x < SCREEN.width; x++) {
            const out = Math.abs(x - MIDDLE.x) + Math.abs(y - MIDDLE.y) * 2;
            const [colour = COLOURS.behind] = GROUND.filter(({ across }) => out < across).map(g => g.colour).slice(-1);
            dot(picture, x, y, colour);
        }
}

function drawHp(picture: Picture): void {
    const { x, y } = AT.hp;
    box(picture, { x, y, ...PANEL }, COLOURS.frame);
    box(picture, { x: x + 1, y: y + 1, width: PANEL.width - 2, height: PANEL.height - 2 }, COLOURS.inside);
    for (const [i, letter] of [...HP_WORDS].entries())
        for (const [down, bits] of (FIGURES[letter] ?? []).entries())
            for (let right = 0; right < 3; right++)
                if ((bits >> (2 - right)) & 1)
                    box(
                        picture,
                        {
                            x: x + 12 + i * FIGURE.step + right * FIGURE.dots,
                            y: y + 3 + down * FIGURE.dots,
                            width: FIGURE.dots,
                            height: FIGURE.dots,
                        },
                        COLOURS.figures,
                    );
}

function lay(picture: Picture, top: Picture | null, { x, y }: { readonly x: number; readonly y: number }): void {
    if (!top) return;
    for (let i = 0; i < top.width * top.height; i++) {
        const [red = 0, green = 0, blue = 0, seen = 0] = top.pixels.subarray(i * 4, i * 4 + 4);
        if (seen) dot(picture, x + (i % top.width), y + Math.floor(i / top.width), [red, green, blue]);
    }
}

function enlarged({ width, height, pixels }: Picture): Picture {
    const out = blankPicture(width * TIMES, height * TIMES);
    for (let i = 0; i < out.width * out.height; i++) {
        const from = Math.floor(Math.floor(i / out.width) / TIMES) * width + Math.floor((i % out.width) / TIMES);
        out.pixels.set(pixels.subarray(from * 4, from * 4 + 4), i * 4);
    }
    return out;
}

export function onScreenPicture(rom: Cartridge): AssetOutput {
    const picture = blankPicture(SCREEN.width, SCREEN.height);
    drawGround(picture);
    lay(picture, spritePicture(rom, FOE), AT.foe);
    lay(picture, spritePicture(rom, HERO), AT.hero);
    lay(picture, spritePicture(rom, BUTTONS.sprite, BUTTONS.picture), AT.buttons);
    drawHp(picture);
    lay(picture, spritePicture(rom, FACE), AT.face);
    return {
        kind: 'image',
        id: ON_SCREEN_ICON,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...enlarged(picture),
    };
}
