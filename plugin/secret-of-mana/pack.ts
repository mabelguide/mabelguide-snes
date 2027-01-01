import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { KEPT_PICTURES } from './kept-pictures.js';
import { CHIPS } from './chips.js';
import { FOES_FILE, FOES_REFERENCE } from './foes.js';
import { GAME_ID } from './game-id.js';
import { GUIDE } from './guide.js';
import { COUNTERS, ITEMS, LAYOUTS, LEVEL_PROGRESS } from './held.js';
import { ITEM_GUIDE } from './item-guide.js';
import { GIVEN_CONDITIONS } from './givers.js';
import { HAD_CONDITIONS } from './keepers.js';
import { LISTS } from './lists.js';
import { TAB_ICONS } from './looks.js';
import { MANUAL, MANUAL_PAGES } from './manual.js';
import { FIGHT_SET } from './boss-fights.js';
import { STORY_SET } from './marks.js';
import { HEROES, SPELLS } from './names.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS } from './places.js';
import { goodCounter, heroCounter, spellSet } from './source.js';
import { ROOM_THINGS } from './usables.js';
import { ARMOR, GOODS, WEAPON_FORMS } from './things.js';

const LOW = 0.25;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: COUNTERS,
    flagSets: [spellSet(2), spellSet(3), STORY_SET, FIGHT_SET],
    counterRow: [{ kind: 'count', counter: 'money' }],
    levelProgress: LEVEL_PROGRESS,
    itemGuide: [...ITEM_GUIDE],
    inventoryLayouts: LAYOUTS,
    ...GUIDE,
    conditions: { ...GUIDE.conditions, ...HAD_CONDITIONS, ...GIVEN_CONDITIONS },
    reference: [...MANUAL_PAGES],
    manual: MANUAL,
    roomThings: [...ROOM_THINGS],
    actorNotes: { file: FOES_FILE, reference: FOES_REFERENCE },
    collectibles: [...LISTS],
    chips: [...CHIPS],
    pinRules: KEPT_PICTURES,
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

/** "Hero: level 3; 40/60 HP; has the Rusty Sword in hand; wears Overalls" */
function heroLines({ counters = {} }: GameState): string[] {
    return HEROES.flatMap((name, i) => {
        const of = (key: Parameters<typeof heroCounter>[1]): number | undefined =>
            counters[heroCounter(i + 1, key)];
        const [hp, maxHp, mp, maxMp, level] = [
            of('hp'),
            of('maxHp'),
            of('mp'),
            of('maxMp'),
            of('level'),
        ];
        if (hp === undefined || maxHp === undefined) return [];
        const weapon = WEAPON_FORMS.find(({ number }) => number === of('weapon'));
        const worn = (['head', 'body', 'arms'] as const).flatMap(
            key => ARMOR.get(of(key) ?? 0) ?? [],
        );
        const all = [
            ...(level === undefined ? [] : [`level ${level}`]),
            `${hp}/${maxHp} HP`,
            ...(mp === undefined || maxMp === undefined || maxMp === 0
                ? []
                : [`${mp}/${maxMp} MP`]),
            ...(weapon ? [`has the ${weapon.name} in hand`] : []),
            ...(worn.length > 0 ? [`wears ${worn.join(', ')}`] : []),
        ];
        return [`${name}: ${all.join('; ')}`];
    });
}

function carriedLines({ counters = {}, inventory = [] }: GameState): string[] {
    const goods = GOODS.flatMap((name, good) => {
        const many = counters[goodCounter(good)] ?? 0;
        return many > 0 ? [many > 1 ? `${name} x${many}` : name] : [];
    });
    const spells = SPELLS.filter(({ id }) => inventory.includes(id)).map(({ label }) => label);
    return [
        ...(goods.length > 0 ? [`carries ${goods.join(', ')}`] : []),
        ...(spells.length > 0 ? [`knows the spells ${[...new Set(spells)].join(', ')}`] : []),
    ];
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
        ...heroLines(state),
        ...(money === undefined ? [] : [`${money} GP`]),
        ...carriedLines(state),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'Secret of Mana',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* deep forest under a great tree, and the gold of the title */
    theme: {
        ...themeFromSeeds({ base: '#12302c', accent: '#f2c14e', page: ['#a9cdb8', '#7fa893'] }),
        tabIcons: TAB_ICONS,
    },
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
