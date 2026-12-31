import type { AssetOutput } from '@mabelguide/sdk';
import { channelOf, tileDrawer } from '../console/tiles.js';
import { need } from '../console/need.js';
import { composed, tilesOf } from './enemy-pictures.js';
import { LOGO } from './picture-ids.js';
import type { Rom } from './rom.js';

/*
 * The game's name as its title screen draws it, for the bar at the top of the app: from the player's
 * cartridge. Where its tiles, its colours and its one drawing are is from the two sources named in
 * addresses.ts.
 */

export const TITLE_ASSET = 'title';

const TITLE = {
    tiles: 0x9580d8,
    /** the second half of its 256 colours, which moving things are drawn in */
    colours: 0x8ce2e9,
    /** the name, as one drawing */
    drawing: 0x8c879d,
} as const;
const TILES_BYTES = 0x4000;
const COLOURS = 128;
const NUMBER_AND_TURNS = 0xc1ff;

export function titlePicture(rom: Rom): AssetOutput {
    const vram = rom.unpack(TITLE.tiles).slice(0, TILES_BYTES);
    const colours = Uint8Array.from({ length: COLOURS * 4 }, (_, i) =>
        i % 4 === 3 ? 255 : channelOf(rom.word(TITLE.colours + (i >> 2) * 2), i % 4),
    );
    const picture = composed([
        {
            tiles: tilesOf(rom, TITLE.drawing, [0, 0, word => word]),
            drawer: into => {
                const draw = tileDrawer({ vram, base: 0, colours }, into);
                return (word, x, y) => draw((word & NUMBER_AND_TURNS) | (((word >> 9) & 7) << 10), x, y);
            },
        },
    ]);
    return {
        kind: 'image',
        id: LOGO,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...need(picture, 'the title has no drawing'),
    };
}
