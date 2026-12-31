import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import type { Drawings } from './drawings.js';
import type { World } from './world.js';

/* What the game says of each tile of the world: whether one can walk there, and what it does. */

/** a block is four of these across and four down */
export const TILES_ACROSS = 4;
const TILES = TILES_ACROSS * TILES_ACROSS;
const LIST_BANK = 0xd80000;
/* a wall, and what else nobody walks through */
const STOPS_HIM = 0xc0;
/* a door, a ladder, a stair: he sets something off by walking there, in a wall or not */
const LEADS = 0x10;
/* he wades or swims */
const WET = 0x08;

export type Ground = 'wall' | 'ground' | 'water' | 'door';

export class Behaviours {
    constructor(
        private readonly rom: Cartridge,
        private readonly world: World,
        private readonly drawings: Drawings,
    ) {}

    /** The tiles of a block, a row at a time, by the block's place on the sheet. */
    block(x: number, y: number): Ground[] {
        const set = this.drawings.setOf(this.world.sector(x, y).tiles);
        const list = this.rom.long(ROM.behaviours + set * 4);
        const at = LIST_BANK | this.rom.word(list + this.world.block(x, y) * 2);
        return Array.from({ length: TILES }, (_, i) => {
            const says = this.rom.byte(at + i);
            if ((says & LEADS) !== 0) return 'door';
            if ((says & STOPS_HIM) !== 0) return 'wall';
            return (says & WET) !== 0 ? 'water' : 'ground';
        });
    }

    canWalk(x: number, y: number): boolean {
        return this.block(x, y).some(tile => tile !== 'wall');
    }
}
