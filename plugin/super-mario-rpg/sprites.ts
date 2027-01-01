/*! Derived from verdite-project/super-mario-rpg-disasm (MIT, Copyright (c) 2026 the tales-of-phantasia-disasm contributors) */
import { extent, guard } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX, tilePixels, type Picture } from '../console/tiles.js';
import { ROM } from './addresses.js';

/*
 * How somebody looks as they stand still: the first picture of their first movement, put together from
 * tiles as the field does. A picture is a grid of tiles, or squares of two by two laid anywhere.
 */

const SPRITE_BYTES = 4;
const COLOUR_ROW_BYTES = 30;
const TILE_BYTES = 32;
/* the sets of pictures begin in this bank, each at a multiple of 16 */
const PICTURES_BANK = 0xe80000;
const NONE = 0xffff;
const IS_GRID = 0x8000;
const GRIDS = [
    [3, 3],
    [3, 4],
    [4, 3],
    [4, 4],
] as const;
const WIDE = 1;
const COPY = 2;
const TURN_X = 1;
const TURN_Y = 2;
const COPY_BYTES = 5;
/* a part's four tiles, upper left first: the bit that says one is named */
const NAMED = [0x80, 0x40, 0x20, 0x10] as const;

interface Tile {
    readonly number: number;
    readonly x: number;
    readonly y: number;
    readonly turns: number;
}

const signed = (byte: number): number => (byte ^ 0x80) - 0x80;

function gridTiles(rom: Cartridge, from: number): Tile[] {
    const head = rom.byte(from);
    const [wide, high] = need(GRIDS[head & 3], 'a grid');
    /* a ninth bit for each, where one needs it */
    const hasNinth = (head & 8) !== 0;
    const ninth = hasNinth ? rom.word(from + 1) : 0;
    const at = from + (hasNinth ? 3 : 1);
    const turns = head >> 6;
    return Array.from({ length: wide * high }, (_, i) => {
        const column = i % wide;
        return {
            number: rom.byte(at + i) | (((ninth >> i) & 1) << 8),
            x: (turns & TURN_X ? wide - 1 - column : column) * TILE_PX,
            y: Math.floor(i / wide) * TILE_PX,
            turns,
        };
    });
}

/** One square of parts, and where the next begins. */
function squareAt(rom: Cartridge, from: number): { readonly tiles: Tile[]; readonly next: number } {
    const head = rom.byte(from);
    const [top, left] = [signed(rom.byte(from + 1)), signed(rom.byte(from + 2))];
    const turns = (head >> 2) & 3;
    const tiles: Tile[] = [];
    let at = from + 3;
    for (const [i, bit] of NAMED.entries()) {
        if ((head & bit) === 0) continue;
        tiles.push({
            number: head & WIDE ? rom.word(at) : rom.byte(at),
            x: left + ((i & 1) ^ (turns & TURN_X)) * TILE_PX,
            y: top + ((i >> 1) ^ (turns >> 1)) * TILE_PX,
            turns,
        });
        at += head & WIDE ? 2 : 1;
    }
    return { tiles, next: at };
}

/** `set` is where its poses begin: a part may be some squares of another picture once more. */
function partTiles(rom: Cartridge, set: number, from: number): Tile[] {
    const tiles: Tile[] = [];
    let at = from;
    for (let head = rom.byte(at); head !== 0; head = rom.byte(at)) {
        if ((head & 3) !== COPY) {
            const square = squareAt(rom, at);
            /* spread-ok: a square has four tiles */
            tiles.push(...square.tiles);
            at = square.next;
            continue;
        }
        const [down, right] = [signed(rom.byte(at + 1)), signed(rom.byte(at + 2))];
        let source = set + rom.word(at + 3);
        for (let i = 0; i < head >> 4; i++) {
            guard((rom.byte(source) & 3) !== COPY, 'a picture copies what is a copy itself');
            const square = squareAt(rom, source);
            for (const tile of square.tiles)
                tiles.push({ ...tile, x: tile.x + right, y: tile.y + down });
            source = square.next;
        }
        at += COPY_BYTES;
    }
    return tiles;
}

/** The tiles of how a sprite stands, or of another of its pictures, the front one first; none for one with no picture
 *  of its own. */
function tilesOf(rom: Cartridge, poses: number, other?: number): Tile[] {
    const set = rom.long(ROM.sprites.poses + poses * 3);
    const movement = rom.word(set + rom.word(set + 2));
    /* each step is how long, then which picture */
    const standing = movement === NONE || rom.byte(set + movement) === 0 ? 0 : rom.byte(set + movement + 1);
    const picture = other ?? standing;
    if (picture >= rom.byte(set + 7)) return [];
    const at = rom.word(set + rom.word(set + 4) + picture * 2);
    if (at === NONE) return [];
    return at & IS_GRID ? gridTiles(rom, set + (at & ~IS_GRID)) : partTiles(rom, set, set + at);
}

/** Cut to what is drawn of it, as it stands or in another of its pictures; null where that is nothing. */
export function spritePicture(rom: Cartridge, sprite: number, other?: number): Picture | null {
    const record = ROM.sprites.records + sprite * SPRITE_BYTES;
    const looks = rom.word(record);
    const poses = rom.word(record + 2);
    /* one the game never draws has an empty record, which would be a red cross */
    if ((looks & 0xfff) === 0 && poses === 0) return null;
    const pictures = ROM.sprites.pictures + (looks & 0x1ff) * SPRITE_BYTES;
    const where = rom.word(pictures);
    const tilesAt = PICTURES_BANK + ((where & 15) << 16) + (where & 0xfff0);
    const colours = (ROM.sprites.pictures & 0xff0000) + rom.word(pictures + 2) + ((looks >> 9) & 7) * COLOUR_ROW_BYTES;
    const drawn = new Map<string, { readonly x: number; readonly y: number; readonly colour: number }>();
    for (const { number, x, y, turns } of tilesOf(rom, poses, other)) {
        if (number === 0) continue;
        const pixels = tilePixels(rom.part(tilesAt + (number - 1) * TILE_BYTES, TILE_BYTES), 0, 4);
        for (const [i, colour] of pixels.entries()) {
            const spot = {
                x: x + ((i & 7) ^ (turns & TURN_X ? 7 : 0)),
                y: y + ((i >> 3) ^ (turns & TURN_Y ? 7 : 0)),
            };
            const key = `${spot.x}:${spot.y}`;
            /* the front one was there first */
            if (colour !== 0 && !drawn.has(key)) drawn.set(key, { ...spot, colour });
        }
    }
    const all = [...drawn.values()];
    if (all.length === 0) return null;
    const [across, down] = [extent(all.map(p => p.x), 'columns'), extent(all.map(p => p.y), 'rows')];
    const picture = blankPicture(across.max - across.min + 1, down.max - down.min + 1);
    for (const { x, y, colour } of all) {
        const value = rom.word(colours + (colour - 1) * 2);
        const at = ((y - down.min) * picture.width + x - across.min) * 4;
        picture.pixels.set([channelOf(value, 0), channelOf(value, 1), channelOf(value, 2), 255], at);
    }
    return picture;
}
