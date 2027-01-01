import type { AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { blankPicture, channelOf, TILE_PX } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { unpack } from './unpack.js';

/* The game's name as its title screen has it at the end, for the bar at the top of the app: from the player's cartridge. */

export const LOGO = 'game-logo';

const TILE_BYTES = 64;
const TILES_ACROSS = 32;
/* of the screen's tiles: below the name is only who made it */
const NAME = { left: 1, across: 30, top: 6, down: 13 } as const;
const COLOURS = 256;
const RGBA = 4;
/* the glow's sixteen colours and the letters' change as they come up: the last set of each is how they stay */
const CHANGING = [
    { packed: ROM.title.glow, from: 0x70, last: 19 },
    { packed: ROM.title.letters, from: 0x80, last: 13 },
] as const;
const SET_COLOURS = 16;
const WORD = 2;

/* the number of a pixel's colour: two bits from each of four pairs of bytes */
function colourAt(tiles: Uint8Array, tile: number, x: number, y: number): number {
    let number = 0;
    for (let plane = 0; plane < 8; plane++) {
        const at = tile * TILE_BYTES + (plane >> 1) * 16 + y * 2 + (plane & 1);
        number |= (((tiles[at] ?? 0) >> (7 - x)) & 1) << plane;
    }
    return number;
}

function coloursOf(rom: Cartridge): Uint8Array {
    const words = new Uint8Array(COLOURS * WORD);
    words.set(unpack(rom, ROM.title.colours));
    const set = SET_COLOURS * WORD;
    for (const { packed, from, last } of CHANGING)
        words.set(unpack(rom, packed).subarray(last * set, (last + 1) * set), from * WORD);
    return words;
}

export function titlePicture(rom: Cartridge): AssetOutput {
    const [tiles, screen, colours] = [
        unpack(rom, ROM.title.tiles),
        unpack(rom, ROM.title.screen),
        coloursOf(rom),
    ];
    const wordIn = (bytes: Uint8Array, i: number): number =>
        (bytes[i * WORD] ?? 0) | ((bytes[i * WORD + 1] ?? 0) << 8);
    const out = blankPicture(NAME.across * TILE_PX, NAME.down * TILE_PX);
    for (let y = 0; y < out.height; y++)
        for (let x = 0; x < out.width; x++) {
            const tile = ((y >> 3) + NAME.top) * TILES_ACROSS + (x >> 3) + NAME.left;
            const word = wordIn(screen, tile);
            const across = (word & 0x4000) === 0 ? x & 7 : 7 - (x & 7);
            const down = (word & 0x8000) === 0 ? y & 7 : 7 - (y & 7);
            const number = colourAt(tiles, word & 0x3ff, across, down);
            /* the first colour is the black behind it all */
            if (number === 0) continue;
            const colour = wordIn(colours, number);
            out.pixels.set(
                [channelOf(colour, 0), channelOf(colour, 1), channelOf(colour, 2), 255],
                (y * out.width + x) * RGBA,
            );
        }
    return {
        kind: 'image',
        id: LOGO,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...out,
    };
}
