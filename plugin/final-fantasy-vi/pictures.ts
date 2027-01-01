import { extent, type AssetOutput } from '@mabelguide/sdk';
import { blankPicture, channelOf, TILE_PX, tilePixels } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { ALL_SIGNS, signPictureId } from './kinds.js';
import { ESPER_NAMES, EVERYBODY } from './names.js';
import type { Rom } from './rom.js';
import { ENCODING } from './paint.js';

/*
 * The game's own drawings of enemies, espers and faces, from the player's cartridge. An enemy or an
 * esper is a square of tiles of which only those its shape names are there, one after the other.
 */

const RECORD_BYTES = 5;
const FOES = 384;
const SHALLOW = 0x8000;
const SHALLOW_BYTES = 24;
const PICTURE = 0x7fff;
const PICTURE_UNIT = 8;
const IS_LARGE = 0x80;
const COLOURS = 0x3ff;
const COLOURS_BYTES = 16;
/* a shape's bits, a row at a time: 8 or 16 tiles each way */
const SMALL = { across: 8, bytes: 8 } as const;
const LARGE = { across: 16, bytes: 32 } as const;

type Picture = ReturnType<typeof blankPicture>;

/** The 64 colour numbers of a tile: two bit planes line by line, then a third alone or two more. */
export function readTile(tile: Uint8Array): Uint8Array {
    if (tile.length !== SHALLOW_BYTES) return tilePixels(tile, 0, 4);
    return tilePixels(tile, 0, 2).map(
        (low, i) => low | ((((tile[16 + (i >> 3)] ?? 0) >> (7 - (i & 7))) & 1) << 2),
    );
}

function drawTile(
    picture: Picture,
    tile: Uint8Array,
    at: readonly [number, number],
    colours: (n: number) => number,
): void {
    for (const [i, number] of readTile(tile).entries()) {
        if (number === 0) continue;
        const colour = colours(number);
        const pixel = ((at[1] + (i >> 3)) * picture.width + at[0] + (i & 7)) * 4;
        for (let c = 0; c < 3; c++)
            picture.pixels[pixel + c] = channelOf(colour, c);
        picture.pixels[pixel + 3] = 255;
    }
}

/** An enemy as it stands in a battle, or an esper: `n` counts the espers on from the enemies. */
function standing(rom: Rom, n: number): Picture | null {
    const record = ROM.pictures + n * RECORD_BYTES;
    const where = rom.word(record);
    /* one esper is never seen in a battle, and has no drawing */
    if (n >= FOES && where === 0) return null;
    const looks = (rom.byte(record + 2) << 8) | rom.byte(record + 3);
    const { across, bytes } = (looks >> 8) & IS_LARGE ? LARGE : SMALL;
    const shapes =
        (ROM.shapes & 0xff0000) | rom.word(ROM.shapes + (across === LARGE.across ? 2 : 0));
    const shape = rom.part(shapes + rom.byte(record + 4) * bytes, bytes);
    const tiles = Array.from({ length: across * across }, (_, i) => i).filter(
        i => ((shape[i >> 3] ?? 0) >> (7 - (i & 7))) & 1,
    );
    if (tiles.length === 0) return null;
    const columns = extent(
        tiles.map(i => i % across),
        'columns',
    );
    const rows = extent(
        tiles.map(i => Math.floor(i / across)),
        'rows',
    );
    const [left, top] = [columns.min, rows.min];
    const picture = blankPicture(
        (columns.max - left + 1) * TILE_PX,
        (rows.max - top + 1) * TILE_PX,
    );
    const start = ROM.foePictures + (where & PICTURE) * PICTURE_UNIT;
    const tileBytes = (where & SHALLOW) !== 0 ? SHALLOW_BYTES : 32;
    const palette = ROM.pictureColours + (looks & COLOURS) * COLOURS_BYTES;
    for (const [i, tile] of tiles.entries())
        drawTile(
            picture,
            rom.part(start + i * tileBytes, tileBytes),
            [((tile % across) - left) * TILE_PX, (Math.floor(tile / across) - top) * TILE_PX],
            colour => rom.word(palette + colour * 2),
        );
    /* one is part of the scenery it is fought in, and its own drawing is empty */
    return picture.pixels.some(value => value !== 0) ? picture : null;
}

