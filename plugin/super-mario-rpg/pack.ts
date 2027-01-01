import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { BOSS_RULES, nameOfFight } from './boss-pins.js';
import { CHIPS } from './chips.js';
import { fightOf } from './foe-places.js';
import { FOES_FILE, FOES_REFERENCE } from './foes.js';
import { CHESTS_SET, GAME_ID, STORY_SET, WORN_SET } from './game-id.js';
import { GUIDE } from './guide.js';
import { HELD_CONDITIONS, HELD_COUNTERS, HELD_LAYOUTS, ITEMS } from './held.js';
import { HIDDEN_LIST, ITEM_GUIDE } from './item-guide.js';
import { LIST_COUNTERS, LISTS } from './lists.js';
import { TAB_ICONS } from './looks.js';
import { MANUAL, MANUAL_PAGES } from './manual.js';
import { memberCounter, MEMBERS, withHim, WORN } from './members.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS, WORLD } from './places.js';
import { AGAINST, FIGHTING, LEVEL_STEP, TO_NEXT } from './source.js';
import { THING_NAMES } from './things.js';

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
    reference: [...MANUAL_PAGES],
    manual: MANUAL,
    chips: [...CHIPS],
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

/* each who walks with him, as Items has them */
function partyLines({ counters = {} }: GameState): string[] {
    return MEMBERS.flatMap((name, who) => {
        const [level, hp, maxHp] = (['level', 'hp', 'maxHp'] as const).map(key => counters[memberCounter(who, key)]);
        if (counters[withHim(who)] !== 1 || level === undefined) return [];
        const worn = WORN.flatMap(key => THING_NAMES.get(counters[memberCounter(who, key)] ?? -1) ?? []);
        return [
            [
                `${name}: level ${level}`,
                ...(hp === undefined || maxHp === undefined ? [] : [`${hp}/${maxHp} HP`]),
                ...(worn.length > 0 ? [`wears ${worn.join(', ')}`] : []),
            ].join('; '),
        ];
    });
}

/* whom he fights, and how one of the story's is beaten */
function fightLines({ flags, enemies = [], counters = {} }: GameState): string[] {
    if (!flags[FIGHTING]) return [];
    const boss = fightOf(counters[AGAINST] ?? 0);
    return [
        ...enemies.map(({ label, health }) => {
            const left = health ? `, ${health.left} of ${health.full} HP left` : '';
            return `In the fight: ${label}${left}`;
        }),
        ...(boss ? [`The fight with ${nameOfFight(boss)}: ${boss.tip}`] : []),
    ];
}

/** What the chat is told beside the items themselves. */
function describe(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): string[] {
    if (state.locationId === MENUS) return [];
    const { coins, frogCoins, fp, maxFp } = state.counters ?? {};
    return [
        `at ${placeName(state.locationId, context)}`,
        ...partyLines(state),
        ...(fp === undefined || maxFp === undefined ? [] : [`${fp}/${maxFp} FP, shared by all`]),
        ...(coins === undefined ? [] : [`${coins} coins`]),
        ...(frogCoins === undefined ? [] : [`${frogCoins} Frog Coins`]),
        ...fightLines(state),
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
