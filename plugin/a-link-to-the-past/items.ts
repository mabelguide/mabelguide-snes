import type { Catalogue, CatalogueSlot } from '@mabelguide/sdk';
import { SAVE } from './addresses.js';
import { IN_A_DUNGEON } from './flags.js';

/*
 * What the player holds, by the byte of the save that says so, and where Items draws it. A byte is
 * a level: 0 is nothing yet, and each level after it is another thing in the same place.
 */

type Item = Catalogue['items'][number];
type Form = readonly [id: string, label: string];

interface Held {
    readonly at: number;
    /** what each level from 1 is; a level that adds nothing new repeats the one before it */
    readonly levels: readonly Form[];
}

const item = (offset: number, ...levels: Form[]): Held => ({ at: SAVE.items + offset, levels });
const BOW: Form = ['bow', 'Bow'];
const SILVER: Form = ['silver_bow', 'Bow and silver arrows'];
const FLUTE: Form = ['flute', 'Flute'];

/** The game's own Y button menu, in its order, less the bottles. */
const TOOLS: readonly Held[] = [
    item(0x00, BOW, BOW, SILVER, SILVER),
    item(0x01, ['boomerang', 'Boomerang'], ['magical_boomerang', 'Magical boomerang']),
    item(0x02, ['hookshot', 'Hookshot']),
    item(0x04, ['mushroom', 'Mushroom'], ['magic_powder', 'Magic powder']),
    item(0x05, ['fire_rod', 'Fire rod']),
    item(0x06, ['ice_rod', 'Ice rod']),
    item(0x07, ['bombos', 'Bombos medallion']),
    item(0x08, ['ether', 'Ether medallion']),
    item(0x09, ['quake', 'Quake medallion']),
    item(0x0a, ['lamp', 'Lamp']),
    item(0x0b, ['magic_hammer', 'Magic hammer']),
    item(0x0c, ['shovel', 'Shovel'], FLUTE, FLUTE),
    item(0x0d, ['bug_net', 'Bug-catching net']),
    item(0x0e, ['book_of_mudora', 'Book of Mudora']),
    item(0x10, ['cane_of_somaria', 'Cane of Somaria']),
    item(0x11, ['cane_of_byrna', 'Cane of Byrna']),
    item(0x12, ['magic_cape', 'Magic cape']),
];
/* a mirror at either level */
const MIRROR: Held = item(0x13, ['magic_mirror', 'Magic mirror'], ['magic_mirror', 'Magic mirror']);

const WORN: readonly Held[] = [
    {
        at: SAVE.sword,
        levels: [
            ['fighters_sword', 'Fighter’s sword'],
            ['master_sword', 'Master sword'],
            ['tempered_sword', 'Tempered sword'],
            ['golden_sword', 'Golden sword'],
        ],
    },
    {
        at: SAVE.shield,
        levels: [
            ['fighters_shield', 'Fighter’s shield'],
            ['red_shield', 'Red shield'],
            ['mirror_shield', 'Mirror shield'],
        ],
    },
];
/* worn from the start: level 0 is the green one */
const MAIL: readonly Form[] = [
    ['green_mail', 'Green mail'],
    ['blue_mail', 'Blue mail'],
    ['red_mail', 'Red mail'],
];
const ABILITIES: readonly Held[] = [
    item(0x15, ['pegasus_boots', 'Pegasus boots']),
    item(0x14, ['power_glove', 'Power glove'], ['titans_mitt', 'Titan’s mitt']),
    item(0x16, ['flippers', 'Zora’s flippers']),
    item(0x17, ['moon_pearl', 'Moon pearl']),
];
/** the bits of the pendants byte */
const PENDANTS: ReadonlyArray<readonly [bit: number, ...Form]> = [
    [4, 'pendant_of_courage', 'Pendant of Courage'],
    [2, 'pendant_of_power', 'Pendant of Power'],
    [1, 'pendant_of_wisdom', 'Pendant of Wisdom'],
];
/* a bottle's byte says what is in it, from an empty one on */
const BOTTLES = 4;
const EMPTY_BOTTLE = 2;
const EMPTY = 'empty_bottle';
const IN_BOTTLES: readonly Form[] = [
    [EMPTY, 'Empty bottle'],
    ['red_potion', 'Red potion'],
    ['green_potion', 'Green potion'],
    ['blue_potion', 'Blue potion'],
    ['bottled_fairy', 'Fairy'],
    ['bottled_bee', 'Bee'],
    ['bottled_good_bee', 'Good bee'],
];
export const bottleCount = (id: string): string => `${id}_count`;

/** what he has found of the dungeon he is in: the source says when (dungeonThingsOf) */
export const IN_DUNGEON = {
    map: ['dungeon_map', 'Dungeon map'],
    compass: ['compass', 'Compass'],
    bigKey: ['big_key', 'Big key'],
    smallKeys: ['small_key', 'Small key'],
} as const satisfies Record<string, Form>;

const HELD = [...TOOLS, MIRROR, ...WORN, ...ABILITIES];
const once = (forms: readonly Form[]): Form[] => [...new Map(forms).entries()];
const formsOf = (held: readonly Held[]): Form[] => once(held.flatMap(h => h.levels));
const PENDANT_FORMS = PENDANTS.map(([, id, label]): Form => [id, label]);

/* each is drawn as the game's own menu draws it (item-pictures.ts) */
const pictured = ([id, label]: Form): Item => ({ id, label, icon: id });
const { smallKeys, ...ONE_A_DUNGEON } = IN_DUNGEON;

/* every dungeon has these: named in any, found or not */
const inDungeon = (form: Form): Item => ({
    ...pictured(form),
    revealWhen: { flag: IN_A_DUNGEON },
});

