import {
    isCoreInput,
    type AssetList,
    type AssetOutput,
    type InputFile,
    type MapLandmark,
} from '@mabelguide/sdk';
import type { AssetExtractor } from '@mabelguide/sdk/plugin';
import { cartridgeNameOf, readCartridge } from '../console/cartridge.js';
import { outlineOf, VIEW_BOX, worldLocation } from './map.js';
import { cavesOf } from './caves.js';
import { ON_SCREEN_ICON } from './on-screen.js';
import { onScreenPicture } from './on-screen-picture.js';
import { ACTOR_NOTES } from './bosses.js';
import { enemyOutputs } from './enemy-notes.js';
import { lastFightPin } from './last-fight.js';
import { need } from '../console/need.js';
import { areasOf, blankWorld, drawArea, heartPiecesOf, loadArea, type Area } from './overworld.js';
import { floorsOf } from './palace-floors.js';
import { palaceOutputs } from './palace-map.js';
import { PALACES } from './palaces.js';
import { WORLDS, type WorldPlace } from './places.js';
import { worldDoorsOf, type WorldDoor } from './world-doors.js';
import { cavePin, dungeonDoorPin, heartPin } from './world-pins.js';
import { itemPictures } from './item-pictures.js';
import { farHeartPin, spotPins } from './spot-pins.js';
import { stepPinsInOpen } from './step-pins.js';
import { Machine } from '../console/machine.js';

/* what the US cartridge calls itself, and its checksum */
const TITLE = 'THE LEGEND OF ZELDA';
const CHECKSUM = 0xaf0d;

/* flat colours and sharp edges: lossless is what suits them */
const ENCODING = { format: 'webp', lossless: true } as const;

/* named by number: the list is read before the game is played */
const WORLD_ASSETS = WORLDS.map((place, i) => ({
    place,
    asset: { id: place.id, label: `The overworld, part ${i + 1}`, locations: [place.id] },
}));

const PALACE_ASSETS = PALACES.map((palace, i) => ({
    palace,
    asset: { id: palace.id, label: `Indoors, part ${i + 1}`, locations: [palace.id] },
}));

const ENEMIES_ASSET = { id: ACTOR_NOTES, label: 'Enemies for Ref' };
const ON_SCREEN_ASSET = { id: ON_SCREEN_ICON, label: 'The screen, for Ref' };
const ITEM_ASSET = { id: 'item-pictures', label: 'Pictures for Items' };

const isOurs = (file: InputFile): boolean => {
    if (isCoreInput(file.name)) return false;
    const name = cartridgeNameOf(file);
    return name?.title === TITLE && name.checksum === CHECKSUM;
};

/** Every way in of both worlds, with the world it is in. */
function doorsOf(rom: Uint8Array): Array<WorldDoor & { opens: string }> {
    const machine = new Machine(rom);
    return WORLDS.flatMap(({ id, world }) =>
        worldDoorsOf(machine, areasOf(rom, world)).map(door => ({ ...door, opens: id })),
    );
}

function pinsOf(rom: Uint8Array, place: WorldPlace, areas: readonly Area[]): MapLandmark[] {
    const machine = new Machine(rom);
    const drawn = new Set(
        PALACES.flatMap(({ number }) =>
            floorsOf(machine, number).flatMap(f => f.sheets.flatMap(s => s.rooms.map(r => r.room))),
        ),
    );
    const doors = doorsOf(rom);
    const here = doors.filter(d => d.opens === place.id);
    const open = { rom, machine, areas, doors: here };
    return [
        ...heartPiecesOf(rom, areas).map(heartPin),
        ...farHeartPin(open),
        ...here.flatMap((door, n) => dungeonDoorPin(door, n, doors)),
        ...cavesOf(rom, doors, room => drawn.has(room))
            .filter(cave => cave.door.opens === place.id)
            .map(cavePin),
        ...spotPins(open, place),
        ...lastFightPin(here),
        ...stepPinsInOpen({ ...open, place: place.id }),
    ];
}

function worldOutputs(rom: Uint8Array, place: WorldPlace): AssetOutput[] {
    const areas = areasOf(rom, place.world);
    const world = blankWorld();
    for (const area of areas) drawArea(loadArea(rom, area.index), area, world);
    const [width, height] = VIEW_BOX;
    return [
        {
            kind: 'floorplan',
            id: place.id,
            drawing: { width, height, layers: outlineOf(world.ground) },
        },
        {
            kind: 'location',
            id: place.id,
            location: worldLocation(place, pinsOf(rom, place, areas)),
        },
        { kind: 'image', id: place.id, purpose: 'map', encoding: ENCODING, ...world.picture },
    ];
}

export function linkToThePastExtractor(): AssetExtractor {
    /* read once: a job may read its files only a few times over */
    let cached: { file: InputFile; rom: Uint8Array } | undefined;
    const cartridgeIn = (inputs: readonly InputFile[]): Uint8Array => {
        const file = inputs.find(isOurs);
        if (!file) throw new Error('no US cartridge of A Link to the Past in the chosen files');
        if (cached?.file !== file) cached = { file, rom: readCartridge(file) };
        return cached.rom;
    };
    return {
        listAssets: (inputs): AssetList =>
            inputs.some(isOurs)
                ? {
                      assets: [
                          ITEM_ASSET,
                          ENEMIES_ASSET,
                          ON_SCREEN_ASSET,
                          ...[...WORLD_ASSETS, ...PALACE_ASSETS].map(a => a.asset),
                      ],
                      notes: [],
                  }
                : {
                      assets: [],
                      notes: ['No US cartridge file of A Link to the Past (.sfc or .smc) here.'],
                  },
        buildAsset: (id, inputs): AssetOutput[] => {
            if (id === ENEMIES_ASSET.id) return enemyOutputs(cartridgeIn(inputs));
            if (id === ON_SCREEN_ASSET.id) return [onScreenPicture(cartridgeIn(inputs))];
            if (id === ITEM_ASSET.id) return itemPictures(cartridgeIn(inputs));
            const world = WORLD_ASSETS.find(w => w.asset.id === id);
            if (world) return worldOutputs(cartridgeIn(inputs), world.place);
            const palace = need(
                PALACE_ASSETS.find(p => p.asset.id === id)?.palace,
                `no part called ${id}`,
            );
            const rom = cartridgeIn(inputs);
            return palaceOutputs(rom, palace, doorsOf(rom));
        },
    };
}
