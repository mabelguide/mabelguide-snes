import type { Cartridge } from '../console/rom.js';
import { channelOf, type Picture } from '../console/tiles.js';
import { MAPS, ROM } from './addresses.js';

/* The world as the game shows it in flight: one great sheet of small tiles, 512 each way. */

export const WORLD_TILES = 512;
export const WORLD_TILE_PX = 8;
export const WORLD_PX = WORLD_TILES * WORLD_TILE_PX;
/** One comes down on the map its square belongs to. */
export const SQUARE_PX = 256;
export const SQUARES = WORLD_PX / SQUARE_PX;

const TILE_KINDS = 256;
const TILE_BYTES = 32;
const DOTS = WORLD_TILE_PX * WORLD_TILE_PX;
const COLOURS_A_ROW = 15;
const LONG_RUN = 0xc0;
const BANK_BYTES = 0x10000;
const SQUARE_BYTES = 3;
const PART_BYTES = 24;
const PARTS_ACROSS = 4;
const SQUARES_A_PART = SQUARES / PARTS_ACROSS;

/** The number of a tile for each spot, row by row. */
export function worldTiles(rom: Cartridge): Uint8Array {
    const out = new Uint8Array(WORLD_TILES * WORLD_TILES);
    for (let row = 0; row < WORLD_TILES; row++) {
        const isNextBank = ((rom.byte(ROM.worldBanks + (row >> 3)) >> (row & 7)) & 1) !== 0;
        const bank = (ROM.worldRows & 0xff0000) + (isNextBank ? BANK_BYTES : 0);
        let at = bank | rom.word(ROM.worldRows + row * 2);
        for (let x = 0; x < WORLD_TILES;) {
            const code = rom.byte(at++);
            const many = code < LONG_RUN ? 1 : (code & 0x3f) + 1;
            const tile = code < LONG_RUN ? code : rom.byte(at++);
            const end = Math.min(x + many, WORLD_TILES);
            out.fill(tile, row * WORLD_TILES + x, row * WORLD_TILES + end);
            x = end;
        }
    }
    return out;
}

/** Each kind of tile as dots ready to lay down. */
function tilePictures(rom: Cartridge): Uint32Array[] {
    return Array.from({ length: TILE_KINDS }, (_, tile) => {
        const rows = rom.byte(ROM.worldTileRows + (tile >> 1));
        const row = (tile & 1) === 0 ? rows & 15 : rows >> 4;
        const bytes = rom.part(ROM.worldTiles + tile * TILE_BYTES, TILE_BYTES);
        const colours = Array.from({ length: COLOURS_A_ROW + 1 }, (_, colour) => {
            if (colour === 0) return 0xff000000;
            const word = rom.word(ROM.worldColours + (row * COLOURS_A_ROW + colour - 1) * 2);
            const [r, g, b] = [channelOf(word, 0), channelOf(word, 1), channelOf(word, 2)];
            return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
        });
        return Uint32Array.from({ length: DOTS }, (_, dot) => {
            const two = bytes[dot >> 1] ?? 0;
            return colours[(dot & 1) === 0 ? two & 15 : two >> 4] ?? 0;
        });
    });
}

export function paintWorld(rom: Cartridge, tiles: Uint8Array): Picture {
    const pictures = tilePictures(rom);
    const whole = new Uint32Array(WORLD_PX * WORLD_PX);
    for (const [i, tile] of tiles.entries()) {
        const picture = pictures[tile];
        if (!picture) continue;
        const at =
            Math.floor(i / WORLD_TILES) * WORLD_TILE_PX * WORLD_PX +
            (i % WORLD_TILES) * WORLD_TILE_PX;
        for (let line = 0; line < WORLD_TILE_PX; line++)
            whole.set(
                picture.subarray(line * WORLD_TILE_PX, (line + 1) * WORLD_TILE_PX),
                at + line * WORLD_PX,
            );
    }
    return { width: WORLD_PX, height: WORLD_PX, pixels: new Uint8Array(whole.buffer) };
}

/** The map one comes down on in each square, row by row. */
export function squareMaps(rom: Cartridge): number[] {
    return Array.from({ length: SQUARES * SQUARES }, (_, i) => {
        const [x, y] = [i % SQUARES, Math.floor(i / SQUARES)];
        const part = Math.floor(y / SQUARES_A_PART) * PARTS_ACROSS + Math.floor(x / SQUARES_A_PART);
        const square =
            part * SQUARES_A_PART * SQUARES_A_PART +
            (y % SQUARES_A_PART) * SQUARES_A_PART +
            (x % SQUARES_A_PART);
        return rom.word(ROM.worldMaps + square * SQUARE_BYTES) % MAPS;
    });
}

/** Whether one can come down on each tile of the world: in each sixteenth of it by its kind. */
export function canLand(rom: Cartridge, tiles: Uint8Array): boolean[] {
    const partTiles = WORLD_TILES / PARTS_ACROSS;
    return Array.from(tiles, (tile, i) => {
        const [x, y] = [i % WORLD_TILES, Math.floor(i / WORLD_TILES)];
        const part = Math.floor(y / partTiles) * PARTS_ACROSS + Math.floor(x / partTiles);
        if (tile >> 3 >= PART_BYTES) return false;
        const bits = rom.byte(ROM.noLanding + part * PART_BYTES + (tile >> 3));
        return ((bits >> (tile & 7)) & 1) === 0;
    });
}
