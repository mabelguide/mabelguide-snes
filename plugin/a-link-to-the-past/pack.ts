import { evaluate, themeFromSeeds, type Catalogue, type GamePack, type GameState } from '@mabelguide/sdk';
import { BOSSES, isBeaten, metBoss } from './bosses.js';
import { ENEMIES_FILE, ENEMIES_REFERENCE } from './enemy-reference.js';
import { CHIPS } from './chips.js';
import { AREAS_SET, DUNGEON_ITEMS_SET, HERE_SET, MET_SET, ROOMS_SET, STORY_SET } from './flags.js';
import { GAME_ID } from './game-id.js';
import { FOUND_PIECES, HEART_PIECE_ROWS, HEART_PIECES } from './heart-pieces.js';
import { BAG_COUNTERS, BOTTLE_COUNTERS, ITEM_LAYOUTS, ITEMS } from './items.js';
import { MANUAL, REFERENCE } from './manual.js';
import { MISSION_SECTIONS, MISSIONS } from './missions.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { isIn } from './room-flags.js';
import { WALKTHROUGH } from './walkthrough.js';

/* the game's own screen shows these from the start, at nought too */
const always = (id: string) => ({ revealWhen: { counter: id, gte: 0 } });
const FULL_MAGIC = 128;
const PIECES_A_HEART = 4;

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
            label: 'Towards the next heart',
            max: PIECES_A_HEART,
            icon: 'heart_piece',
            amount: true,
            ...always('heartPieces'),
        },
        {
            id: FOUND_PIECES,
            label: 'Heart pieces found',
            icon: 'heart_piece',
            max: HEART_PIECES.length,
            amount: true,
            ...always(FOUND_PIECES),
        },
        { id: BAG_COUNTERS.bombs, label: 'Times the bomb bag grew', amount: true },
        { id: BAG_COUNTERS.arrows, label: 'Times the quiver grew', amount: true },
        { id: 'crystals', label: 'Crystals', amount: true },
        ...BOTTLE_COUNTERS,
    ],
    flagSets: [AREAS_SET, ROOMS_SET, HERE_SET, DUNGEON_ITEMS_SET, STORY_SET, MET_SET],
    inventoryLayouts: [
        {
            kind: 'counters',
            id: 'carried',
            title: 'Carried',
            counters: ['rupees', 'bombs', 'arrows', 'heartPieces', FOUND_PIECES, 'crystals'],
            hideMissing: true,
            ...always('rupees'),
        },
        ...ITEM_LAYOUTS,
    ],
    missions: MISSIONS,
    missionSections: MISSION_SECTIONS,
    collectibles: [
        {
            id: 'heart-pieces',
            title: 'Heart pieces',
            noun: 'heart piece',
            icon: 'heart_piece',
            counter: FOUND_PIECES,
            entries: [...HEART_PIECE_ROWS],
        },
    ],
    actorNotes: { file: ENEMIES_FILE, reference: ENEMIES_REFERENCE },
    reference: REFERENCE,
    manual: MANUAL,
    walkthrough: WALKTHROUGH,
    chips: CHIPS,
    pinRules: [],
    pinCategories: CATEGORY_LIST,
};

/** What the chat is told beside the items themselves. */
function describe(state: GameState): string[] {
    const { counters } = state;
    const { hearts, heartsMax, rupees, bombs, arrows } = counters ?? {};
    if (hearts === undefined || heartsMax === undefined) return [];
    const boss = BOSSES.find(fight => {
        const beaten = isBeaten(fight);
        const isOver = beaten !== undefined && evaluate(beaten, state) === 'met';
        const isHere = evaluate({ all: [isIn([fight.room]), metBoss(fight)] }, state) === 'met';
        return isHere && !isOver;
    });
    return [
        `${hearts} of ${heartsMax} hearts`,
        `${rupees ?? 0} rupees`,
        `${bombs ?? 0} bombs`,
        `${arrows ?? 0} arrows`,
        ...(boss ? [`In this room is ${boss.name}. ${boss.how}`] : []),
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
