import { isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { areaOutputs, listOutput } from './area-map.js';
import { doorsNamed } from './blocks.js';
import { enemyOutputs } from './enemy-notes.js';
import { ENEMIES_ASSET } from './enemy-reference.js';
import { itemPictures } from './item-pictures.js';
import { LISTS_ASSET } from './kinds.js';
import { onScreenPicture } from './on-screen.js';
import { PLACES } from './places.js';
import { Rom } from './rom.js';
import { findRooms, type Room } from './rooms.js';
import { TITLE_ASSET, titlePicture } from './title-picture.js';

/* what the cartridge calls itself, and its checksum */
const TITLE = 'Super Metroid';
const CHECKSUM = 0xf8df;

/* first: what she holds is wanted before any map is */
const ITEM_ASSET = { id: 'item-pictures', label: 'Pictures for Items' };
const LIST_ASSET = { id: LISTS_ASSET, label: 'Lists for Items' };
const ENEMY_ASSET = { id: ENEMIES_ASSET, label: 'Enemies for Ref' };
const NAME_ASSET = { id: TITLE_ASSET, label: 'The game’s name, for the top bar' };
const SCREEN_ASSET = { id: 'on-screen', label: 'The screen, for Ref' };
/* named by number: the list is read before the game is played */
const ASSETS = PLACES.map(({ id }, i) => ({
    id,
    label: `Area ${i + 1}`,
    locations: [id],
}));

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file);
    return name?.title === TITLE && name.checksum === CHECKSUM;
};

export function superMetroidExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached: { file: InputFile; bytes: Uint8Array; rom: Rom; rooms: Room[] } | undefined;
    const cartridgeIn = (inputs: readonly InputFile[]) => {
        const file = inputs.find(isOurs);
        if (!file) throw new Error('no cartridge of Super Metroid in the chosen files');
        if (cached?.file !== file) {
            const bytes = readCartridge(file);
            const rom = new Rom(bytes);
            cached = { file, bytes, rom, rooms: findRooms(rom, doorsNamed) };
        }
        return cached;
    };
    return {
        listAssets: (inputs): AssetList =>
            inputs.some(isOurs)
                ? { assets: [ITEM_ASSET, NAME_ASSET, LIST_ASSET, ENEMY_ASSET, SCREEN_ASSET, ...ASSETS], notes: [] }
                : {
                      assets: [],
                      notes: ['No Japan or US cartridge file of Super Metroid (.sfc or .smc) here.'],
                  },
        buildAsset: (id, inputs) => {
            if (id === ITEM_ASSET.id) return itemPictures(cartridgeIn(inputs).rom);
            if (id === NAME_ASSET.id) return [titlePicture(cartridgeIn(inputs).rom)];
            if (id === LIST_ASSET.id) {
                const { rom, rooms } = cartridgeIn(inputs);
                return [listOutput(rom, rooms)];
            }
            if (id === ENEMY_ASSET.id) {
                const { bytes, rom, rooms } = cartridgeIn(inputs);
                return enemyOutputs(bytes, rom, rooms);
            }
            if (id === SCREEN_ASSET.id) {
                const { rom, rooms } = cartridgeIn(inputs);
                return [onScreenPicture(rom, rooms)];
            }
            const area = PLACES.findIndex(p => p.id === id);
            const place = PLACES[area];
            if (!place) throw new Error(`no part called ${id}`);
            const { rom, rooms } = cartridgeIn(inputs);
            return areaOutputs(rom, place, area, rooms);
        },
    };
}
