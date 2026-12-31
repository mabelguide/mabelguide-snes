import { guard, type Catalogue, type CatalogueSlot, type Condition } from '@mabelguide/sdk';
import { KINDS, type KindId } from './kinds.js';
import { LIST_COUNTERS } from './lists.js';
import { ESPER_NAMES, EVERYBODY, GUESTS, ITEM_NAMES, PEOPLE } from './names.js';
import { esperPictureId, facePictureId } from './pictures.js';
import { personCounter } from './source.js';
import type { GearPlace } from './save.js';

/* What can be held and worn, by the game's own numbers and names. A slot is drawn only while it is
 * held, and a person's part only while they are in the party. */

/* always true: what the bag holds comes and goes, and no name here tells the story */
const SAFE_TO_NAME: Condition = { ref: 'safe-to-name' };
export const HELD_CONDITIONS: Record<string, Condition> = {
    'safe-to-name': { any: [{ flag: 'bagRead' }, { not: { flag: 'bagRead' } }] },
};
const COLUMNS = 6;
const IN_A_PARTY = 4;
/* wide enough for a name to be read on a phone */
const NAMES_ACROSS = 4;

const nameOf = (item: number): string => ITEM_NAMES[item] ?? `Item ${item}`;
/* Ragnarok was never drawn by the game */
const NEVER_DRAWN = ESPER_NAMES.indexOf('Ragnarok');
const ESPERS = ESPER_NAMES.map((label, i) => ({
    id: `esper_${i}`,
    label,
    ...(i === NEVER_DRAWN ? {} : { icon: esperPictureId(i) }),
}));
/* a person kept back would leave a row for each who isn't there; whoever is, he sees in the game */
const FACES = [...EVERYBODY].map(([who, { name, face }]) => ({
    id: `person_${who}`,
    label: name,
    ...(face === undefined ? {} : { icon: facePictureId(face) }),
    revealWhen: SAFE_TO_NAME,
}));

export const ITEMS: Catalogue['items'] = [
    ...KINDS.flatMap(({ title, things }) =>
        /* no picture: the game has one for each kind, and twenty rings alike say nothing */
        things.map(item => ({
            id: `item_${item}`,
            label: nameOf(item),
            category: title,
            count: `item_${item}`,
            revealWhen: SAFE_TO_NAME,
        })),
    ),
    ...ESPERS.map(esper => ({ ...esper, category: 'Espers' })),
    ...FACES.map(face => ({ ...face, category: 'People' })),
];

/* which kinds of things each place takes */
const TAKES: ReadonlyArray<readonly [GearPlace, label: string, kinds: readonly KindId[]]> = [
    ['hand', 'Right hand', ['weapons', 'shields']],
    ['otherHand', 'Left hand', ['weapons', 'shields']],
    ['head', 'Head', ['helmets']],
    ['body', 'Body', ['armor']],
    ['relic', 'Relic', ['relics']],
    ['relic2', 'Second relic', ['relics']],
];
const namesOf = (kinds: readonly KindId[]): Record<string, string> =>
    Object.fromEntries(
        KINDS.filter(({ id }) => kinds.includes(id)).flatMap(({ things }) =>
            things.map(item => [String(item), nameOf(item)]),
        ),
    );
type Names = Readonly<Record<string, string>>;
const CHOSEN = new Map(TAKES.map(([place, , kinds]): [GearPlace, Names] => [place, namesOf(kinds)]));
CHOSEN.set('esper', Object.fromEntries(ESPER_NAMES.map((name, i) => [String(i), name])));

/*
 * The app has no way for two counters to share their names, and all of them for all 31 people were
 * half of what the core waits for as it loads this game. The game's own menu lets nobody
 * change what a guest wears, nor Umaro but for his relics: they need only what they come in. None
 * of them has Magic, which is what opens the espers.
 */
const inNumbers = (names: readonly string[]): Names =>
    Object.fromEntries(
        names.map(name => {
            const item = ITEM_NAMES.indexOf(name);
            guard(item >= 0, () => `no thing is called ${name}`);
            return [String(item), name];
        }),
    );
