import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { FOES_FILE, FOES_REFERENCE } from './foes.js';
import { GAME_ID } from './game-id.js';
import { GUIDE } from './guide.js';
import { COUNTERS, ITEMS, LAYOUTS } from './held.js';
import { STORY_SET } from './marks.js';
import { HEROES } from './names.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS } from './places.js';
import { heroCounter, spellSet } from './source.js';

const LOW = 0.25;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: COUNTERS,
    flagSets: [spellSet(2), spellSet(3), STORY_SET],
    counterRow: [{ kind: 'count', counter: 'money' }],
    inventoryLayouts: LAYOUTS,
    ...GUIDE,
    reference: [],
    actorNotes: { file: FOES_FILE, reference: FOES_REFERENCE },
    collectibles: [],
    chips: [],
    pinRules: [],
    pinCategories: CATEGORY_LIST,
};

interface Health {
    readonly name: string;
    readonly hp: number;
    readonly maxHp: number;
}

const healthOf = ({ counters = {} }: GameState): Health[] =>
    HEROES.flatMap((name, i) => {
        const [hp, maxHp] = [
            counters[heroCounter(i + 1, 'hp')],
            counters[heroCounter(i + 1, 'maxHp')],
        ];
        return hp === undefined || maxHp === undefined ? [] : [{ name, hp, maxHp }];
    });

/** A place's name as its map has it: none before the maps are built. */
const placeName = (id: string, context: Pick<PackViewContext, 'locationName'>): string =>
    context.locationName(id) ?? 'Maps not built yet';

function statusStrip(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): StatusStripView | null {
    if (state.locationId === MENUS) return null;
    const party = healthOf(state);
    const hp = party.map(p => `${p.hp}/${p.maxHp}`).join(' · ');
    return {
        label: placeName(state.locationId, context),
        ...(hp === '' ? {} : { detail: `${hp} HP`, detailShort: hp }),
        tone: party.some(p => p.hp <= p.maxHp * LOW) ? 'warning' : 'normal',
    };
}

/** What the chat is told beside the items themselves. */
function describe(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): string[] {
    if (state.locationId === MENUS) return [];
    const { money } = state.counters ?? {};
    return [
        `at ${placeName(state.locationId, context)}`,
        ...healthOf(state).map(({ name, hp, maxHp }) => `${name} ${hp}/${maxHp} HP`),
        ...(money === undefined ? [] : [`${money} GP`]),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'Secret of Mana',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* deep forest under a great tree, and the gold of the title */
    theme: themeFromSeeds({ base: '#12302c', accent: '#f2c14e', page: ['#a9cdb8', '#7fa893'] }),
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
