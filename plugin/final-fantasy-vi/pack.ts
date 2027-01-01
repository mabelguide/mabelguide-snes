import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { CHIPS } from './chips.js';
import { FIGHT_CONDITIONS } from './stuck.js';
import { FLAG_SETS } from './flags.js';
import { FOES_FILE, FOES_REFERENCE } from './foes.js';
import { GAME_ID } from './game-id.js';
import { HELD_CONDITIONS, HELD_COUNTERS, HELD_LAYOUTS, ITEMS } from './held.js';
import { GUIDE } from './guide.js';
import { ITEM_CONDITIONS, ITEM_GUIDE } from './item-guide.js';
import { LISTS } from './lists.js';
import { EVERYBODY } from './names.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS } from './places.js';
import { LEVEL_COUNTERS, personCounter, WHO_COUNTERS } from './source.js';
import { STORY_PIN_RULES } from './story-pins.js';

const LOW = 0.25;
const NAMES = Object.fromEntries([...EVERYBODY].map(([who, { name }]) => [String(who), name]));
const PLACES = ['First', 'Second', 'Third', 'Fourth'] as const;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: [
        ...WHO_COUNTERS.map((id, i) => ({
            id,
            label: `${PLACES[i] ?? ''} in the party`,
            display: NAMES,
        })),
        { id: 'gil', label: 'GP', amount: true },
        { id: 'playtimeMs', label: 'Time', format: 'playtime' },
        { id: LEVEL_COUNTERS.level, label: 'Level of whoever leads', amount: true },
        { id: LEVEL_COUNTERS.toNext, label: 'Experience to the next level', amount: true },
        { id: LEVEL_COUNTERS.step, label: 'Experience that level takes', amount: true },
        ...HELD_COUNTERS,
    ],
    flagSets: FLAG_SETS,
    counterRow: [{ kind: 'count', counter: 'gil' }],
    inventoryLayouts: [
        ...HELD_LAYOUTS,
        {
            kind: 'counters',
            id: 'journey',
            title: 'Journey',
            counters: ['playtimeMs'],
            hideMissing: true,
        },
    ],
    ...GUIDE,
    conditions: { ...GUIDE.conditions, ...HELD_CONDITIONS, ...ITEM_CONDITIONS, ...FIGHT_CONDITIONS },
    itemGuide: [...ITEM_GUIDE],
    levelProgress: LEVEL_COUNTERS,
    collectibles: [...LISTS],
    chips: CHIPS,
    pinRules: STORY_PIN_RULES,
    pinCategories: CATEGORY_LIST,
    actorNotes: { file: FOES_FILE, reference: FOES_REFERENCE },
};

function leaderOf({
    counters = {},
}: GameState): { name: string; hp: number; maxHp: number } | null {
    const person = counters[WHO_COUNTERS[0]];
    const name = NAMES[String(person)];
    if (person === undefined || name === undefined) return null;
    const hp = counters[personCounter(person, 'hp')];
    const maxHp = counters[personCounter(person, 'maxHp')];
    return hp === undefined || maxHp === undefined ? null : { name, hp, maxHp };
}

/** A place's name as its map has it: none before the maps are built. */
const placeName = (id: string, context: Pick<PackViewContext, 'locationName'>): string =>
    context.locationName(id) ?? 'Maps not built yet';

function statusStrip(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): StatusStripView | null {
    if (state.locationId === MENUS) return null;
    const leader = leaderOf(state);
    const hp = leader && `${leader.hp}/${leader.maxHp} HP`;
    return {
        label: placeName(state.locationId, context),
        ...(leader && hp ? { detail: `${leader.name} ${hp}`, detailShort: hp } : {}),
        tone: leader && leader.hp <= leader.maxHp * LOW ? 'warning' : 'normal',
    };
}

/** What the chat is told beside the items themselves. */
function describe(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): string[] {
    if (state.locationId === MENUS) return [];
    const { gil } = state.counters ?? {};
    const leader = leaderOf(state);
    return [
        `at ${placeName(state.locationId, context)}`,
        ...(leader ? [`led by ${leader.name}, ${leader.hp}/${leader.maxHp} HP`] : []),
        ...(gil === undefined ? [] : [`${gil} GP`]),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'Final Fantasy VI',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* the blue of the game's own windows, and the pale violet of its light */
    theme: themeFromSeeds({ base: '#141733', accent: '#b9a6f2', page: ['#aeb3cf', '#8086ab'] }),
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
