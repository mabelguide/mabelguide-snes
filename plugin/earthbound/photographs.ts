import type { CollectibleSet, MapLandmark } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { ROM } from './addresses.js';
import type { Floor, Gazetteer } from './gazetteer.js';
import { happened } from './marks.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { placeId, toWorld } from './places.js';
import { PHOTOGRAPH_MARKS, PHOTOGRAPHS_TAKEN } from './presents.js';
import { beenIn } from './thing-reference.js';

/*
 * The 32 spots where his picture is taken as he comes by, each with a mark of its own in the save. In the game's own order;
 * where on its map each is, in words of ours. cartridge.test.ts holds each row to the cartridge's list.
 */

type Spot = readonly [area: string, place: number, where: string];
const SPOTS: readonly Spot[] = [
    ['Onett', 8, 'north-east'],
    ['Onett', 203, 'House by the Sea'],
    ['Twoson', 16, 'north, first from the west'],
    ['Peaceful Rest Valley', 48, 'north'],
    ['Peaceful Rest Valley', 48, 'north-east'],
    ['Twoson', 16, 'north, second from the west'],
    ['Winters', 104, 'middle'],
    ['Brick Road’s Dungeon', 224, 'middle'],
    ['Threed', 24, 'north'],
    ['Grapefruit Falls', 49, 'north'],
    ['Saturn Valley', 50, 'north-east'],
    ['Threed', 24, 'middle'],
    ['Dusty Dunes Desert', 64, 'north-west'],
    ['Dusty Dunes Desert', 64, 'middle'],
    ['Dusty Dunes Desert', 64, 'south-east'],
    ['Fourside', 32, 'middle'],
    ['Fourside', 169, 'Museum, exhibition'],
    ['Fourside', 32, 'north-east'],
    ['Fourside', 161, 'Department Store'],
    ['Dalaam', 73, 'Palace, inner room'],
    ['Dalaam', 72, 'north'],
    ['Winters', 104, 'south-west'],
    ['Summers', 56, 'north-west'],
    ['Summers', 179, 'Restaurant'],
    ['Summers', 56, 'middle'],
    ['Summers', 56, 'east'],
    ['Scaraba', 144, 'north'],
    ['Scaraba', 144, 'east'],
    ['Scaraba', 144, 'south-west'],
    ['Deep Darkness', 51, 'middle'],
    ['Tenda Village', 242, 'middle'],
    ['Saturn Valley', 50, 'middle'],
];
const takenMark = (i: number): number => need(PHOTOGRAPH_MARKS[i], `no photograph ${i}`);
const pinId = (i: number): string => `photograph-${i + 1}`;

export const PHOTOGRAPHS_LIST: CollectibleSet = {
    id: 'photographs',
    title: 'Photographs',
    noun: 'Photograph',
    counter: PHOTOGRAPHS_TAKEN,
    rows: 'left',
    entries: SPOTS.map(([area, place, where], i) => ({
        id: pinId(i),
        name: `Photograph: ${where}`,
        locationId: placeId(place),
        locationName: area,
        pinId: pinId(i),
        collectedBy: happened(takenMark(i)),
        revealWhen: beenIn(area),
    })),
};

const BYTES = 62;
const TILE_PX = 8;
/** Each photograph as the cartridge has it: its mark, and where he stands for it, in pixels. */
export const photographsOf = ({ world: { rom } }: Gazetteer) =>
    SPOTS.map((_, i) => {
        const at = ROM.photographs + i * BYTES;
        return {
            i,
            mark: rom.word(at),
            x: rom.word(at + 2) * TILE_PX,
            y: rom.word(at + 4) * TILE_PX,
        };
    });

export const photographPins = (gazetteer: Gazetteer, floor: Floor): MapLandmark[] =>
    photographsOf(gazetteer)
        .filter(({ x, y }) => gazetteer.at(x, y) === floor)
        .map(({ i, x, y }) => ({
            id: pinId(i),
            label: 'Photograph',
            world: toWorld(x, y),
            kind: 'poi',
            category: PIN_CATEGORIES.photographs,
            collectedBy: happened(takenMark(i)),
            context: 'Your picture is taken here, once, as you come by.',
        }));