export const hasPicture = (rom: Rom, foe: number): boolean => standing(rom, foe) !== null;

/* which of a face's 25 tiles goes where, left to right and down */
const FACE = [
    0, 1, 2, 3, 8, 16, 17, 18, 19, 9, 4, 5, 6, 7, 10, 20, 21, 22, 23, 11, 13, 14, 15, 24, 12,
];
const FACE_ACROSS = 5;
const FACE_BYTES = FACE.length * 32;

function faceOf(rom: Rom, face: number): Picture {
    const picture = blankPicture(FACE_ACROSS * TILE_PX, FACE_ACROSS * TILE_PX);
    for (const [i, tile] of FACE.entries())
        drawTile(
            picture,
            rom.part(ROM.faces + face * FACE_BYTES + tile * 32, 32),
            [(i % FACE_ACROSS) * TILE_PX, Math.floor(i / FACE_ACROSS) * TILE_PX],
            colour => rom.word(ROM.faceColours + face * 32 + colour * 2),
        );
    return picture;
}

export const foePictureId = (foe: number): string => `foe-${foe}`;
/** The same one as a mark on the Map. */
export const bossPictureId = (foe: number): string => `boss-${foe}`;
export const esperPictureId = (esper: number): string => `esper-${esper}`;
export const facePictureId = (face: number): string => `face-${face}`;

const output = (id: string, purpose: 'actor' | 'icon', picture: Picture): AssetOutput => ({
    kind: 'image',
    id,
    purpose,
    encoding: ENCODING,
    ...picture,
});

export const foePictures = (rom: Rom, first: number, count: number): AssetOutput[] =>
    Array.from({ length: count }, (_, i) => first + i).flatMap(foe => {
        const picture = standing(rom, foe);
        return picture ? [output(foePictureId(foe), 'actor', picture)] : [];
    });

/** Each pixel as a square of `times` by `times`. */
export function enlarged(small: Picture, times: number): Picture {
    const picture = blankPicture(small.width * times, small.height * times);
    for (let y = 0; y < picture.height; y++)
        for (let x = 0; x < picture.width; x++) {
            const from = (Math.floor(y / times) * small.width + Math.floor(x / times)) * 4;
            picture.pixels.set(small.pixels.subarray(from, from + 4), (y * picture.width + x) * 4);
        }
    return picture;
}

/* a letter of the menus in four greys, each of its lines two bytes; drawn larger, or it is a dot */
const LETTER_BYTES = 16;
const GREYS = [0, 0x39ce, 0x5ef7, 0x7fff] as const;
const TIMES = 4;

function signPicture(rom: Rom, sign: number): Picture {
    const letter = rom.part(ROM.letters + sign * LETTER_BYTES, LETTER_BYTES);
    const tile = new Uint8Array(24);
    tile.set(letter);
    const small = blankPicture(TILE_PX, TILE_PX);
    drawTile(small, tile, [0, 0], colour => GREYS[colour] ?? 0);
    return enlarged(small, TIMES);
}

const FACES = new Set([...EVERYBODY.values()].flatMap(({ face }) => face ?? []));

/** The faces of those who can be in the party, the espers, whom the story fights, and the little pictures of the kinds of things. */
export const iconsOf = (rom: Rom, bosses: readonly number[]): AssetOutput[] => [
    ...bosses.flatMap(foe => {
        const picture = standing(rom, foe);
        return picture ? [output(bossPictureId(foe), 'icon', picture)] : [];
    }),
    ...[...FACES].map(face => output(facePictureId(face), 'icon', faceOf(rom, face))),
    ...ESPER_NAMES.flatMap((_, esper) => {
        const picture = standing(rom, FOES + esper);
        return picture ? [output(esperPictureId(esper), 'icon', picture)] : [];
    }),
    ...ALL_SIGNS.map(sign => output(signPictureId(sign), 'icon', signPicture(rom, sign))),
];
