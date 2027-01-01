import type { AssetOutput } from '@mabelguide/sdk';
import { blankPicture, channelOf, TILE_PX, tilePixels } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { ON_SCREEN_ICON, SCREEN } from './on-screen.js';
import { ENCODING } from './paint.js';
import { enlarged } from './pictures.js';
import type { Rom } from './rom.js';

/*
 * The windows at the foot of the game's first fight, from the player's cartridge: its frames, its
 * letters and its names. Whoever is there is who the game starts with; their HP and bars are made up.
 */

/* an iPad has the room, and the letters are small */
const TIMES = 2;
const WINDOW_TILE_BYTES = 32;
const LETTER_BYTES = 16;
/* the letters' own codes start past those of the control marks */
const FIRST_LETTER = 0x80;
const FOE_NAME_BYTES = 10;
const PERSON_NAME_BYTES = 6;
/* the two soldiers and her, and whom they meet first in the streets */
const FULL_BAR = 32;
const PARTY = [
    { who: 'unknown', hp: 63, bar: FULL_BAR, isChosen: true },
    { who: 32, hp: 58, bar: 21, isChosen: false },
    { who: 33, hp: 44, bar: 11, isChosen: false },
] as const;
/* she has no name yet in that fight: the game writes six of these */
const QUESTION_MARK = 0xbf;
const FIRST_FOE = 0;

/* a frame's tiles come after the sixteen of its ground: two alike along each side */
const GROUND = 1;
const FRAME = { top: 16, left: 20, right: 21, bottom: 24 } as const;
const TILES_DOWN = SCREEN.height / TILE_PX;
const WINDOWS = [
    { left: 0, across: 13 },
    { left: 13, across: 19 },
] as const;

/* what the game does to the ground line by line: light at the top, nearly black at the foot */
const LIGHT = { top: 8, foot: -13 } as const;
const CHANNEL_MAX = 31;

/* where the words start, and how far one line is from the next */
const LINE = { first: 11, next: 12 } as const;
const COLUMN = { foe: 8, name: 112, hpEnds: 206, bar: 208 } as const;
const DIGIT_ZERO = 0xb4;
const BAR = { empty: 0xf0, full: 0xf8, leftEnd: 0xf9, rightEnd: 0xfa, tiles: 4 } as const;
/* dark, grey and white, as the game has its letters; yellow for whoever's turn it is */
const WHITE = [0, 0, 0x5294, 0x7fff] as const;
const YELLOW = [0, 0, 0x5294, 0x037f] as const;

/* and the bars’: what isn’t filled is grey while it fills, and dark blue once it is full */
const FILLING = [0, 0x4210, 0x5294, 0x7fff] as const;
const FULL = [0, 0x4000, 0x5294, 0x037f] as const;

type Picture = ReturnType<typeof blankPicture>;

function dot(picture: Picture, x: number, y: number, colour: number, light = 0): void {
    const at = (y * picture.width + x) * 4;
    for (let c = 0; c < 3; c++) {
        const shade = ((colour >> (5 * c)) & CHANNEL_MAX) + light;
        picture.pixels[at + c] = channelOf(Math.max(0, Math.min(CHANNEL_MAX, shade)), 0);
    }
    picture.pixels[at + 3] = 255;
}

const lightOf = (y: number): number =>
    Math.round(LIGHT.top + ((LIGHT.foot - LIGHT.top) * y) / (SCREEN.height - 1));

function frameTile(column: number, row: number, across: number): number {
    const isLeft = column === 0;
    const isRight = column === across - 1;
    if (row === 0) return FRAME.top + (isLeft ? 0 : isRight ? 3 : GROUND);
    if (row === TILES_DOWN - 1) return FRAME.bottom + (isLeft ? 0 : isRight ? 3 : GROUND);
    return isLeft ? FRAME.left : isRight ? FRAME.right : 0;
}

function drawWindows(rom: Rom, picture: Picture): void {
    for (const { left, across } of WINDOWS)
        for (let i = 0; i < across * TILES_DOWN; i++) {
            const [column, row] = [i % across, Math.floor(i / across)];
            const number = frameTile(column, row, across);
            const tile = tilePixels(
                rom.part(ROM.windows + number * WINDOW_TILE_BYTES, WINDOW_TILE_BYTES),
                0,
                4,
            );
            for (const [n, colour] of tile.entries()) {
                const y = row * TILE_PX + (n >> 3);
                const x = (left + column) * TILE_PX + (n & 7);
                dot(picture, x, y, rom.word(ROM.windowColours + colour * 2), lightOf(y));
            }
        }
}

function drawLetters(
    rom: Rom,
    picture: Picture,
    codes: readonly number[],
    [x, y]: readonly [number, number],
    colours: readonly number[] = WHITE,
): void {
    for (const [i, code] of codes.entries()) {
        const letter = tilePixels(rom.part(ROM.letters + code * LETTER_BYTES, LETTER_BYTES), 0, 2);
        for (const [n, colour] of letter.entries())
            if (colour !== 0) dot(picture, x + i * TILE_PX + (n & 7), y + (n >> 3), colours[colour] ?? 0);
    }
}

const nameAt = (rom: Rom, address: number, bytes: number): number[] =>
    [...rom.part(address, bytes)].filter(code => code >= FIRST_LETTER && code !== 0xff);

/** The bar: an end, four tiles that fill from the left, an eighth at a time, and an end. */
const barOf = (filled: number): number[] => [
    BAR.leftEnd,
    ...Array.from(
        { length: BAR.tiles },
        (_, i) => BAR.empty + Math.max(0, Math.min(BAR.full - BAR.empty, filled - i * TILE_PX)),
    ),
    BAR.rightEnd,
];

export function onScreenPicture(rom: Rom): AssetOutput {
    const picture = blankPicture(SCREEN.width, SCREEN.height);
    drawWindows(rom, picture);
    drawLetters(rom, picture, nameAt(rom, ROM.foeNames + FIRST_FOE * FOE_NAME_BYTES, FOE_NAME_BYTES), [
        COLUMN.foe,
        LINE.first,
    ]);
    for (const [i, { who, hp, bar, isChosen }] of PARTY.entries()) {
        const y = LINE.first + i * LINE.next;
        const colours = isChosen ? YELLOW : WHITE;
        const name =
            who === 'unknown'
                ? Array.from({ length: PERSON_NAME_BYTES }, () => QUESTION_MARK)
                : nameAt(rom, ROM.peopleNames + who * PERSON_NAME_BYTES, PERSON_NAME_BYTES);
        drawLetters(rom, picture, name, [COLUMN.name, y], colours);
        const digits = [...String(hp)].map(d => DIGIT_ZERO + Number(d));
        drawLetters(rom, picture, digits, [COLUMN.hpEnds - digits.length * TILE_PX, y]);
        drawLetters(rom, picture, barOf(bar), [COLUMN.bar, y], bar === FULL_BAR ? FULL : FILLING);
    }
    return { kind: 'image', id: ON_SCREEN_ICON, purpose: 'icon', encoding: ENCODING, ...enlarged(picture, TIMES) };
}
