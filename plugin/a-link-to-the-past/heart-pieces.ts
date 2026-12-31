import { evaluate, type CollectibleEntry, type Condition, type GameState } from '@mabelguide/sdk';
import { AREA_ITEM_TAKEN } from './addresses.js';
import { AREAS_SET, DARK_WORLD_SEEN } from './flags.js';
import { inArea } from './place-seen.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { chestOpened, heartTaken, roomSeen } from './room-flags.js';

/*
 * Every heart piece there is: 9 lie in the open, 7 in caves, 6 in chests, and 2 are won in games of the
 * dark world. The save has a bit for each, the two games' as well. Where each lies is the cartridge's
 * to say (cartridge.test.ts holds the pins); how to get there is in our own words, and
 * names no thing he may not have met: the app names whatever a row's `needItems` lists.
 */

export type Kept =
    | { readonly area: number }
    | { readonly room: number; readonly onRight: boolean }
    | { readonly room: number; readonly chest: number };

export interface HeartPieceFound {
    readonly id: string;
    /** the piece's mark on the Map, or the way in to it */
    readonly pin: string;
    readonly world: 'light' | 'dark';
    readonly kept: Kept;
    readonly where: string;
}

export const HEART_PIECES: readonly HeartPieceFound[] = [
    {
        id: 'den',
        pin: 'indoors_122',
        world: 'light',
        kept: { room: 0xe1, onRight: true },
        where: 'The Lost Woods. Lift the middle bush of nine and drop in.',
    },
    {
        id: 'well',
        pin: 'indoors_128',
        world: 'light',
        kept: { room: 0x2f, chest: 0 },
        where: 'Kakariko’s well, top left of the village. Jump in and bomb the north wall.',
    },
    {
        id: 'hideout',
        pin: 'indoors_97',
        world: 'light',
        kept: { room: 0x11d, chest: 0 },
        where: 'The thieves’ house in Kakariko. Go downstairs: the north wall there has a crack to bomb.',
    },
    {
        id: 'race',
        pin: 'heart_piece_40',
        world: 'light',
        kept: { area: 0x28 },
        where: 'The end of the 15-second race south of Kakariko. Go in through the brothers’ house: a bomb opens the wall inside.',
    },
    {
        id: 'dam',
        pin: 'heart_piece_59',
        world: 'light',
        kept: { area: 0x3b },
        where: 'In the mud outside the dam’s house, once you have pulled the right lever inside.',
    },
    {
        id: 'rocks',
        pin: 'indoors_110',
        world: 'light',
        kept: { room: 0x124, chest: 0 },
        where: 'Under a pile of rocks left of the Sanctuary. Run into it.',
    },
    {
        id: 'desert-cave',
        pin: 'indoors_77',
        world: 'light',
        kept: { room: 0x10a, chest: 0 },
        where: 'The cave of an old man in the desert. The wall at its south end gives way to a bomb.',
    },
    {
        id: 'desert-ledge',
        pin: 'heart_piece_48',
        world: 'light',
        kept: { area: 0x30 },
        where: 'The ledge west of the Desert Palace. Leave the palace by its west door and go south.',
    },
    {
        id: 'waterfall',
        pin: 'heart_piece_129',
        world: 'light',
        kept: { area: 0x81 },
        where: 'By the Zoras’ waterfalls, off the edge of the map. Drop down the small fall and swim west along the wall.',
    },
    {
        id: 'twin-rock-cave',
        pin: 'indoors_35',
        world: 'light',
        kept: { room: 0xea, onRight: false },
        where: 'Inside the twin-topped rock on Death Mountain. Jump down just left of its middle, to the cave there.',
    },
    {
        id: 'twin-rock',
        pin: 'heart_piece_3',
        world: 'light',
        kept: { area: 0x03 },
        where: 'On top of the twin-topped rock on Death Mountain. Use the mirror on the same spot in the other world.',
    },
    {
        id: 'tree',
        pin: 'indoors_18',
        world: 'light',
        kept: { room: 0xe2, onRight: true },
        where: 'Under the tree the lumberjacks were sawing. Run into it once the wizard in the castle is beaten.',
    },
    {
        id: 'lake',
        pin: 'heart_piece_53',
        world: 'light',
        kept: { area: 0x35 },
        where: 'An island in Lake Hylia. Swim to the ring of rocks in the other world’s lake and use the mirror inside it.',
    },
    {
        id: 'cliff-cave',
        pin: 'indoors_81',
        world: 'light',
        kept: { room: 0x11b, onRight: false },
        where: 'A cave on a cliff south of the grove. In the other world stand inside the oval of plants and use the mirror.',
    },
    {
        id: 'graveyard',
        pin: 'indoors_82',
        world: 'light',
        kept: { room: 0x11b, onRight: true },
        where: 'A cave above the graveyard. In the other world climb the ladder north of the graves and use the mirror; bomb the wall inside.',
    },
    {
        id: 'ridge',
        pin: 'indoors_114',
        world: 'light',
        kept: { room: 0x126, onRight: true },
        where: 'Under a rock on a ridge of the desert. Use the mirror in the other world’s swamp, up in its north-east corner, which a dark stone in the desert leads to.',
    },
    {
        id: 'peak',
        pin: 'heart_piece_5',
        world: 'light',
        kept: { area: 0x05 },
        where: 'A lone peak in the east of Death Mountain. In the other world lift the rock by the cave near the top, go through and bomb your way out, then use the mirror.',
    },
    {
        id: 'balcony',
        pin: 'indoors_79',
        world: 'light',
        kept: { room: 0x10c, chest: 0 },
        where: 'A balcony on Death Mountain. Midway through Turtle Rock you cross a ledge outside: use the mirror at its right end, and beat the four in the cave.',
    },
    {
        id: 'pyramid',
        pin: 'heart_piece_91',
        world: 'dark',
        kept: { area: 0x5b },
        where: 'On the pyramid, off to the right.',
    },
    {
        id: 'bumper',
        pin: 'heart_piece_74',
        world: 'dark',
        kept: { area: 0x4a },
        where: 'The ledge above the cave south of Death Mountain, which a stone shuts off. Pull yourself over the gap inside; the bumper past it knocks back whoever it can see.',
    },
    {
        id: 'stakes',
        pin: 'indoors_131',
        world: 'dark',
        kept: { room: 0x127, onRight: false },
        where: 'South-east of the dark village. Past the dark stone, hammer down every stake in the field, and stairs appear.',
    },
    {
        id: 'swamp',
        pin: 'indoors_95',
        world: 'dark',
        kept: { room: 0x10d, chest: 0 },
        where: 'The left cave in the swamp of Misery Mire.',
    },
    {
        id: 'digging',
        pin: 'spot_digging',
        world: 'dark',
        kept: { area: 0x68 },
        where: 'The digging game, south-west in the Dark World: 80 rupees for 30 seconds. Where it lies is chance: keep digging.',
    },
    {
        id: 'chests',
        pin: 'spot_dark-chests',
        world: 'dark',
        kept: { room: 0x106, onRight: false },
        where: 'The chest game in the dark village: 30 rupees to open two. What is in them is chance, so go again.',
    },
];

