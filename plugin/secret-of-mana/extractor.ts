import { guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { need } from '../console/need.js';
import { foeNotes, FOES_ASSET } from './foes.js';
import { GAZETTEER, WORLD } from './gazetteer.js';
import { itemPictures } from './item-pictures.js';
import { Maps } from './maps.js';
import { onScreenPicture } from './on-screen-picture.js';
import { foePictures, lookPictures, peoplePictures } from './pictures.js';
import { placeOutputs, worldOutputs, type Read } from './place-map.js';
import { entriesOf } from './way-back.js';
import { walkedLayers } from './ways.js';

/* What the player's cartridge gives: every place of the game, each with its maps as floors. */

const FOE_PICTURES = 'enemy-pictures';
const PEOPLE_PICTURES = 'people-pictures';
const ITEM_PICTURES = 'item-pictures';
const LOOKS = 'looks';
const SCREEN_PICTURE = 'screen-picture';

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
                assets: [
                    ...places,
                    { id: WORLD, label: 'The world', locations: [WORLD] },
                    { id: FOES_ASSET, label: 'Enemies' },
                    { id: FOE_PICTURES, label: 'Pictures of the enemies' },
                    { id: PEOPLE_PICTURES, label: 'Pictures of the people' },
                    { id: ITEM_PICTURES, label: 'Pictures of the things in Items' },
                    { id: LOOKS, label: 'Pictures for the steps and the people of Ref' },
                    { id: SCREEN_PICTURE, label: 'The game’s screen, for Ref' },
                ],
                notes: [],
            };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of Secret of Mana in the chosen files');
            const read = cartridgeIn(file);
            if (id === WORLD) return worldOutputs(read.maps);
            const { rom } = read.maps;
            if (id === FOES_ASSET)
                return [
                    { kind: 'notes', id: FOES_ASSET, json: JSON.stringify(foeNotes(read.maps)) },
                ];
            if (id === FOE_PICTURES) return foePictures(rom);
            if (id === PEOPLE_PICTURES) return peoplePictures(rom);
            if (id === ITEM_PICTURES) return itemPictures(rom);
            if (id === LOOKS) return lookPictures(rom);
            if (id === SCREEN_PICTURE) return [onScreenPicture(read.maps)];
            const place = GAZETTEER.find(p => p.id === id);
            return placeOutputs(read, need(place, `no part called ${id}`));
        },
    };
}
