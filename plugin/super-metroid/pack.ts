import { evaluate, themeFromSeeds, type Catalogue, type GamePack, type GameState } from '@mabelguide/sdk';
import { CHIPS } from './chips.js';
import { ENEMIES_FILE, ENEMIES_REFERENCE } from './enemy-reference.js';
import { FLAG_SETS } from './flags.js';
import { GAME_ID } from './game-id.js';
import { BOSSES } from './foes.js';
import { ITEM_LAYOUTS, ITEMS, OFF_COUNTERS, PICTURE_IDS } from './items.js';
import { FOUND_COUNTERS, FOUND_LISTS } from './kinds.js';
import { MANUAL, REFERENCE } from './manual.js';
import { ITEM_PERCENT, MISSION_SECTIONS, MISSIONS } from './missions.js';
import { CATEGORY_LIST } from './pin-categories.js';
import { LOGO } from './picture-ids.js';
import { ROOMS_LIST } from './room-list.js';
import { WALKTHROUGH } from './walkthrough.js';

/* each shot of a kind she has, and how many she can carry */
const AMMO = [
    ['missiles', 'Missiles', 'missile'],
    ['superMissiles', 'Super Missiles', 'super_missile'],
    ['powerBombs', 'Power Bombs', 'power_bomb'],
] as const;

const catalogue: Catalogue = {
    items: ITEMS,
    counters: [
        { id: 'energy', label: 'Energy', icon: 'energy_tank', role: 'health', max: 'energyMax' },
        { id: 'energyMax', label: 'Energy, full', amount: true },
        {
            id: 'reserve',
            label: 'Reserve energy',
            icon: 'reserve_tank',
            max: 'reserveMax',
            amount: true,
        },
        { id: 'reserveMax', label: 'Reserve energy, full', amount: true },
        ...AMMO.flatMap(([id, label, icon]) => [
            { id, label, icon, max: `${id}Max`, amount: true as const },
            { id: `${id}Max`, label: `${label}, full`, amount: true as const },
        ]),
        ...FOUND_COUNTERS,
        ...OFF_COUNTERS,
        { id: ITEM_PERCENT, label: 'Found, of what the ending counts', amount: true },
    ],
    flagSets: FLAG_SETS,
    inventoryLayouts: [
        {
            kind: 'counters',
            id: 'carried',
            title: 'Carried',
            /* the bar above it says only how full she is */
            counters: ['energy', 'reserve', ...AMMO.map(([id]) => id)],
            hideMissing: true,
        },
        {
            kind: 'counters',
            id: 'found',
            title: 'Found in the ground',
            counters: FOUND_COUNTERS.map(({ id }) => id),
            hideMissing: true,
        },
        ...ITEM_LAYOUTS,
    ],
    missions: MISSIONS,
    missionSections: MISSION_SECTIONS,
    collectibles: [...FOUND_LISTS, ROOMS_LIST],
    reference: REFERENCE,
    actorNotes: { file: ENEMIES_FILE, reference: ENEMIES_REFERENCE },
    manual: MANUAL,
    walkthrough: WALKTHROUGH,
    chips: CHIPS,
    /* the thing itself, wherever its name is on the Map: an orb is told by no picture */
    pinRules: [...PICTURE_IDS].map(([label, icon]) => ({
        id: `picture-${icon.replaceAll('_', '-')}`,
        match: { label },
        icon,
    })),
    pinCategories: CATEGORY_LIST,
};

/** What the chat is told beside the items themselves. */
function describe(state: GameState): string[] {
    const { counters, position } = state;
    const { energy, energyMax } = counters ?? {};
    if (energy === undefined || energyMax === undefined) return [];
    const off = OFF_COUNTERS.filter(({ id }) => counters?.[id] === 1);
    const boss = BOSSES.find(
        ({ room, beaten }) => room.id === position?.roomId && evaluate(beaten, state) !== 'met',
    );
    const most = (id: string) => counters?.[`${id}Max`];
    return [
        `${energy} of ${energyMax} energy`,
        ...AMMO.filter(([id]) => most(id) !== undefined).map(
            ([id, label]) => `${counters?.[id] ?? 0} of ${most(id)} ${label}`,
        ),
        ...(off.length === 0 ? [] : [`Switched off: ${off.map(gear => gear.label).join(', ')}`]),
        ...(boss ? [`In this room is ${boss.name}. ${boss.how}`] : []),
    ];
}

export const pack: GamePack = {
    id: GAME_ID,
    title: 'Super Metroid',
    world: { unitsPerMeter: 16, northIsPositiveZ: true },
    /* the dark of a cave, and the orange of her suit */
    theme: {
        ...themeFromSeeds({ base: '#17121f', accent: '#f2913d', page: ['#b9b2c6', '#8c84a0'] }),
        logo: LOGO,
    },
    catalogue,
    describeState: describe,
};
