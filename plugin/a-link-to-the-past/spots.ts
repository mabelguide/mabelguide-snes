import type { Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { inArea } from './place-seen.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { isIn, keyTaken, quarterSeen } from './room-flags.js';
import {
    BOTTLE_GIVEN,
    BOTTLE_SOLD,
    HALF_MAGIC,
    PURPLE_CHEST_OPEN,
    SMITH_HOME,
    WITCH_HAS_MUSHROOM,
} from './story.js';

/*
 * Who and what is worth finding again: people, shops, fairies, games, and the things that lie or are
 * given in the open. The cartridge says where each is (spot-pins.ts); the words are ours. Each is named
 * once he has met it. The game keeps no word of that for one out in the open: it is named while he is
 * near, and for good once the save has something that only it gives.
 */

/** Where a being stands under a roof: the room, the quarter of it, and the game's number for its kind. */
export interface Indoors {
    /** the way in from the open, by the game's own number: every door of it has the mark */
    readonly door: number;
    readonly room: number;
    /** 0 top left, 1 top right, 2 bottom left, 3 bottom right */
    readonly quarter: 0 | 1 | 2 | 3;
    readonly kind: number;
}
export type Whereabouts =
    | Indoors
    | { readonly area: number; readonly kind: number }
    /** where a path leaves an area for one that has no map; two such places are one area, and the game's own
     * number for the way there tells them apart */
    | { readonly area: number; readonly tile: number; readonly beyond: number; readonly way?: number };

export interface Spot {
    readonly id: string;
    readonly label: string;
    readonly text: string;
    readonly group: 'finds' | 'places' | 'people';
    readonly world: 'light' | 'dark';
    readonly at: Whereabouts;
    /** what the save has once he has been there, beside having seen the room */
    readonly since?: Condition;
    /** nothing is left to do there */
    readonly over?: Condition;
}

const has = (...ids: string[]): Condition => ({ any: ids.map(id => ({ has: id })) });

const FAIRY = 'She fills all your hearts.';
const SMALL_FAIRIES = 'They fill hearts, and the net catches them for a bottle.';
const SHOP = 'Red potion for 150 rupees, a heart for 10, 10 bombs for 50.';
const STORYTELLER = 'For 20 rupees: a hint, and your hearts filled.';

const PEOPLE: readonly Spot[] = [
    {
        id: 'elder',
        label: 'Sahasrahla',
        text: 'The elder, in hiding. He has something for whoever brings him the first pendant.',
        group: 'people',
        world: 'light',
        at: { door: 0x45, room: 0x105, quarter: 2, kind: 0x16 },
        since: has('pegasus_boots'),
    },
    {
        id: 'elder-wife',
        label: 'The woman in the elder’s house',
        text: 'She can tell you about him.',
        group: 'people',
        world: 'light',
        at: { door: 0x0e, room: 0xf3, quarter: 2, kind: 0x78 },
    },
    {
        id: 'brothers',
        label: 'Two brothers who fell out',
        text: 'A bomb opens the wall between their rooms. The race is past the left one’s door.',
        group: 'people',
        world: 'light',
        at: { door: 0x0f, room: 0xf4, quarter: 3, kind: 0x32 },
    },
    {
        id: 'brother-right',
        label: 'The other brother',
        text: 'The way to his brother and the race is shut up. A bomb opens it.',
        group: 'people',
        world: 'light',
        at: { door: 0x10, room: 0xf5, quarter: 2, kind: 0x32 },
    },
    {
        id: 'sick-boy',
        label: 'The boy sick in bed',
        text: 'He lends his net to whoever has a bottle.',
        group: 'people',
        world: 'light',
        at: { door: 0x40, room: 0x102, quarter: 2, kind: 0x1f },
        since: has('bug_net'),
    },
    {
        id: 'aginah',
        label: 'Aginah',
        text: 'An old man in the desert.',
        group: 'people',
        world: 'light',
        at: { door: 0x4d, room: 0x10a, quarter: 1, kind: 0x16 },
    },
    {
        id: 'smiths',
        label: 'The smiths',
        text: 'Once both are home they make a good sword stronger, for 10 rupees.',
        group: 'people',
        world: 'light',
        at: { door: 0x64, room: 0x121, quarter: 2, kind: 0x1a },
        since: SMITH_HOME,
    },
    {
        id: 'old-man',
        label: 'The old man’s home',
        text: 'Once you have led him here he fills your hearts whenever you call.',
        group: 'people',
        world: 'light',
        at: { door: 0x30, room: 0xe4, quarter: 2, kind: 0xad },
        since: has('magic_mirror'),
    },
    {
        id: 'merchant',
        label: 'The bottle merchant',
        text: 'He has one bottle to sell, for 100 rupees.',
        group: 'people',
        world: 'light',
        at: { area: 0x18, kind: 0x75 },
        since: BOTTLE_SOLD,
    },
    {
        id: 'lumberjacks',
        label: 'The lumberjacks',
        text: 'They are gone once the wizard in the castle is beaten, and the tree is yours to run into.',
        group: 'people',
        world: 'light',
        at: { area: 0x02, kind: 0x2c },
    },
    {
        id: 'sign-man',
        label: 'The man by the sign',
        text: 'He can open what nobody else can. Walk it here.',
        group: 'people',
        world: 'light',
        at: { area: 0x3a, kind: 0x39 },
        since: PURPLE_CHEST_OPEN,
    },
    {
        id: 'zora-king',
        label: 'The king of the Zoras',
        text: 'Off the edge of the map, up the river. He sells flippers for 500 rupees.',
        group: 'people',
        world: 'light',
        at: { area: 0x0f, tile: 0xad, beyond: 0x81 },
        since: has('flippers'),
    },
    {
        id: 'camper',
        label: 'Someone under the bridge',
        text: 'Swim in under it. He sleeps by his fire there.',
        group: 'people',
        world: 'light',
        at: { area: 0x2d, tile: 0x1e4, beyond: 0x80, way: 0x181 },
        since: BOTTLE_GIVEN,
    },
    {
        id: 'monkey',
        label: 'Kiki the monkey',
        text: '10 rupees and he follows you; 100 more and he opens the Palace of Darkness.',
        group: 'people',
        world: 'dark',
        at: { area: 0x5e, kind: 0xb6 },
        since: { bit: { set: 'areas', index: 0x5e, mask: 0x20 } },
    },
    {
        id: 'flute-player',
        label: 'The lost flute player',
        text: 'He lends you his shovel.',
        group: 'people',
        world: 'dark',
        at: { area: 0x6a, kind: 0x2e },
        since: has('shovel', 'flute'),
    },
    {
        id: 'frog',
        label: 'The lost smith',
        text: 'A frog, shut in by dark stones. Lead him home to his partner.',
        group: 'people',
        world: 'dark',
        at: { area: 0x69, kind: 0x1a },
        since: SMITH_HOME,
        over: SMITH_HOME,
    },
];

/* thieves who mean well, and keep out of sight */
const HIDDEN: readonly Spot[] = [
    ...(
        [
            ['light', 0x6c, 0x123, 0],
            ['dark', 0x3d, 0x11e, 3],
        ] as const
    ).map(
        ([world, door, room, quarter]): Spot => ({
            id: `giver-${world}`,
            label: 'Someone with a gift',
            text: 'He hands you 300 rupees, once.',
            group: 'people',
            world,
            at: { door, room, quarter, kind: 0xbb },
            /* the room keeps it where others have a key */
            over: keyTaken(room, 0),
        }),
    ),
    ...(
        [
            ['desert', 'light', 0x6d, 0x124],
            ['lake', 'light', 0x6f, 0x125],
        ] as const
    ).map(
        ([id, world, door, room]): Spot => ({
            id: `hider-${id}`,
            label: 'Someone hiding',
            text: 'He has only something to say.',
            group: 'people',
            world,
            at: { door, room, quarter: 2, kind: 0xbb },
        }),
    ),
];

const PLACES_TO_GO: readonly Spot[] = [
    {
        id: 'inn',
        label: 'The inn',
        text: 'A back door leads to a chest.',
        group: 'places',
        world: 'light',
        at: { door: 0x42, room: 0x103, quarter: 2, kind: 0xbc },
    },
    {
        id: 'witch',
        label: 'The witch’s shop',
        text: 'Red, green and blue potions. She is outside, and wants a mushroom.',
        group: 'places',
        world: 'light',
        at: { door: 0x4c, room: 0x109, quarter: 2, kind: 0xe9 },
        since: { any: [has('magic_powder'), WITCH_HAS_MUSHROOM] },
    },
    {
        id: 'library',
        label: 'The library',
        text: 'A book lies on top of a shelf: run into the shelf.',
        group: 'places',
        world: 'light',
        at: { door: 0x49, room: 0x107, quarter: 2, kind: 0x3b },
        since: has('book_of_mudora'),
    },
    {
        id: 'village-shop',
        label: 'Shop',
        text: SHOP,
        group: 'places',
        world: 'light',
        at: { door: 0x46, room: 0x11f, quarter: 3, kind: 0xbb },
    },
    {
        id: 'lake-shop',
        label: 'Shop',
        text: SHOP,
        group: 'places',
        world: 'light',
        at: { door: 0x58, room: 0x112, quarter: 3, kind: 0xbb },
    },
    {
        id: 'mountain-shop',
        label: 'Shop',
        text: SHOP,
        group: 'places',
        world: 'light',
        at: { door: 0x1e, room: 0xff, quarter: 0, kind: 0xbb },
    },
    {
        id: 'fortune',
        label: 'Fortune teller',
        text: 'Tells you what you haven’t done yet, for a few rupees, and fills your hearts.',
        group: 'places',
        world: 'light',
        at: { door: 0x65, room: 0x122, quarter: 2, kind: 0x31 },
    },
    {
        id: 'den-chests',
        label: 'Chest game',
        text: '100 rupees to open one chest. There are only rupees in them.',
        group: 'places',
        world: 'light',
        at: { door: 0x3c, room: 0x100, quarter: 2, kind: 0xbb },
    },
    {
        id: 'village-chests',
        label: 'Chest game',
        text: '20 rupees to open one chest. There are only rupees in them.',
        group: 'places',
        world: 'light',
        at: { door: 0x67, room: 0x118, quarter: 3, kind: 0xbb },
    },
    {
        id: 'altar',
        label: 'An altar down a well',
        text: 'Something sleeps in it. A pinch of powder wakes it.',
        group: 'places',
        world: 'light',
        at: { door: 0x7e, room: 0xe3, quarter: 1, kind: 0x3a },
        since: HALF_MAGIC,
    },
    {
        id: 'race',
        label: 'The race',
        text: '15 seconds to the far end, where a heart piece lies.',
        group: 'places',
        world: 'light',
        at: { area: 0x28, kind: 0x2f },
    },
    {
        id: 'waterfall-pool',
        label: 'Pool behind the waterfall',
        text: 'Throw in the boomerang and the shield you started with: you get better ones back.',
        group: 'places',
        world: 'light',
        at: { door: 0x5c, room: 0x114, quarter: 2, kind: 0x72 },
    },
    {
        id: 'happiness',
        label: 'Pond of happiness',
        text: 'For every 100 rupees thrown in you can carry more bombs or more arrows.',
        group: 'places',
        world: 'light',
        at: { door: 0x5d, room: 0x115, quarter: 0, kind: 0x72 },
    },
    {
        id: 'fairy-light',
        label: 'Fairy',
        text: FAIRY,
        group: 'places',
        world: 'light',
        at: { door: 0x5e, room: 0x115, quarter: 3, kind: 0xc8 },
    },
    {
        id: 'fairy-hole',
        label: 'Fairy',
        text: FAIRY,
        group: 'places',
        world: 'light',
        at: { door: 0x7c, room: 0x08, quarter: 2, kind: 0xc8 },
    },
    {
        id: 'fairies-mountain-west',
        label: 'Small fairies',
        text: SMALL_FAIRIES,
        group: 'places',
        world: 'light',
        at: { door: 0x22, room: 0xfa, quarter: 1, kind: 0xe3 },
    },
    {
        id: 'fairies-mountain-east',
        label: 'Small fairies',
        text: SMALL_FAIRIES,
        group: 'places',
        world: 'light',
        at: { door: 0x1a, room: 0xfd, quarter: 1, kind: 0xe3 },
    },
    {
        id: 'fairies-lake',
        label: 'Small fairies',
        text: SMALL_FAIRIES,
        group: 'places',
        world: 'light',
        at: { door: 0x55, room: 0x11e, quarter: 0, kind: 0xe3 },
    },
    {
        id: 'fairies-rocks',
        label: 'Small fairies',
        text: SMALL_FAIRIES,
        group: 'places',
        world: 'light',
        at: { door: 0x71, room: 0x126, quarter: 2, kind: 0xe3 },
    },
    {
        id: 'bee-cave',
        label: 'Cave of the good bee',
        text: 'Run into the statue, and have the net ready. There are small fairies too.',
        group: 'places',
        world: 'light',
        at: { door: 0x56, room: 0x120, quarter: 1, kind: 0xb2 },
        since: has('bottled_good_bee'),
    },
    {
        id: 'bomb-shop',
        label: 'Bomb shop',
        text: 'Bombs for 100 rupees, and one day something bigger.',
        group: 'places',
        world: 'dark',
        at: { door: 0x53, room: 0x11c, quarter: 2, kind: 0xb5 },
    },
    {
        id: 'dark-shop',
        label: 'Shop',
        text: 'Red potion for 150 rupees, a plain shield for 50, 10 bombs for 50.',
        group: 'places',
        world: 'dark',
        at: { door: 0x60, room: 0x10f, quarter: 2, kind: 0xbb },
    },
    {
        id: 'shield-shop',
        label: 'Shop',
        text: 'A red shield (500 rupees), a bee (10) and 10 arrows (30).',
        group: 'places',
        world: 'dark',
        at: { door: 0x57, room: 0x110, quarter: 2, kind: 0xbb },
    },
    {
        id: 'dark-mountain-shop',
        label: 'Shop',
        text: SHOP,
        group: 'places',
        world: 'dark',
        at: { door: 0x58, room: 0x112, quarter: 3, kind: 0xbb },
    },
    {
        id: 'dark-fortune',
        label: 'Fortune teller',
        text: 'Tells you what you haven’t done yet, for a few rupees, and fills your hearts.',
        group: 'places',
        world: 'dark',
        at: { door: 0x66, room: 0x122, quarter: 3, kind: 0x31 },
    },
    {
        id: 'dark-chests',
        label: 'Chest game',
        text: '30 rupees to open two chests. A heart piece is in one, now and then.',
        group: 'places',
        world: 'dark',
        at: { door: 0x47, room: 0x106, quarter: 2, kind: 0xbb },
    },
    {
        id: 'archery',
        label: 'Archery game',
        text: '20 rupees for five arrows at moving targets.',
        group: 'places',
        world: 'dark',
        at: { door: 0x59, room: 0x111, quarter: 2, kind: 0x65 },
    },
    {
        id: 'digging',
        label: 'Digging game',
        text: '80 rupees for 30 seconds with a shovel. A heart piece is somewhere in the ground.',
        group: 'places',
        world: 'dark',
        at: { area: 0x68, kind: 0xd5 },
        since: { bit: { set: 'areas', index: 0x68, mask: 0x40 } },
    },
    {
        id: 'crack-pool',
        label: 'Pool behind the crack',
        text: 'Throw in your bow, or a sword the smiths have made stronger, and you get a better one back.',
        group: 'places',
        world: 'dark',
        at: { door: 0x63, room: 0x116, quarter: 3, kind: 0x72 },
        since: has('silver_bow', 'golden_sword'),
    },
    {
        id: 'fairy-dark',
        label: 'Fairy',
        text: FAIRY,
        group: 'places',
        world: 'dark',
        at: { door: 0x5e, room: 0x115, quarter: 3, kind: 0xc8 },
    },
    {
        id: 'fairy-mountain',
        label: 'Fairy',
        text: FAIRY,
        group: 'places',
        world: 'dark',
        at: { door: 0x3b, room: 0x2c, quarter: 1, kind: 0xc8 },
    },
    {
        id: 'fairies-dark-rocks',
        label: 'Small fairies',
        text: SMALL_FAIRIES,
        group: 'places',
        world: 'dark',
        at: { door: 0x71, room: 0x126, quarter: 2, kind: 0xe3 },
    },
    ...(
        [
            ['north', 0x5a, 0x112, 0],
            ['swamp', 0x62, 0x114, 3],
            ['east', 0x68, 0x11a, 3],
            ['shore', 0x69, 0x10e, 0],
            ['ice-cave', 0x6a, 0x10e, 1],
        ] as const
    ).map(
        ([id, door, room, quarter]): Spot => ({
            id: `teller-${id}`,
            label: 'Storyteller',
            text: STORYTELLER,
            group: 'places',
            world: 'dark',
            at: { door, room, quarter, kind: 0x28 },
        }),
    ),
];

const IN_THE_OPEN: readonly Spot[] = [
    {
        id: 'mushroom',
        label: 'Mushroom',
        text: 'The witch wants it.',
        group: 'finds',
        world: 'light',
        at: { area: 0x00, kind: 0xe7 },
        over: { any: [has('mushroom', 'magic_powder'), WITCH_HAS_MUSHROOM] },
    },
    {
        id: 'grove',
        label: 'The flute’s grove',
        text: 'Dig among the flowers.',
        group: 'finds',
        world: 'light',
        at: { area: 0x2a, kind: 0x2e },
        over: has('flute'),
    },
    {
        id: 'sword-grove',
        label: 'The way to the Master Sword',
        text: 'Off the edge of the map. It moves only for all three pendants.',
        group: 'finds',
        world: 'light',
        at: { area: 0x00, tile: 0x105, beyond: 0x80, way: 0x180 },
        over: has('master_sword', 'tempered_sword', 'golden_sword'),
    },
    {
        id: 'ether-tablet',
        label: 'Stone tablet: Ether',
        text: 'It wants a book that reads old writing, and a better sword than your first.',
        group: 'finds',
        world: 'light',
        at: { area: 0x03, kind: 0xf2 },
        over: has('ether'),
    },
    {
        id: 'bombos-tablet',
        label: 'Stone tablet: Bombos',
        text: 'Cross over from the same spot in the other world to get up here. It wants a book that reads old writing, and a better sword than your first.',
        group: 'finds',
        world: 'light',
        at: { area: 0x30, kind: 0xf2 },
        over: has('bombos'),
    },
    {
        id: 'ring-of-stones',
        label: 'The ring of stones',
        text: 'Throw something in. What sleeps there hands over a medallion.',
        group: 'finds',
        world: 'dark',
        at: { area: 0x4f, kind: 0xc0 },
        over: has('quake'),
    },
    {
        id: 'locked-chest',
        label: 'A chest that won’t open',
        text: 'Take it along: the man by the sign, south-west in the Light World, can open it.',
        group: 'finds',
        world: 'dark',
        at: { area: 0x62, kind: 0xb4 },
        over: PURPLE_CHEST_OPEN,
    },
];

export const SPOTS: readonly Spot[] = [...PEOPLE, ...HIDDEN, ...PLACES_TO_GO, ...IN_THE_OPEN];
export const spotOf = (id: string): Spot =>
    need(
        SPOTS.find(s => s.id === id),
        `no spot ${id}`,
    );
export const spotPin = (id: string): string => `spot_${id}`;
export const spotPlace = ({ world }: Pick<Spot, 'world'>): string =>
    world === 'light' ? LIGHT_WORLD.id : DARK_WORLD.id;

const thereNow = (at: Whereabouts): Condition => {
    if ('door' in at) return quarterSeen(at.room, at.quarter);
    if (!('beyond' in at)) return inArea(at.area);
    return at.way === undefined ? inArea(at.beyond) : isIn([at.way]);
};
/** He has met it: seen its room, is near it now, or holds what only it gives. */
export const metWhen = ({ at, since, over }: Spot): Condition => ({
    any: [thereNow(at), ...[since, over].filter(c => c !== undefined)],
});
