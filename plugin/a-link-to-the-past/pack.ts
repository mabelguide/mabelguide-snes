import { themeFromSeeds, type Catalogue, type GamePack, type GameState } from '@mabelguide/sdk';
import { AREAS_SET, DUNGEON_ITEMS_SET, HERE_SET, ROOMS_SET, STORY_SET } from './flags.js';
import { GAME_ID } from './game-id.js';
import { BOTTLE_COUNTERS, ITEM_LAYOUTS, ITEMS } from './items.js';
import { MANUAL, REFERENCE } from './manual.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { WALKTHROUGH } from './walkthrough.js';

/* the game's own screen shows these from the start, at nought too */
const always = (id: string) => ({ revealWhen: { counter: id, gte: 0 } });
const FULL_MAGIC = 128;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: [
        { id: 'hearts', label: 'Hearts', role: 'health', max: 'heartsMax' },
        { id: 'heartsMax', label: 'Hearts, full', amount: true },
        { id: 'magic', label: 'Magic', role: 'magic', max: FULL_MAGIC },
        { id: 'rupees', label: 'Rupees', icon: 'rupee', amount: true, ...always('rupees') },
        { id: 'bombs', label: 'Bombs', icon: 'bomb', amount: true, ...always('bombs') },
        { id: 'arrows', label: 'Arrows', icon: 'arrow', amount: true, ...always('arrows') },
        { id: 'keys', label: 'Small keys', role: 'keys', amount: true },
        {
            id: 'heartPieces',
            label: 'Heart pieces',
            icon: 'heart_piece',
            amount: true,
            ...always('heartPieces'),
        },
        { id: 'crystals', label: 'Crystals', amount: true },
        ...BOTTLE_COUNTERS,
    ],
    flagSets: [AREAS_SET, ROOMS_SET, HERE_SET, DUNGEON_ITEMS_SET, STORY_SET],
    inventoryLayouts: [
        {
            kind: 'counters',
            id: 'carried',
            title: 'Carried',
            counters: ['rupees', 'bombs', 'arrows', 'heartPieces', 'crystals'],
            hideMissing: true,
            ...always('rupees'),
        },
        ...ITEM_LAYOUTS,
    ],
    missions: [],
    collectibles: [],
    reference: REFERENCE,
    manual: MANUAL,
    walkthrough: WALKTHROUGH,
    chips: [],
    pinRules: [],
    pinCategories: CATEGORY_LIST,
};

/** What the chat is told beside the items themselves. */
function describe({ counters }: Pick<GameState, 'counters'>): string[] {
    const { hearts, heartsMax, rupees, bombs, arrows } = counters ?? {};
    if (hearts === undefined || heartsMax === undefined) return [];
    return [
        `${hearts} of ${heartsMax} hearts`,
        `${rupees ?? 0} rupees`,
        `${bombs ?? 0} bombs`,
        `${arrows ?? 0} arrows`,
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'The Legend of Zelda: A Link to the Past',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* near its title screen: deep forest, old gold, and parchment */
    theme: themeFromSeeds({ base: '#0f1f17', accent: '#e8c35a', page: ['#cfc49a', '#a89a6c'] }),
    catalogue,
    describeState: describe,
};
