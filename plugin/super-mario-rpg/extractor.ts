import { guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { BOSS_LOOKS } from './boss-pins.js';
import { foeNotes, FOES_ASSET } from './foes.js';
import { listsOf, LISTS_ASSET } from './lists.js';
import { looksOf } from './looks.js';
import { CAST_LOOKS } from './manual.js';
import { onScreenPicture } from './on-screen-picture.js';
import { foePictures, peoplePictures } from './pictures.js';
import { PLACES } from './places.js';
import { placeOutputs } from './room-map.js';

/* What the player's cartridge gives: its places, each with its rooms as floors, the enemies, how they and the people look, and what things do. */

/* what the cartridge calls itself, its checksum, and which pressing it is */
const TITLE = 'SUPER MARIO RPG';
const CHECKSUM = 0x3bb4;
const VERSION = 0;

/* their drawings, in parts of their own: a job draws a few hundred at most */
const FOE_PICTURES = 'enemy-pictures';
const PEOPLE_PICTURES = 'people-pictures';
const LOOKS = 'looks';

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file, 'lorom');
    return name?.title === TITLE && name.checksum === CHECKSUM && name.version === VERSION;
};

export function superMarioRpgExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached: { file: InputFile; rom: Cartridge } | undefined;
    const cartridgeIn = (file: InputFile): Cartridge => {
        if (cached?.file !== file)
            cached = { file, rom: new Cartridge(readCartridge(file), hirom) };
        return cached.rom;
    };
    return {
        listAssets: (inputs): AssetList => {
            if (!inputs.some(isOurs))
                return { assets: [], notes: ['No US cartridge file of Super Mario RPG here.'] };
            /* by number only: the list is read before the game is played */
            const assets = PLACES.map(({ id }, i) => ({
                id,
                label: `Rooms ${i + 1}`,
                locations: [id],
            }));
            const lists = [
                { id: LISTS_ASSET, label: 'What things and moves do' },
                { id: FOES_ASSET, label: 'Enemies' },
                { id: FOE_PICTURES, label: 'Pictures of the enemies' },
                { id: PEOPLE_PICTURES, label: 'Pictures of the people' },
                { id: LOOKS, label: 'Pictures for the pages' },
            ];
            return { assets: [...lists, ...assets], notes: [] };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of Super Mario RPG in the chosen files');
            const rom = cartridgeIn(file);
            if (id === LISTS_ASSET) return [listsOf(rom)];
            if (id === FOES_ASSET)
                return [{ kind: 'notes', id: FOES_ASSET, json: JSON.stringify(foeNotes(rom)) }];
            if (id === FOE_PICTURES) return foePictures(rom);
            if (id === LOOKS) return [...looksOf(rom, [...BOSS_LOOKS, ...CAST_LOOKS]), onScreenPicture(rom)];
            if (id === PEOPLE_PICTURES) return peoplePictures(rom);
            const place = need(
                PLACES.find(p => p.id === id),
                `no part called ${id}`,
            );
            return placeOutputs(rom, place);
        },
    };
}
