import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { stageOf, unpackPairs, type Stage } from './boss-stage.js';
import { Dots } from './dots.js';

/*
 * How a boss looks as he stands: a picture of one of his movements, and of what goes with him, put where his own code
 * puts it. How a movement and a picture are written is from jeff-strutb/secretofmana (CC0-1.0); the code is ours.
 */

interface Part {
    /** a movement, by the game's number */
    readonly movement: number;
    /** which of its pictures: the first if none is said */
    readonly picture?: number;
    /** from where he stands, in dots */
    readonly x?: number;
    readonly y?: number;
    readonly isTurned?: true;
}

interface Look {
    /** the front one first */
    readonly parts: readonly Part[];
    /** whose tiles and colours they are, where they aren't his own */
    readonly of?: number;
    /** the ground layer turns while he is there, and its squares are written shorter */
    readonly isTurning?: true;
    /** he is wider than any card: only so many dots either side of his middle */
    readonly half?: number;
}

const one = (movement: number): Look => ({ parts: [{ movement }] });
const ANT = one(0x0a);
const BULL = one(0x56);
const TIGER = one(0x8e);
const GIANT = one(0xb8);
const RIDER = one(0xfd);
const VAMPIRE = one(0xce);
const PLANT = one(0x76);
const ARMS = one(0x18);
const KILROY = one(0x1f);
const VIPER = one(0x134);
const SLIME: Look = { ...one(0x10f), isTurning: true };
const BIRD: Look = {
    parts: [
        { movement: 0x14a, x: -10, y: 12 },
        { movement: 0x143 },
        { movement: 0x14a, x: 6, y: 8 },
    ],
};
/* his own height is 96, his tail hangs 56 lower, and his body is drawn half as high as he flies */
const DRAGON: Look = {
    parts: [
        { movement: 0x153, y: -96 },
        { movement: 0x157, x: 8, y: -40 },
        { movement: 0x15a, y: -48 },
    ],
};
const EYE = { across: 64, down: 16 } as const;
const PUPIL = { across: 24, down: 18 } as const;
const eye = (of: number): Look => ({
    of,
    parts: [
        { movement: 0x11c, x: PUPIL.across, y: PUPIL.down },
        { movement: 0x11a, picture: 1 },
    ],
});
const WALL: Look = {
    half: 96,
    parts: [
        { movement: 0x120 },
        { movement: 0x11c, x: PUPIL.across - EYE.across, y: EYE.down + PUPIL.down },
        { movement: 0x11c, x: EYE.across - PUPIL.across, y: EYE.down + PUPIL.down },
        { movement: 0x11a, picture: 1, x: -EYE.across, y: EYE.down },
        { movement: 0x11a, picture: 1, x: EYE.across, y: EYE.down, isTurned: true },
        { movement: 0x132 },
        { movement: 0x12c },
    ],
};

/** By kind: every boss, and what comes into a fight with one. */
const LOOKS: ReadonlyMap<number, Look> = new Map([
    ...[87, 99].map(kind => [kind, ANT] as const),
    ...[88, 97].map(kind => [kind, WALL] as const),
    ...[89, 104].map(kind => [kind, PLANT] as const),
    ...[90, 102].map(kind => [kind, BULL] as const),
    ...[91, 107].map(kind => [kind, TIGER] as const),
    ...[92, 109].map(kind => [kind, ARMS] as const),
    ...[93, 118].map(kind => [kind, BIRD] as const),
    ...[94, 116, 125].map(kind => [kind, GIANT] as const),
    ...[96, 100, 114].map(kind => [kind, RIDER] as const),
    ...[98, 120].map(kind => [kind, VAMPIRE] as const),
    ...[101, 112].map(kind => [kind, KILROY] as const),
    ...[105, 123].map(kind => [kind, VIPER] as const),
    ...[106, 124].map(kind => [kind, SLIME] as const),
    ...[115, 117, 119].map(kind => [kind, DRAGON] as const),
    [95, one(0x9f)],
    [103, one(0x78)],
    [108, eye(88)],
    [
        110,
        {
            parts: [
                { movement: 0x87, y: -40 },
                { movement: 0x87, y: -40, isTurned: true },
                { movement: 0x80 },
            ],
        },
    ],
    [111, one(0xc1)],
    [113, one(0x9c)],
    [121, { parts: [{ movement: 0xe8 }, { movement: 0xfa }] }],
    [122, one(0x9f)],
    [126, eye(97)],
    [127, { ...one(0x110), isTurning: true }],
]);

