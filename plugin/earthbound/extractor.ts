import { guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { need } from '../console/need.js';
import { CAST_FIGURES } from './cast.js';
import { figurePicture } from './figures.js';
import { THING_FIGURES } from './thing-pictures.js';
import { LOOK_FIGURES } from './looks.js';
import { foeOutputs } from './foe-notes.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { onScreenPicture } from './on-screen-picture.js';
import { placeOutputs } from './room-map.js';
import { spotPictures } from './spot-pictures.js';
import { titlePicture } from './title.js';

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

/* every enemy's card and picture, beside the places */
const FOES_ASSET = 'enemies';
/* the Manual's: how everybody looks, and a fight as it is drawn */
const MANUAL_ASSET = 'manual';
/* the spot each step is done at */
const STEPS_ASSET = 'steps';

const FIGURES: readonly number[] = [
    ...new Set([...CAST_FIGURES, ...THING_FIGURES.values(), ...LOOK_FIGURES]),
];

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
            const more = [
                { id: FOES_ASSET, label: 'Enemies' },
                { id: MANUAL_ASSET, label: 'Pictures for the Manual' },
                { id: STEPS_ASSET, label: 'Pictures for Missions' },
            ];
            return { assets: [...assets, ...more], notes: [] };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of EarthBound in the chosen files');
            const { gazetteer, places } = cartridgeIn(file);
            if (id === FOES_ASSET) return foeOutputs(gazetteer);
            if (id === STEPS_ASSET) return spotPictures(gazetteer);
            if (id === MANUAL_ASSET) {
                const { rom } = gazetteer.world;
                return [
                    titlePicture(rom),
                    onScreenPicture(rom),
                    ...FIGURES.map(figure => figurePicture(rom, figure)),
                ];
            }
            return placeOutputs(gazetteer, need(places.get(id), `no part called ${id}`));
        },
    };
}
