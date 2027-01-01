import { guard, guardNotNull, isCoreInput, type AssetList, type InputFile } from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { foeNotes, FOES_ASSET } from './foes.js';
import { Gazetteer } from './gazetteer.js';
import { listsOf } from './lists.js';
import { onScreenPicture } from './on-screen-picture.js';
import { foePictures, iconsOf } from './pictures.js';
import { WORLD_IDS } from './places.js';
import { DRAWN_FOES } from './manual.js';
import { Rom } from './rom.js';
import { roomOutputs } from './room-map.js';
import { BOSSES } from './story-pins.js';
import { chestsByRoom, visitedWhen } from './visited.js';
import { worldOutputs } from './world-map.js';

/* What the player's cartridge gives: every room the game uses, map by map, and the two worlds. */

/* what the cartridge calls itself, its checksum, and which pressing it is */
const TITLE = 'FINAL FANTASY 3';
const CHECKSUM = 0x8a60;
const VERSION = 1;

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file, 'hirom');
    return name?.title === TITLE && name.checksum === CHECKSUM && name.version === VERSION;
};

/* one of each fight stands for it */
const BOSS_PICTURES = [...new Set([...BOSSES.flatMap(({ drawnAs }) => drawnAs ?? []), ...DRAWN_FOES])];

const MAP_PART = /^map-(\d+)$/;
/* a few at a time, so that no one job takes long */
const A_PART = 96;
const FOE_PARTS = [0, 1, 2, 3] as const;
const FOE_PART = /^foes-(\d+)$/;

export function finalFantasyViExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached:
        | { file: InputFile; rom: Rom; gazetteer: Gazetteer; chests: ReturnType<typeof chestsByRoom> }
        | undefined;
    const cartridgeIn = (file: InputFile) => {
        if (cached?.file !== file) {
            const rom = new Rom(readCartridge(file));
            const gazetteer = new Gazetteer(rom);
            cached = { file, rom, gazetteer, chests: chestsByRoom(rom, gazetteer) };
        }
        return cached;
    };
    return {
        listAssets: (inputs): AssetList => {
            const file = inputs.find(isOurs);
            if (!file)
                return {
                    assets: [],
                    notes: ['No US version 1.1 cartridge file of Final Fantasy VI (III) here.'],
                };
            const { maps } = cartridgeIn(file).gazetteer;
            /* by number only: the list is read before the game is played */
            const rooms = [...maps]
                .filter(([, { places }]) => places.length > 0)
                .map(([map, { places }]) => ({
                    id: `map-${map}`,
                    label: `Rooms ${map}`,
                    locations: places.map(p => p.id),
                }));
            const worlds = WORLD_IDS.map((id, i) => ({
                id,
                label: `World Map ${i + 1}`,
                locations: [id],
            }));
            const lists = [
                { id: 'icons', label: 'Faces, espers and signs' },
                { id: 'lists', label: 'What things do' },
                { id: 'foes', label: 'Enemies' },
                ...FOE_PARTS.map(part => ({ id: `foes-${part}`, label: `Enemies ${part + 1}` })),
            ];
            return { assets: [...worlds, ...lists, ...rooms], notes: [] };
        },
        buildAsset: (id, inputs) => {
            const file = inputs.find(isOurs);
            guardNotNull(file, 'no cartridge of Final Fantasy VI in the chosen files');
            const { rom, gazetteer, chests } = cartridgeIn(file);
            if (id === WORLD_IDS[0]) return worldOutputs(rom, 0, gazetteer);
            if (id === WORLD_IDS[1]) return worldOutputs(rom, 1, gazetteer);
            if (id === 'icons') return [...iconsOf(rom, BOSS_PICTURES), onScreenPicture(rom)];
            if (id === 'lists') return [listsOf(rom)];
            if (id === 'foes')
                return [
                    {
                        kind: 'notes',
                        id: FOES_ASSET,
                        json: JSON.stringify(foeNotes(rom, gazetteer)),
                    },
                ];
            const part = FOE_PART.exec(id)?.[1];
            if (part !== undefined) return foePictures(rom, Number(part) * A_PART, A_PART);
            const map = gazetteer.maps.get(Number(MAP_PART.exec(id)?.[1]));
            guard(map !== undefined, () => `no part called ${id}`);
            return map.places.flatMap(place =>
                roomOutputs(rom, map, place, visitedWhen(place.id, chests.get(place.id))),
            );
        },
    };
}