const WORD = 2;
/* an odd byte is an order, with so many bytes behind it where there are any; an even one begins a picture's address */
const ORDER_BYTES = new Map<number, number>([
    ...[0x19, 0x1d].map(order => [order, 1] as const),
    ...[0x0d, 0x11, 0x15, 0x17, 0x1f, 0x21, 0x2d, 0x2f, 0x31].map(order => [order, 2] as const),
    [0x23, 3],
    ...[0x13, 0x25].map(order => [order, 4] as const),
    [0x33, 6],
]);
const IN_BANK = 0x19;
const MOVED_BY = 0x31;
const FIRST_BANK = 0xca;
const PICTURE_BYTES = 3;
const MOST_ORDERS = 64;
const NO_TIME = 0;

const signedByte = (byte: number): number => (byte ^ 0x80) - 0x80;
const signedWord = (word: number): number => (word ^ 0x8000) - 0x8000;

interface Shown {
    readonly at: number;
    readonly x: number;
    readonly y: number;
}

/** The pictures of a movement, one after the other. */
function shownIn(rom: Cartridge, movement: number, which: number): Shown {
    let at = ROM.bossLists | rom.word(ROM.bossMovements + movement * WORD);
    let bank = FIRST_BANK;
    let [x, y] = [0, 0];
    let passed = 0;
    for (let i = 0; i < MOST_ORDERS; i++) {
        const order = rom.byte(at);
        if ((order & 1) === 0) {
            if (passed === which) return { at: (bank << 16) | rom.word(at), x, y };
            guard(
                rom.byte(at + 2) !== NO_TIME,
                () => `movement ${movement} has no picture ${which}`,
            );
            passed++;
            at += PICTURE_BYTES;
            continue;
        }
        if (order === IN_BANK) bank = rom.byte(at + 1);
        if (order === MOVED_BY)
            [x, y] = [signedByte(rom.byte(at + 1)), signedByte(rom.byte(at + 2))];
        at += 1 + (ORDER_BYTES.get(order) ?? 0);
    }
    throw new Error(`movement ${movement} never shows anything`);
}

const IS_LAYER = 0x8000;
const TILE_BYTES = 32;
const TILES_A_ROW = 16;
const PIECE_BYTES = 4;
const CHIP_TILES_AT = 0xc000;
const STORE = { first: 0x2000, second: 0x4000, tiles: 0x100 } as const;
const FIRST_SPRITE_SET = 8;
const IS_LARGE = 0x2000;
const TURNED = { across: 0x4000, down: 0x8000 } as const;

/** Squares of tiles set out one by one, the front one first. */
function drawSprites(rom: Cartridge, stage: Stage, { at, x, y }: Shown, dots: Dots): void {
    const isStored =
        stage.describedAt !== undefined && (rom.word(stage.describedAt) & IS_LAYER) !== 0;
    const count = rom.word(at) & 0xff;
    for (let i = 0; i < count; i++) {
        const piece = at + WORD + i * PIECE_BYTES;
        const word = rom.word(piece + 2);
        const size = !isStored && (word & IS_LARGE) !== 0 ? 4 : 2;
        const last = size * TILE_PX - 1;
        const set = FIRST_SPRITE_SET + ((word >> 9) & 7);
        for (let n = 0; n < size * size; n++) {
            const [across, down] = [n % size, Math.floor(n / size)];
            const tile = (word & 0x1ff) + across + down * TILES_A_ROW;
            const half = tile < STORE.tiles ? STORE.first : STORE.second;
            const pixels = isStored
                ? tilePixels(stage.store, half + tile * TILE_BYTES, 4)
                : tilePixels(stage.chip, CHIP_TILES_AT + tile * TILE_BYTES, 4);
            for (const [dot, colour] of pixels.entries()) {
                const right = across * TILE_PX + (dot & 7);
                const below = down * TILE_PX + (dot >> 3);
                dots.add(
                    x + signedByte(rom.byte(piece)) + (word & TURNED.across ? last - right : right),
                    y +
                        signedByte(rom.byte(piece + 1)) +
                        (word & TURNED.down ? last - below : below),
                    set * 16 + colour,
                );
            }
        }
    }
}

