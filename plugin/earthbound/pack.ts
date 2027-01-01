import {
    noLabelsContext,
    themeFromSeeds,
    type Catalogue,
    type GamePack,
    type GameState,
    type PackViewContext,
    type StatusStripView,
} from '@mabelguide/sdk';
import { CARRIED } from './addresses.js';
import { BOSSES } from './bosses.js';
import { CAST_ON_MAP } from './cast.js';
import { CHIPS } from './chips.js';
import { FOE_NOTES_FILE, FOES_REFERENCE } from './foe-reference.js';
import { foeName, MET_SET } from './foes.js';
import { GAME_ID } from './game-id.js';
import { GUIDE } from './guide.js';
import { LOOKS_ON_MAP, TAB_ICONS } from './looks.js';
import { HELD_CONDITIONS, HELD_COUNTERS, HELD_LAYOUTS, ITEMS } from './held.js';
import { MANUAL, REFERENCE } from './manual.js';
import { STORY_SET } from './marks.js';
import { PHOTOGRAPHS_LIST } from './photographs.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { MENUS } from './places.js';
import { PRESENTS_LIST } from './presents-list.js';
import { PRESENT_MARKS, PRESENTS_OPENED } from './presents.js';
import { REACH_CONDITIONS } from './reach.js';
import { PEOPLE, WORN_PLACES } from './save.js';
import { ROOM_THINGS } from './room-things.js';
import {
    carriedCounter,
    FIGHTING,
    LEADER,
    LOW_SHARE,
    personCounter,
    STORED_SET,
    thingsSet,
} from './source.js';
import { THING_NAMES } from './things.js';
import { LOGO } from './title.js';

const catalogue: Catalogue = {
    items: ITEMS,
    counters: HELD_COUNTERS,
    flagSets: [STORY_SET, STORED_SET, MET_SET, ...PEOPLE.map((_, i) => thingsSet(i + 1))],
    counterRow: [{ kind: 'count', counter: 'money' }],
    inventoryLayouts: HELD_LAYOUTS,
    ...GUIDE,
    reference: REFERENCE,
    manual: MANUAL,
    conditions: { ...GUIDE.conditions, ...REACH_CONDITIONS, ...HELD_CONDITIONS },
    collectibles: [PRESENTS_LIST, PHOTOGRAPHS_LIST],
    roomThings: ROOM_THINGS,
    actorNotes: { file: FOE_NOTES_FILE, reference: FOES_REFERENCE },
    chips: CHIPS,
    pinRules: [...CAST_ON_MAP, ...LOOKS_ON_MAP],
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
        tone: leader && leader.hp <= leader.maxHp * LOW_SHARE ? 'warning' : 'normal',
    };
}

/* one who walks with him: nobody else has a number */
function personLine(name: string, who: number, { counters = {} }: GameState): string[] {
    const of = (key: Parameters<typeof personCounter>[1]): number | undefined =>
        counters[personCounter(who, key)];
    const [level, hp, maxHp, pp, maxPp] = [
        of('level'),
        of('hp'),
        of('maxHp'),
        of('pp'),
        of('maxPp'),
    ];
    if (level === undefined) return [];
    const worn = WORN_PLACES.flatMap(place => {
        const thing = of(place);
        return thing === undefined ? [] : (THING_NAMES[thing] ?? []);
    });
    const bag = counters[carriedCounter(who)];
    return [
        [
            `${name}: level ${level}, ${hp}/${maxHp} HP, ${pp}/${maxPp} PP`,
            ...(worn.length > 0 ? [`wears ${worn.join(', ')}`] : []),
            ...(bag === undefined ? [] : [`carries ${bag} of ${CARRIED} things`]),
        ].join('; '),
    ];
}

/* who is in the fight with him, and how the story's ones are beaten */
function foeLines({ flags, enemies = [] }: GameState): string[] {
    if (!flags[FIGHTING]) return [];
    return enemies.map(({ label, health }) => {
        const boss = BOSSES.find(({ numbers }) =>
            numbers.some(number => foeName(number) === label),
        );
        const left = health ? `, ${health.left} of ${health.full} HP left` : '';
        return `In the fight: ${label}${left}.${boss ? ` ${boss.how}` : ''}`;
    });
}

/** What the chat is told beside the items themselves. */
function describe(
    state: GameState,
    context: PackViewContext = noLabelsContext(catalogue),
): string[] {
    if (state.locationId === MENUS) return [];
    const { money, bank, [PRESENTS_OPENED]: opened } = state.counters ?? {};
    const leader = leaderOf(state);
    return [
        `at ${placeName(state.locationId, context)}`,
        ...(leader ? [`led by ${leader.name}, ${leader.hp}/${leader.maxHp} HP`] : []),
        ...PEOPLE.flatMap((name, i) => personLine(name, i + 1, state)),
        ...(money === undefined ? [] : [`$${money} on hand`]),
        ...(bank === undefined ? [] : [`$${bank} in the bank`]),
        ...(opened === undefined ? [] : [`${opened} of ${PRESENT_MARKS.length} presents opened`]),
        ...foeLines(state),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'EarthBound',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* a night sky over the hill, and the red of a cap */
    theme: {
        ...themeFromSeeds({ base: '#1a1c3a', accent: '#ff7a66', page: ['#b7c4d8', '#8b98b3'] }),
        tabIcons: TAB_ICONS,
        logo: LOGO,
    },
    catalogue,
    ui: { statusStrip },
    describeState: describe,
};
