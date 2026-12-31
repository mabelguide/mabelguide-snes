import { guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { need } from '../console/need.js';
import { GAZETTEER, WORLD } from './gazetteer.js';
import { Maps } from './maps.js';
import { placeOutputs, worldOutputs, type Read } from './place-map.js';
import { entriesOf } from './way-back.js';
import { walkedLayers } from './ways.js';

/* What the player's cartridge gives: every place of the game, each with its maps as floors. */

/* what the cartridge calls itself, its checksum, and which pressing it is */
const TITLE = 'Secret of MANA';
const CHECKSUM = 0x51fc;
const VERSION = 0;

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file, 'hirom');
    return name?.title === TITLE && name.checksum === CHECKSUM && name.version === VERSION;
};

export function secretOfManaExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached: ({ file: InputFile } & Read) | undefined;
    const cartridgeIn = (file: InputFile) => {
        if (cached?.file !== file) {
            const maps = new Maps(readCartridge(file));
            const walked = walkedLayers(maps);
            cached = { file, maps, walked, entries: entriesOf(maps, walked) };
        }
        return cached;
    };
    return {
        listAssets: (inputs): AssetList => {
            if (!inputs.some(isOurs))
                return { assets: [], notes: ['No US cartridge file of Secret of Mana here.'] };
            /* by number only: the list is read before the game is played */
            const places = GAZETTEER.map(({ id }, i) => ({
                id,
                label: `Maps ${i + 1}`,
                locations: [id],
            }));
            return {
                assets: [...places, { id: WORLD, label: 'The world', locations: [WORLD] }],
                notes: [],
            };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of Secret of Mana in the chosen files');
            const read = cartridgeIn(file);
            if (id === WORLD) return worldOutputs(read.maps);
            const place = GAZETTEER.find(p => p.id === id);
            return placeOutputs(read, need(place, `no part called ${id}`));
        },
    };
}