const LAYER_HEAD = 6;
const PATCH_BYTES = 6;
const PLAIN = 0;

/** Patches of the ground layer that he is drawn on: the last laid lies on top. */
function drawLayer(
    rom: Cartridge,
    { stage, isTurning }: { stage: Stage; isTurning: boolean },
    { at }: Shown,
    dots: Dots,
): void {
    const count = rom.word(at) & 0xff;
    const [left, top] = [signedWord(rom.word(at + 2)), signedWord(rom.word(at + 4))];
    for (let i = count - 1; i >= 0; i--) {
        const patch = at + LAYER_HEAD + i * PATCH_BYTES;
        const [column, row, across, down] = [0, 1, 2, 3].map(n => rom.byte(patch + n));
        guard(
            column !== undefined && row !== undefined && across !== undefined && down !== undefined,
            'a byte is missing',
        );
        const from = ROM.bossLists | rom.word(patch + 4);
        const size = across * down * (isTurning ? 1 : WORD);
        const byteAt = (n: number): number => rom.byte(from + 1 + n);
        const squares =
            rom.byte(from) === PLAIN ? rom.part(from + 1, size) : unpackPairs(byteAt, size);
        for (let n = 0; n < across * down; n++) {
            const x = left + (column + (n % across)) * TILE_PX;
            const y = top + (row + Math.floor(n / across)) * TILE_PX;
            const word = isTurning
                ? (squares[n] ?? 0)
                : (squares[n * 2] ?? 0) | ((squares[n * 2 + 1] ?? 0) << 8);
            drawSquare(stage, { word, isTurning }, { x, y }, dots);
        }
    }
}

/** One square of the layer: of 256 colours while it turns, and of sixteen else. */
function drawSquare(
    { chip }: Stage,
    { word, isTurning }: { word: number; isTurning: boolean },
    { x, y }: { x: number; y: number },
    dots: Dots,
): void {
    const DOTS = TILE_PX * TILE_PX;
    const pixels = isTurning ? undefined : tilePixels(chip, (word & 0x3ff) * TILE_BYTES, 4);
    const turn = (word & TURNED.across ? 7 : 0) | (word & TURNED.down ? 56 : 0);
    for (let dot = 0; dot < DOTS; dot++) {
        const colour = pixels
            ? ((word >> 10) & 7) * 16 + (pixels[dot ^ turn] ?? 0)
            : (chip[(word * DOTS + dot) * WORD + 1] ?? 0);
        dots.add(x + (dot & 7), y + (dot >> 3), colour);
    }
}

/** Cut to what is drawn of him, or undefined for a kind that is none of them. */
export function bossPicture(rom: Cartridge, kind: number): Picture | undefined {
    const look = LOOKS.get(kind);
    if (!look) return undefined;
    const stage = stageOf(rom, look.of ?? kind);
    const all = new Dots();
    for (const part of look.parts) {
        const shown = shownIn(rom, part.movement, part.picture ?? 0);
        const drawn = new Dots();
        if (rom.word(shown.at) & IS_LAYER)
            drawLayer(rom, { stage, isTurning: look.isTurning === true }, shown, drawn);
        else drawSprites(rom, stage, shown, drawn);
        for (const { x, y, colour } of drawn.all()) {
            const right = part.isTurned ? -1 - x : x;
            all.add((part.x ?? 0) + right, (part.y ?? 0) + y, colour);
        }
    }
    const { half = Infinity } = look;
    return all.picture(`kind ${kind}`, {
        isKept: ({ x }) => x >= -half && x < half,
        colourOf: colour => {
            const value = stage.colours[colour] ?? 0;
            return [channelOf(value, 0), channelOf(value, 1), channelOf(value, 2)];
        },
    });
}
