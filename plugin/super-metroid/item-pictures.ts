import type { AssetOutput } from '@mabelguide/sdk';
import { blankPicture, TILE_PX, tileDrawer, type TileSet } from '../console/tiles.js';
import { ITEM_ID_BYTES, PLACED, ROM } from './addresses.js';
import { IN_THE_GROUND, PICTURE_IDS } from './items.js';
import { readTileSet } from './room-tiles.js';
import type { Rom } from './rom.js';

/*
 * The things in Items, each as the game has it lying in the ground: from the player's cartridge.
 * Four kinds (energy and what she shoots) are blocks every room shares. The rest bring tiles of
 * their own, which the game's list for the item names.
 */

const TILES_A_BLOCK = 4;
const BLOCK_PX = TILE_PX * 2;
/* the item's own tiles: two pictures of four tiles, of which the first is taken */
const TILE_BYTES = 32;
const LOADS_TILES = 0x8764;
/* a run of one block, then the block */
const BLOCK_NUMBER = 0x3ff;
const COLOURS_AT = 10;
/* what comes before the first drawing in the list of an item that is a block */
const TO_FIRST_DRAWING = 14;
/* where the tiles are put to be drawn from: past every one the rooms use */
const FREE_TILE = 0x3f0;

/** The four tile words of an item of the `kind`, its own tiles put in place where it has any. */
function wordsOf(rom: Rom, kind: number, vram: Uint8Array, blocks: Uint16Array): number[] {
    const list = ROM.things | rom.word((ROM.things | (PLACED.firstItem + kind * ITEM_ID_BYTES)) + 2);
    if (rom.word(list) !== LOADS_TILES) {
        const drawing = ROM.things | rom.word(list + TO_FIRST_DRAWING);
        const block = (rom.word(drawing + 2) & BLOCK_NUMBER) * TILES_A_BLOCK;
        return [...blocks.subarray(block, block + TILES_A_BLOCK)];
    }
    const tiles = rom.part(ROM.itemTiles | rom.word(list + 2), TILES_A_BLOCK * TILE_BYTES);
    vram.set(tiles, FREE_TILE * TILE_BYTES);
    return Array.from(
        { length: TILES_A_BLOCK },
        (_, i) => (FREE_TILE + i) | (rom.byte(list + 4 + i) << COLOURS_AT),
    );
}

export function itemPictures(rom: Rom): AssetOutput[] {
    /* any room's set will do: these colours are the same in all */
    const { vram, blocks, colours } = readTileSet(rom, 0, 0);
    const set: TileSet = { vram, base: 0, colours: new Uint8Array(colours.buffer) };
    return IN_THE_GROUND.map((name, kind): AssetOutput => {
        const words = wordsOf(rom, kind, vram, blocks);
        const picture = blankPicture(BLOCK_PX, BLOCK_PX);
        /* each its own: the tiles in place are the last item's */
        const draw = tileDrawer(set, picture);
        words.forEach((word, i) => draw(word, (i & 1) * TILE_PX, (i >> 1) * TILE_PX));
        return {
            kind: 'image',
            id: PICTURE_IDS.get(name) ?? name,
            purpose: 'icon',
            encoding: { format: 'webp', lossless: true },
            ...picture,
        };
    });
}
