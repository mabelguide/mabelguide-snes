import { guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { need } from '../console/need.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { placeOutputs } from './room-map.js';

/* What the player's cartridge gives: every place of the game, each with its rooms as floors. */

/* what the cartridge calls itself, its checksum, and which pressing it is */
const TITLE = 'EARTH BOUND';
const CHECKSUM = 0x4048;
const VERSION = 0;

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file, 'hirom');
    return name?.title === TITLE && name.checksum === CHECKSUM && name.version === VERSION;
};

type Places = ReadonlyMap<string, readonly Floor[]>;

function placesOf({ floors }: Gazetteer): Places {
    const places = new Map<string, Floor[]>();
    for (const floor of floors) {
        const rooms = places.get(floor.place) ?? [];
        rooms.push(floor);
        places.set(floor.place, rooms);
    }
    return places;
}

export function earthboundExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached: { file: InputFile; gazetteer: Gazetteer; places: Places } | undefined;
    const cartridgeIn = (file: InputFile) => {
        if (cached?.file !== file) {
            const gazetteer = new Gazetteer(readCartridge(file));
            cached = { file, gazetteer, places: placesOf(gazetteer) };
        }
        return cached;
    };
    return {
        listAssets: (inputs): AssetList => {
            const file = inputs.find(isOurs);
            if (!file) return { assets: [], notes: ['No US cartridge file of EarthBound here.'] };
            /* by number only: the list is read before the game is played */
            const assets = [...cartridgeIn(file).places.keys()].map((id, i) => ({
                id,
                label: `Rooms ${i + 1}`,
                locations: [id],
            }));
            return { assets, notes: [] };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of EarthBound in the chosen files');
            const { gazetteer, places } = cartridgeIn(file);
            return placeOutputs(gazetteer, need(places.get(id), `no part called ${id}`));
        },
    };
}