export const ITEMS: Item[] = [
    ...[...formsOf(HELD), ...MAIL, ...PENDANT_FORMS].map(pictured),
    ...Object.values(ONE_A_DUNGEON).map(inDungeon),
    { ...inDungeon(smallKeys), count: 'keys' },
    ...IN_BOTTLES.map(form => ({ ...pictured(form), count: bottleCount(form[0]) })),
];

/** The things that say he has had this one: itself, and what has taken its place since. */
export function hadBy(id: string): string[] {
    /* what fills a bottle tells of no other filling, only that he has a bottle */
    if (id === EMPTY) return IN_BOTTLES.map(([of]) => of);
    const chain = [...HELD.map(h => h.levels), MAIL].find(c => c.some(([of]) => of === id));
    const ids = once(chain ?? [[id, '']]).map(([of]) => of);
    return ids.slice(ids.indexOf(id));
}

/** Each thing's place in the game's own lists of pictures: whose list, and which level of it. */
export const PICTURE_LEVELS: ReadonlyMap<string, { of: string; level: number }> = new Map([
    ...HELD.flatMap(({ levels }) =>
        levels.map(([id], i) => [id, { of: levels[0]?.[0] ?? id, level: i + 1 }] as const),
    ),
    ...MAIL.map(([id], level) => [id, { of: MAIL[0]?.[0] ?? id, level }] as const),
    ...IN_BOTTLES.map(([id], i) => [id, { of: EMPTY, level: EMPTY_BOTTLE + i }] as const),
    ...PENDANT_FORMS.map(([id]) => [id, { of: id, level: 1 }] as const),
    ...Object.values(ONE_A_DUNGEON).map(([id]) => [id, { of: id, level: 0 }] as const),
]);

/** What the save holds: the ids of the things, and how many bottles of each kind. */
export function readItems(at: (offset: number) => number): {
    held: string[];
    bottles: Record<string, number>;
} {
    const held = HELD.flatMap(({ at: offset, levels }) => {
        /* a sword at the smith's is a level no list has: it isn't held */
        const form = levels[at(offset) - 1];
        return form ? [form[0]] : [];
    });
    const mail = MAIL[at(SAVE.armour)];
    if (mail) held.push(mail[0]);
    for (const [bit, id] of PENDANTS) if ((at(SAVE.pendants) & bit) !== 0) held.push(id);
    const bottles: Record<string, number> = {};
    for (let i = 0; i < BOTTLES; i++) {
        const form = IN_BOTTLES[at(SAVE.bottles + i) - EMPTY_BOTTLE];
        if (!form) continue;
        const count = bottleCount(form[0]);
        bottles[count] = (bottles[count] ?? 0) + 1;
        if (bottles[count] === 1) held.push(form[0]);
    }
    return { held, bottles };
}

export const BOTTLE_COUNTERS: Catalogue['counters'] = IN_BOTTLES.map(([id, label]) => ({
    id: bottleCount(id),
    label,
    amount: true,
}));

const slotOf = (forms: readonly Form[]): CatalogueSlot[] => {
    const [first, ...rest] = once(forms).map(([id]) => id);
    if (first === undefined) return [];
    return rest.length === 0 ? [first] : [{ chain: [first, ...rest] }];
};
const slotsOf = (held: readonly Held[]): CatalogueSlot[] => held.flatMap(h => slotOf(h.levels));
/* a heading with nothing under it yet tells of what is to come */
const onceHeld = (forms: readonly Form[]) => ({
    revealWhen: { any: forms.map(([has]) => ({ has })) },
});
/** how often the bags for bombs and arrows were made bigger */
export const BAG_COUNTERS = { bombs: 'bombBag', arrows: 'quiver' } as const;
const COLUMNS = 4;

export const ITEM_LAYOUTS: Catalogue['inventoryLayouts'] = [
    {
        kind: 'slotGrid',
        id: 'in-dungeon',
        title: 'In this dungeon',
        columns: COLUMNS,
        count: false,
        /* gone as he leaves: outside none of it is his */
        slots: Object.values(IN_DUNGEON).map(([id]) => ({ id, when: { flag: IN_A_DUNGEON } })),
        /* no secret, so that outside it is gone, not a question mark */
        revealWhen: { counter: 'rupees', gte: 0 },
    },
    {
        kind: 'slotGrid',
        id: 'worn',
        title: 'Equipment',
        columns: COLUMNS,
        count: false,
        slots: [...slotsOf(WORN), ...slotOf(MAIL)],
        /* some mail is always worn in play: held back on the title, where nothing is read */
        ...onceHeld([...formsOf(WORN), ...MAIL]),
    },
    {
        kind: 'slotGrid',
        id: 'tools',
        title: 'Items',
        columns: COLUMNS,
        slots: slotsOf([...TOOLS, MIRROR]),
        ...onceHeld(formsOf([...TOOLS, MIRROR])),
    },
    {
        kind: 'slotGrid',
        id: 'bottles',
        title: 'Bottles',
        columns: COLUMNS,
        count: false,
        slots: IN_BOTTLES.map(([id]) => ({ id, when: { has: id } })),
        ...onceHeld(IN_BOTTLES),
    },
    {
        kind: 'slotGrid',
        id: 'abilities',
        title: 'Always with you',
        columns: COLUMNS,
        slots: slotsOf(ABILITIES),
        ...onceHeld(formsOf(ABILITIES)),
    },
    {
        kind: 'slotGrid',
        id: 'pendants',
        title: 'Pendants',
        columns: COLUMNS,
        slots: PENDANTS.map(([, id]) => id),
        ...onceHeld(PENDANT_FORMS),
    },
];
