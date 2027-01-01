import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';

/* Which enemies a pack brings into a fight, by its number on the cartridge. */

const PACK_BYTES = 4;
const LINE_UPS = 3;
const LINE_UP_BYTES = 26;
const IN_LINE_UP = 8;
const FOE_BYTES = 3;

/** Everybody a pack may bring, those who wait hidden for their turn with them. */
export function foesOfPack(rom: Cartridge, pack: number): number[] {
    const record = ROM.packs + pack * PACK_BYTES;
    const foes = Array.from({ length: LINE_UPS }, (_, i) => {
        const ninth = (rom.byte(record + LINE_UPS) >> i) & 1;
        const at = ROM.lineUps + (rom.byte(record + i) | (ninth << 8)) * LINE_UP_BYTES;
        return Array.from({ length: IN_LINE_UP }, (__, place) => place)
            .filter(place => (rom.byte(at) >> (IN_LINE_UP - 1 - place)) & 1)
            .map(place => rom.byte(at + 2 + place * FOE_BYTES));
    }).flat();
    return [...new Set(foes)];
}