const takenWhen = (kept: Kept): Condition => {
    if ('area' in kept)
        return { bit: { set: AREAS_SET, index: kept.area, mask: AREA_ITEM_TAKEN } };
    return 'chest' in kept
        ? chestOpened(kept.room, kept.chest)
        : heartTaken(kept.room, kept.onRight);
};

const seenWhen = (kept: Kept): Condition =>
    'area' in kept ? inArea(kept.area) : roomSeen(kept.room);

export const FOUND_PIECES = 'heartPiecesFound';
export const piecesFound = (state: GameState): number =>
    HEART_PIECES.filter(({ kept }) => evaluate(takenWhen(kept), state) === 'met').length;

export const HEART_PIECE_ROWS: readonly CollectibleEntry[] = HEART_PIECES.map(
    ({ id, pin, world, kept, where }, i) => {
        const taken = takenWhen(kept);
        return {
            id,
            name: `Heart piece ${i + 1}`,
            icon: 'heart_piece',
            locationId: world === 'light' ? LIGHT_WORLD.id : DARK_WORLD.id,
            pinId: pin,
            where,
            /* the list heads its rows with their world: that one isn't named before it is reached */
            ...(world === 'dark' ? { when: { flag: DARK_WORLD_SEEN } } : {}),
            collectedBy: taken,
            revealWhen: { any: [taken, seenWhen(kept)] },
        };
    },
);