const GUESTS_COME_IN = new Map<GearPlace, Names>([
    ['esper', {}],
    [
        'hand',
        inNumbers([
            'Punisher',
            'Crystal',
            'Mithril Pike',
            'Morning Star',
            'Mithril Claw',
            'Flail',
            'MithrilBlade',
            'Full Moon',
            'Chocobo Brsh',
            'Boomerang',
        ]),
    ],
    ['otherHand', inNumbers(['Buckler', 'Aegis Shld'])],
    ['head', inNumbers(['Magus Hat', 'Gold Helmet', 'Leather Hat'])],
    ['body', inNumbers(['Silk Robe', 'Gold Armor', 'LeatherArmor'])],
    ['relic', inNumbers(['Relic Ring', 'Atlas Armlet'])],
    ['relic2', inNumbers(['Offering'])],
]);
const UMARO = PEOPLE.indexOf('Umaro');
const UMARO_COMES_IN = new Map<GearPlace, Names>([
    ...CHOSEN,
    ['esper', {}],
    ['hand', inNumbers(['Bone Club'])],
    ['otherHand', {}],
    ['head', {}],
    ['body', inNumbers(['Snow Muffler'])],
]);

/** The names a person's counter for this place needs, by the number of what is worn. */
export function wearable(person: number, place: GearPlace): Names {
    const comesIn = person === UMARO ? UMARO_COMES_IN : GUESTS.has(person) ? GUESTS_COME_IN : CHOSEN;
    return comesIn.get(place) ?? {};
}

const countersOf = (name: string, person: number): Catalogue['counters'] => {
    const id = (key: Parameters<typeof personCounter>[1]): string => personCounter(person, key);
    return [
        { id: id('level'), label: 'Level', amount: true },
        { id: id('hp'), label: 'HP', max: id('maxHp'), amount: true },
        { id: id('mp'), label: 'MP', max: id('maxMp'), amount: true },
        { id: id('maxHp'), label: `${name} Max HP`, amount: true },
        { id: id('maxMp'), label: `${name} Max MP`, amount: true },
        { id: id('esper'), label: 'Esper', display: wearable(person, 'esper'), amount: true },
        ...TAKES.map(([place, label]) => ({
            id: id(place),
            label,
            display: wearable(person, place),
            amount: true as const,
        })),
    ];
};

export const HELD_COUNTERS: Catalogue['counters'] = [
    ...[...EVERYBODY].flatMap(([who, { name }]) => countersOf(name, who)),
    ...KINDS.flatMap(({ things }) => things).map(item => ({
        id: `item_${item}`,
        label: `${nameOf(item)} held`,
        amount: true as const,
    })),
    ...LIST_COUNTERS,
];

const heldSlot = ({ id }: { readonly id: string }): CatalogueSlot => ({ id, when: { has: id } });
/* what is held now, not a set to fill */
const gridOf = (
    id: string,
    title: string,
    held: ReadonlyArray<{ readonly id: string }>,
    columns = COLUMNS,
) => ({
    kind: 'slotGrid' as const,
    id,
    title,
    columns,
    count: false as const,
    /* without it an empty one is drawn as something not seen yet */
    revealWhen: SAFE_TO_NAME,
    slots: held.map(heldSlot),
});

export const HELD_LAYOUTS: Catalogue['inventoryLayouts'] = [
    gridOf('party', 'In the Party', FACES, IN_A_PARTY),
    ...[...EVERYBODY].map(([person, { name }]) => ({
        kind: 'counters' as const,
        id: `worn-by-${person}`,
        title: name,
        hideMissing: true,
        /* nobody else's is drawn: none of their numbers is given */
        revealWhen: SAFE_TO_NAME,
        counters: (['level', 'hp', 'mp', 'esper'] as const)
            .map(key => personCounter(person, key))
            .concat(TAKES.map(([place]) => personCounter(person, place))),
    })),
    gridOf('espers', 'Espers', ESPERS),
    {
        kind: 'counters',
        id: 'lists',
        title: 'What You Have, and What It Does',
        counters: LIST_COUNTERS.map(({ id }) => id),
        hideMissing: true,
    },
    ...[...KINDS].reverse().map(({ id, title, things }) =>
        gridOf(
            id,
            title,
            things.map(item => ({ id: `item_${item}` })),
            NAMES_ACROSS,
        ),
    ),
];
