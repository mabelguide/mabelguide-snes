import { ROM } from './addresses.js';
import type { Gazetteer } from './gazetteer.js';
import { MELODIES } from './melodies.js';

/* Where each Sanctuary is, from the cartridge's own list of them. */

const TILE_PX = 8;
const PLACE_BYTES = 4;

export const sanctuaryPin = (i: number): `sanctuary-${number}` => `sanctuary-${i + 1}`;

export const sanctuariesOf = ({ world: { rom } }: Gazetteer) =>
    MELODIES.map((melody, i) => {
        const at = ROM.sanctuaries + i * PLACE_BYTES;
        return { melody, i, x: rom.word(at) * TILE_PX, y: rom.word(at + 2) * TILE_PX };
    });
