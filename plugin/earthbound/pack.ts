import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { FOE_NOTES_FILE, FOES_REFERENCE } from './foe-reference.js';
import { MET_SET } from './foes.js';
import { GAME_ID } from './game-id.js';
import { GUIDE } from './guide.js';
import { HELD_CONDITIONS, HELD_COUNTERS, HELD_LAYOUTS, ITEMS } from './held.js';
import { MANUAL, REFERENCE } from './manual.js';
import { STORY_SET } from './marks.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS } from './places.js';
import { PRESENTS_LIST } from './presents-list.js';
import { PRESENTS_OPENED } from './presents.js';
import { PEOPLE } from './save.js';
import { LEADER, personCounter, STORED_SET, thingsSet } from './source.js';

const LOW = 0.25;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: HELD_COUNTERS,
    flagSets: [STORY_SET, STORED_SET, MET_SET, ...PEOPLE.map((_, i) => thingsSet(i + 1))],
    counterRow: [
        { kind: 'count', counter: 'money' },
        { kind: 'count', counter: PRESENTS_OPENED },
    ],
    inventoryLayouts: HELD_LAYOUTS,
    ...GUIDE,
    reference: REFERENCE,
    manual: MANUAL,
    conditions: { ...GUIDE.conditions, ...HELD_CONDITIONS },
    collectibles: [PRESENTS_LIST],
    actorNotes: { file: FOE_NOTES_FILE, reference: FOES_REFERENCE },
    chips: [],
    pinRules: [],
    pinCategories: CATEGORY_LIST,
};

function leaderOf({ counters = {} }: GameState) {
    const who = counters[LEADER];
    const name = who === undefined ? undefined : PEOPLE[who - 1];
    if (who === undefined || name === undefined) return null;
    const hp = counters[personCounter(who, 'hp')];
    const maxHp = counters[personCounter(who, 'maxHp')];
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
    const { money } = state.counters ?? {};
    const leader = leaderOf(state);
    return [
        `at ${placeName(state.locationId, context)}`,
        ...(leader ? [`led by ${leader.name}, ${leader.hp}/${leader.maxHp} HP`] : []),
        ...(money === undefined ? [] : [`$${money} on hand`]),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'EarthBound',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* a night sky over the hill, and the red of a cap */
    theme: themeFromSeeds({ base: '#1a1c3a', accent: '#ff7a66', page: ['#b7c4d8', '#8b98b3'] }),
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
