import type { AssetOutput } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX, tileDrawer, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { drawFoe } from './foe-pictures.js';
import { foeRecord } from './foe-table.js';
import { ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { unpack } from './unpack.js';

/*
 * A fight as the game draws it, for Ref's On screen page, from the player's cartridge: one enemy,
 * the list of what to do, and one box with HP and PP. What is behind a fight is left out. Who is in
 * it and how they are is made up: enough to show each part.
 */

/* an enemy of the first town */
const FOE = 55;
const FOE_MIDDLE = { x: 128, y: 104 } as const;
const HP = 30;
const PP = 10;
const WHO = 'Ness';

const RGBA = 4;
const COLOURS = { groups: 8, each: 4 } as const;
/* of a group's four colours: the letters, and what is behind them */
const INK = 1;
const PAPER = 3;

/* words of a tilemap: a tile, its colours, and whether it is turned */
const TURNED = { across: 0x4000, down: 0x8000 } as const;
const MENU_FRAME = { corner: 0x3c10, top: 0x3c11, side: 0x3c12 } as const;
const BOX_FRAME = { corner: 0x2404, top: 0x2405, side: 0x2406 } as const;
type Frame = Record<keyof typeof MENU_FRAME, number>;
/** the two halves, upper and lower, of the letters HP or PP and the plain piece after them */
const LABEL = {
    hp: [
        [0x3008, 0x3009],
        [0x3018, 0x3019],
    ],
    pp: [
        [0x300a, 0x3009],
        [0x301a, 0x3019],
    ],
} as const;
const DIGITS = { words: 0x2600, blank: 10, across: 4, lower: 0x10 } as const;
const PLACES = 3;

export interface Rect {
    readonly left: number;
    readonly top: number;
    readonly across: number;
    readonly down: number;
}
/* in tiles; the box stands where the game puts it for somebody alone whose turn it is */
const MENU: Rect = { left: 1, top: 1, across: 21, down: 6 };
export const BOX: Rect = { left: 13, top: 18, across: 7, down: 8 };
const MENU_WORDS = [
    { word: 'Bash', x: 18, y: 16 },
    { word: 'Goods', x: 66, y: 16 },
    { word: 'Auto Fight', x: 106, y: 16 },
    { word: 'PSI', x: 18, y: 32 },
    { word: 'Defend', x: 66, y: 32 },
    { word: 'Run Away', x: 106, y: 32 },
] as const;

/* the game's letters: one bit to a pixel, 16 lines, the left half before the right; a 0 is ink */
const LETTER = { first: 32, bytes: 32, lines: 16, gap: 1 } as const;

type Put = (word: number, column: number, row: number) => void;

function drawFrame(put: Put, { left, top, across, down }: Rect, frame: Frame): void {
    for (const [row, turn] of [
        [top, 0],
        [top + down - 1, TURNED.down],
    ] as const) {
        put(frame.corner | turn, left, row);
        for (let i = 1; i < across - 1; i++) put(frame.top | turn, left + i, row);
        put(frame.corner | turn | TURNED.across, left + across - 1, row);
    }
    for (let i = 1; i < down - 1; i++) {
        put(frame.side, left, top + i);
        put(frame.side | TURNED.across, left + across - 1, top + i);
    }
}

const DIGITS_A_ROW = 4;
const digitWord = (digit: number): number =>
    DIGITS.words +
    (digit % DIGITS_A_ROW) * DIGITS.across +
    Math.floor(digit / DIGITS_A_ROW) * 2 * DIGITS.lower;

/** The words of one line of the box, its upper half and its lower: HP or PP, and a number of three places. */
export function meterWords(kind: keyof typeof LABEL, value: number): readonly [number[], number[]] {
    const digits = [...String(value).padStart(PLACES)].map(d =>
        digitWord(d === ' ' ? DIGITS.blank : Number(d)),
    );
    const [upper, lower] = LABEL[kind];
    return [
        [...upper, ...digits],
        [...lower, ...digits.map(word => word + DIGITS.lower)],
    ];
}

function paint(into: Picture, x: number, y: number, colour: Uint8Array): void {
    into.pixels.set(colour, (y * into.width + x) * RGBA);
}

function letterDrawer(rom: Cartridge, into: Picture, ink: Uint8Array) {
    const [widths, shapes] = [rom.long(ROM.letters), rom.long(ROM.letters + 4)];
    return (words: string, left: number, top: number): void => {
        let x = left;
        for (const letter of words) {
            const number = letter.charCodeAt(0) - LETTER.first;
            const width = rom.byte(widths + number);
            for (let i = 0; i < width * LETTER.lines; i++) {
                const [column, line] = [i % width, Math.floor(i / width)];
                const half = (column >> 3) * LETTER.lines;
                const bits = rom.byte(shapes + number * LETTER.bytes + half + line);
                if (((bits >> (7 - (column & 7))) & 1) === 0) paint(into, x + column, top + line, ink);
            }
            x += width + LETTER.gap;
        }
    };
}

/** The colours a window is drawn in: eight groups of four, RGBA. */
function windowColours(rom: Cartridge): Uint8Array {
    const out = new Uint8Array(COLOURS.groups * COLOURS.each * RGBA);
    for (let i = 0; i < COLOURS.groups * COLOURS.each; i++) {
        const colour = rom.word(ROM.windowColours + i * 2);
        out.set([channelOf(colour, 0), channelOf(colour, 1), channelOf(colour, 2), 255], i * RGBA);
    }
    return out;
}

/* the game puts the second part of its tiles, the digits first, further on */
const SECOND_PART = { from: 0x1000, at: 0x2000 } as const;
function windowTiles(rom: Cartridge): Uint8Array {
    const tiles = unpack(rom, ROM.windowTiles);
    const second = tiles.subarray(SECOND_PART.from);
    const out = new Uint8Array(SECOND_PART.at + second.length);
    out.set(tiles.subarray(0, SECOND_PART.from));
    out.set(second, SECOND_PART.at);
    return out;
}

function drawOver(into: Picture, over: Picture, left: number, top: number): void {
    for (let i = 0; i < over.width * over.height; i++) {
        const colour = over.pixels.subarray(i * RGBA, (i + 1) * RGBA);
        if (colour[3]) paint(into, left + (i % over.width), top + Math.floor(i / over.width), colour);
    }
}

export function onScreenPicture(rom: Cartridge): AssetOutput {
    const picture = blankPicture(SCREEN.width, SCREEN.height);
    const colours = windowColours(rom);
    const colour = (i: number): Uint8Array => colours.subarray(i * RGBA, (i + 1) * RGBA);
    const fill = ({ left, top, across, down }: Rect, with_: Uint8Array): void => {
        for (let y = top * TILE_PX; y < (top + down) * TILE_PX; y++)
            for (let x = left * TILE_PX; x < (left + across) * TILE_PX; x++)
                paint(picture, x, y, with_);
    };
    const within = ({ left, top, across, down }: Rect): Rect => ({
        left: left + 1,
        top: top + 1,
        across: across - 2,
        down: down - 2,
    });
    fill({ left: 0, top: 0, across: 32, down: 28 }, Uint8Array.of(0, 0, 0, 255));
    const foe = need(drawFoe(rom, foeRecord(rom, FOE)), 'the enemy has no picture');
    drawOver(picture, foe, FOE_MIDDLE.x - foe.width / 2, FOE_MIDDLE.y - foe.height / 2);

    const draw = tileDrawer({ vram: windowTiles(rom), base: 0, colours, depth: 2 }, picture);
    const put: Put = (word, column, row) => draw(word, column * TILE_PX, row * TILE_PX);
    const write = letterDrawer(rom, picture, colour(INK));
    for (const [rect, frame] of [
        [MENU, MENU_FRAME],
        [BOX, BOX_FRAME],
    ] as const) {
        fill(within(rect), colour(PAPER));
        drawFrame(put, rect, frame);
    }
    for (const { word, x, y } of MENU_WORDS) write(word, x, y);
    write(WHO, (BOX.left + 1) * TILE_PX + 2, (BOX.top + 1) * TILE_PX);
    [...meterWords('hp', HP), ...meterWords('pp', PP)].forEach((words, line) => {
        words.forEach((word, i) => {
            put(word, BOX.left + 1 + i, BOX.top + 3 + line);
        });
    });
    return {
        kind: 'image',
        id: ON_SCREEN_ICON,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...picture,
    };
}
