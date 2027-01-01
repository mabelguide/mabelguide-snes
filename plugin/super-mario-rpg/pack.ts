import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { BOSS_RULES } from './boss-pins.js';
import { FOES_FILE, FOES_REFERENCE } from './foes.js';
import { CHESTS_SET, GAME_ID, STORY_SET, WORN_SET } from './game-id.js';
import { GUIDE } from './guide.js';
import { HELD_CONDITIONS, HELD_COUNTERS, HELD_LAYOUTS, ITEMS } from './held.js';
import { HIDDEN_LIST, ITEM_GUIDE } from './item-guide.js';
import { LIST_COUNTERS, LISTS } from './lists.js';
import { TAB_ICONS } from './looks.js';
import { memberCounter, MEMBERS } from './members.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS, WORLD } from './places.js';
import { LEVEL_STEP, TO_NEXT } from './source.js';

const LOW = 0.25;
const MARIO = 0;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: [...HELD_COUNTERS, ...LIST_COUNTERS],
    flagSets: [STORY_SET, CHESTS_SET, WORN_SET],
    counterRow: [
        { kind: 'count', counter: 'coins' },
        { kind: 'count', counter: 'frogCoins' },
        { kind: 'count', counter: 'fp' },
    ],
    inventoryLayouts: [...HELD_LAYOUTS],
    ...GUIDE,
    conditions: { ...GUIDE.conditions, ...HELD_CONDITIONS },
    collectibles: [HIDDEN_LIST, ...LISTS],
    itemGuide: [...ITEM_GUIDE],
    levelProgress: { level: memberCounter(MARIO, 'level'), toNext: TO_NEXT, step: LEVEL_STEP },
    chips: [],
    pinRules: BOSS_RULES,
    pinCategories: CATEGORY_LIST,
    actorNotes: { file: FOES_FILE, reference: FOES_REFERENCE },
};

function heroOf({ counters = {} }: GameState): { hp: number; maxHp: number } | null {
    const hp = counters[memberCounter(MARIO, 'hp')];
    const maxHp = counters[memberCounter(MARIO, 'maxHp')];
    return hp === undefined || maxHp === undefined ? null : { hp, maxHp };
}

/** A place's name as its map has it: none before the maps are built. */
const placeName = (id: string, context: Pick<PackViewContext, 'locationName'>): string =>
    id === WORLD ? 'Map of the world' : (context.locationName(id) ?? 'Maps not built yet');

function statusStrip(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): StatusStripView | null {
    if (state.locationId === MENUS) return null;
    const hero = heroOf(state);
    const hp = hero && `${hero.hp}/${hero.maxHp} HP`;
    return {
        label: placeName(state.locationId, context),
        ...(hp ? { detail: `${MEMBERS[MARIO]} ${hp}`, detailShort: hp } : {}),
        tone: hero && hero.hp <= hero.maxHp * LOW ? 'warning' : 'normal',
    };
}

/** What the chat is told beside the items themselves. */
function describe(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): string[] {
    if (state.locationId === MENUS) return [];
    const { coins, frogCoins } = state.counters ?? {};
    const hero = heroOf(state);
    return [
        `at ${placeName(state.locationId, context)}`,
        ...(hero ? [`${MEMBERS[MARIO]} has ${hero.hp}/${hero.maxHp} HP`] : []),
        ...(coins === undefined ? [] : [`${coins} coins`]),
        ...(frogCoins === undefined ? [] : [`${frogCoins} Frog Coins`]),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'Super Mario RPG',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* a night of falling stars, and the yellow of one */
    theme: {
        ...themeFromSeeds({ base: '#1b1f4a', accent: '#ffd24a', page: ['#b9c6ea', '#8c9ac6'] }),
        tabIcons: TAB_ICONS,
    },
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
