/*! Derived from Ch1nguya/SecretOfMana_tools (MIT, Copyright (c) 2026 Ch1ngu) */
import { extent, guard } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';

/*
 * How somebody looks as they stand and face us: the first frame of their first movement, put together
 * from squares of four tiles as the field does. Enemies and people only: a boss is put together by
 * code of its own.
 */

const KIND_BYTES = 16;
const FIRST_PERSON = 128;
const FIRST_BOSS = 87;
const COLOUR_ROW_BYTES = 30;
const TILE_BYTES = 32;
const TILES_A_PIECE = 4;
const PIECE_PX = TILE_PX * 2;
/* the heroes' doubles, a snowman who is nobody and what a chest is made of: they have no frames here */
const WITHOUT: ReadonlySet<number> = new Set([32, 46, 63, 86]);

/* within a kind's record */
const OF_KIND = { tiles: 0, pieces: 2, movements: 5, frames: 11 } as const;
/* up, down, to the side: three for each movement */
const FACING_US = 1;
/* the one whose standing frame is empty rises out of the ground first */
const MOVES_FIRST: ReadonlyMap<number, number> = new Map([[50, 6]]);

/* a movement is a list of frames with orders in between, each so many bytes long */
const IS_ORDER = 0x80;
const CALL = 0xf1;
const RETURN = 0xff;
const MOST_ORDERS = 64;
const orderBytes = (order: number): number => {
    if (order < 0xb0) return 1;
    if (order < 0xf0) return 2;
    if (order < 0xf8) return 3;
    return order < 0xfb ? 4 : 1;
};

const signed = (byte: number): number => ((byte & 0x7f) ^ 0x40) - 0x40;

/** The first frame a movement shows, by its number in the kind's list. */
function firstFrame(rom: Cartridge, movement: number): number {
    const bank = ROM.movementsOf & 0xff0000;
    let at = movement;
    for (let i = 0; i < MOST_ORDERS; i++) {
        const order = rom.byte(bank | at);
        if (order < IS_ORDER) return rom.byte(bank | (at + 1));
        guard(order !== RETURN, 'a movement shows nothing');
        at = order === CALL ? rom.word(bank | (at + 1)) : at + orderBytes(order);
    }
    throw new Error('a movement never shows anything');
}

interface Piece {
    readonly x: number;
    readonly y: number;
    readonly isTurned: boolean;
    /** where its four tiles are, from the kind's first */
    readonly tiles: readonly number[];
}

/** The pieces of a formation, the front one first. */
function piecesAt(rom: Cartridge, from: number): Piece[] {
    const count = rom.byte(from) & 15 || 1;
    let at = from + 1;
    const tiles: number[] = [];
    while (tiles.length < count * TILES_A_PIECE) {
        const word = rom.word(at);
        at += 2;
        const start = (word & 0x3ff0) << 1;
        /* one tile, or a run of the same or of one after the other */
        const many = word & 0x8000 ? (word & 15) + 1 : 1;
        const step = word & 0x4000 ? TILE_BYTES : 0;
        for (let i = 0; i < many; i++) tiles.push(start + i * step);
    }
    return Array.from({ length: count }, (_, i) => {
        const [y, x] = [rom.byte(at + i * 2), rom.byte(at + i * 2 + 1)];
        return {
            x: signed(x),
            y: signed(y),
            isTurned: (x & 0x80) !== 0,
            tiles: tiles.slice(i * TILES_A_PIECE, (i + 1) * TILES_A_PIECE),
        };
    });
}

const recordOf = (kind: number): number => ROM.kinds + kind * KIND_BYTES;

function standingPieces(rom: Cartridge, kind: number): Piece[] {
    const record = recordOf(kind);
    const isPerson = kind >= FIRST_PERSON;
    const bank = ROM.movementsOf & 0xff0000;
    const movement = (MOVES_FIRST.get(kind) ?? 0) * 3 + FACING_US;
    const movements = bank | rom.word(record + OF_KIND.movements);
    const frame = firstFrame(rom, rom.word(movements + movement * 2));
    const frames = rom.word(isPerson ? ROM.peopleFrames : record + OF_KIND.frames);
    /* which formation, and whether the whole of it is turned over */
    const looks = rom.word((bank | frames) + frame * 2);
    const formations = (isPerson ? ROM.peopleFormations : ROM.foeFormations) & 0xff0000;
    const list = rom.word(record + OF_KIND.pieces);
    const pieces = piecesAt(rom, formations | rom.word((formations | list) + (looks >> 8) * 2));
    const isTurned = (looks & 0x40) !== 0;
    return pieces.map(piece =>
        isTurned ? { ...piece, x: -(piece.x + PIECE_PX), isTurned: !piece.isTurned } : piece,
    );
}

/** Cut to what is drawn of it; null for a boss, and for whoever has no frames of their own. */
export function spritePicture(rom: Cartridge, kind: number): Picture | null {
    const isBoss = kind >= FIRST_BOSS && kind < FIRST_PERSON;
    if (isBoss || WITHOUT.has(kind)) return null;
    const where = rom.word(recordOf(kind) + OF_KIND.tiles);
    const tilesAt = ROM.kindTiles + (((where >> 10) & 7) << 16) + ((where & 0x3ff) << 6);
    const drawn = new Map<string, { x: number; y: number; colour: number }>();
    for (const { x, y, isTurned, tiles } of standingPieces(rom, kind))
        for (const [tile, from] of tiles.entries()) {
            const pixels = tilePixels(rom.part(tilesAt + from, TILE_BYTES), 0, 4);
            for (const [i, colour] of pixels.entries()) {
                const across = (tile & 1) * TILE_PX + (i & 7);
                const spot = {
                    x: x + (isTurned ? PIECE_PX - 1 - across : across),
                    y: y + (tile >> 1) * TILE_PX + (i >> 3),
                };
                const key = `${spot.x}:${spot.y}`;
                /* the front one was there first */
                if (colour !== 0 && !drawn.has(key)) drawn.set(key, { ...spot, colour });
            }
        }
    const all = [...drawn.values()];
    need(all[0], `kind ${kind} shows nothing`);
    const across = extent(
        all.map(p => p.x),
        'columns',
    );
    const down = extent(
        all.map(p => p.y),
        'rows',
    );
    const picture = blankPicture(across.max - across.min + 1, down.max - down.min + 1);
    for (const { x, y, colour } of all) {
        const value = rom.word(ROM.kindColours + kind * COLOUR_ROW_BYTES + (colour - 1) * 2);
        const at = ((y - down.min) * picture.width + x - across.min) * 4;
        picture.pixels.set(
            [channelOf(value, 0), channelOf(value, 1), channelOf(value, 2), 255],
            at,
        );
    }
    return picture;
}
