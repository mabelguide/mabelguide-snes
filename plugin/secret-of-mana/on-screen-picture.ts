import type { AssetOutput } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Picture } from '../console/tiles.js';
import { blankPicture } from '../console/tiles.js';
import { cutPicture } from './frame.js';
import type { Maps } from './maps.js';
import { AT, ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { BLOCK_PX, inkOf, paint } from './paint.js';
import { spritePicture } from './sprites.js';

/*
 * The first fight on the way home. The ground, the hero, his face and the Rabite are the cartridge's own drawings;
 * the gauge and the figures are ours, and so is how much HP he has.
 */

/* a clearing of the second map, in fields */
const GROUND = {
    map: 130,
    frame: { left: 20, top: 6, across: SCREEN.width / BLOCK_PX, down: SCREEN.height / BLOCK_PX },
} as const;
const UNTOUCHED = (): number => 0;
const HERO = 128;
const RABITE = 0;
/* an iPad has the room, and the letters are small */
const TIMES = 2;

type Colour = readonly [red: number, green: number, blue: number];
const COLOURS = {
    line: [0, 0, 0],
    gold: [232, 152, 16],
    pale: [255, 246, 222],
    figures: [255, 255, 255],
} as const satisfies Record<string, Colour>;

/* three across and five down, a row to a number */
const FIGURES: Readonly<Record<string, readonly number[]>> = {
    '0': [7, 5, 5, 5, 7],
    '1': [2, 6, 2, 2, 7],
    '2': [7, 1, 7, 4, 7],
    '4': [5, 5, 7, 1, 1],
    '5': [7, 4, 7, 1, 7],
    '/': [1, 1, 2, 4, 4],
};
const HP_WORDS = '42/50';
const LED = '1';
const FIGURE = { across: 3, step: 8, dots: 2 } as const;
const FACE = 16;
const BAR = { width: 64, height: 10 } as const;
const OPENING = { x: 16, y: 1, width: 40, height: 7 } as const;

interface Box {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

function dot(picture: Picture, x: number, y: number, [red, green, blue]: Colour): void {
    if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) return;
    picture.pixels.set([red, green, blue, 255], (y * picture.width + x) * 4);
}

function box(picture: Picture, { x, y, width, height }: Box, colour: Colour): void {
    for (let i = 0; i < width * height; i++)
        dot(picture, x + (i % width), y + Math.floor(i / width), colour);
}

/** Each figure with a dark line round it, so it can be read on any ground. */
function write(picture: Picture, words: string, { x, y }: { x: number; y: number }): void {
    const boxes = [...words].flatMap((letter, i) =>
        need(FIGURES[letter], `no figure ${letter}`).flatMap((bits, down) =>
            Array.from({ length: FIGURE.across }, (_, right) => right)
                .filter(right => (bits >> (FIGURE.across - 1 - right)) & 1)
                .map(right => ({
                    x: x + i * FIGURE.step + right * FIGURE.dots,
                    y: y + down,
                    width: FIGURE.dots,
                    height: 1,
                })),
        ),
    );
    for (const { x: left, y: top, width, height } of boxes)
        box(
            picture,
            { x: left - 1, y: top - 1, width: width + 2, height: height + 2 },
            COLOURS.line,
        );
    for (const one of boxes) box(picture, one, COLOURS.figures);
}

function lay(picture: Picture, top: Picture, { x, y }: { x: number; y: number }): void {
    for (let i = 0; i < top.width * top.height; i++) {
        const [red = 0, green = 0, blue = 0, seen = 0] = top.pixels.subarray(i * 4, i * 4 + 4);
        if (seen > 0)
            dot(picture, x + (i % top.width), y + Math.floor(i / top.width), [red, green, blue]);
    }
}

/* the ground shows through the opening, as it does in the game */
function drawGauge(picture: Picture): void {
    const { x, y } = AT.gauge;
    const isOpen = (right: number, down: number): boolean =>
        right >= OPENING.x &&
        right < OPENING.x + OPENING.width &&
        down >= OPENING.y &&
        down < OPENING.y + OPENING.height;
    for (let down = 0; down < BAR.height; down++)
        for (let right = 0; right < BAR.width; right++) {
            if (isOpen(right, down)) continue;
            const isEdge = down === 0 || down === BAR.height - 1 || right === BAR.width - 1;
            const isGold = down === BAR.height - 2;
            dot(
                picture,
                x + right,
                y + down,
                isEdge ? COLOURS.line : isGold ? COLOURS.gold : COLOURS.pale,
            );
        }
}

/* his head, in a frame as the game has it */
function drawFace(picture: Picture, hero: Picture): void {
    const { x, y } = AT.face;
    box(picture, { x, y, width: FACE, height: FACE }, COLOURS.gold);
    const head = { left: Math.max(0, Math.floor((hero.width - FACE) / 2) + 1), top: 4 };
    const side = FACE - 2;
    const inside = blankPicture(side, side);
    for (let i = 0; i < side * side; i++) {
        const from = ((head.top + Math.floor(i / side)) * hero.width + head.left + (i % side)) * 4;
        inside.pixels.set(hero.pixels.subarray(from, from + 4), i * 4);
    }
    box(picture, { x: x + 1, y: y + 1, width: side, height: side }, COLOURS.pale);
    lay(picture, inside, { x: x + 1, y: y + 1 });
}

function enlarged({ width, height, pixels }: Picture): Picture {
    const out = blankPicture(width * TIMES, height * TIMES);
    for (let i = 0; i < out.width * out.height; i++) {
        const down = Math.floor(Math.floor(i / out.width) / TIMES);
        const from = down * width + Math.floor((i % out.width) / TIMES);
        out.pixels.set(pixels.subarray(from * 4, from * 4 + 4), i * 4);
    }
    return out;
}

export function onScreenPicture(maps: Maps): AssetOutput {
    const layers = maps.standing(GROUND.map, UNTOUCHED);
    const size = need(
        layers.find(layer => layer !== null),
        'the map has no ground',
    );
    const picture = cutPicture(
        paint(inkOf(maps, GROUND.map), layers, size),
        GROUND.frame,
        BLOCK_PX,
    );
    const figure = (kind: number): Picture =>
        need(spritePicture(maps.rom, kind), `kind ${kind} has no drawing`);
    lay(picture, figure(HERO), AT.hero);
    lay(picture, figure(RABITE), AT.foe);
    drawGauge(picture);
    write(picture, HP_WORDS, AT.hp);
    drawFace(picture, figure(HERO));
    write(picture, LED, AT.number);
    return {
        kind: 'image',
        id: ON_SCREEN_ICON,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...enlarged(picture),
    };
}
