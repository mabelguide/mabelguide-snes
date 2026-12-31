import { guard } from '@mabelguide/sdk';
import { Cartridge, hirom } from '../console/rom.js';
import { ROM } from './addresses.js';
import { BLOCKS_ACROSS, BLOCKS_DOWN, SECTOR, SECTORS_ACROSS } from './sheet.js';

/*
 * The world is one sheet: towns, roads, caves and every room of every house, each at a place of its
 * own. It is laid with blocks of 32 by 32, and what a block looks like depends on its sector.
 */

/** What a sector is drawn with, and what kind of place it is. */
export interface Sector {
    /** one of 32 sets of tiles, and one of its sets of colours */
    readonly tiles: number;
    readonly colours: number;
    /** the game's own word for it: indoors or out, and which town */
    readonly kind: number;
}

export class World {
    readonly rom: Cartridge;
    private readonly blocks: Uint16Array;

    constructor(bytes: Uint8Array) {
        this.rom = new Cartridge(bytes, hirom);
        this.blocks = readBlocks(this.rom);
    }

    /** The number of the block at a place, in blocks. */
    block(x: number, y: number): number {
        const block = this.blocks[y * BLOCKS_ACROSS + x];
        guard(block !== undefined && x >= 0 && x < BLOCKS_ACROSS, () => `no block at ${x},${y}`);
        return block;
    }

    /** The sector a block is in. */
    sector(x: number, y: number): Sector {
        const n = Math.floor(y / SECTOR.down) * SECTORS_ACROSS + Math.floor(x / SECTOR.across);
        const byte = this.rom.byte(ROM.sectorTiles + n);
        return {
            tiles: byte >> 3,
            colours: byte & 7,
            kind: this.rom.word(ROM.sectorKinds + n * 2),
        };
    }
}

function readBlocks(rom: Cartridge): Uint16Array {
    const out = new Uint16Array(BLOCKS_ACROSS * BLOCKS_DOWN);
    for (let y = 0; y < BLOCKS_DOWN; y++) {
        const list = rom.long(ROM.rows + (y & 7) * 4);
        const row = (y >> 3) * BLOCKS_ACROSS;
        const more = ROM.highBits[(y >> 2) & 1 ? 1 : 0];
        for (let x = 0; x < BLOCKS_ACROSS; x++) {
            const high = (rom.byte(more + row + x) >> (2 * (y & 3))) & 3;
            out[y * BLOCKS_ACROSS + x] = rom.byte(list + row + x) | (high << 8);
        }
    }
    return out;
}
