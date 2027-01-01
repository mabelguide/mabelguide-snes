import type { Catalogue, CatalogueLayout, Condition } from '@mabelguide/sdk';
import { PEOPLE, WORN_PLACES, type WornPlace } from './save.js';
import { CARRIED, STORED } from './addresses.js';
import { PHOTOGRAPH_MARKS, PHOTOGRAPHS_TAKEN, PRESENT_MARKS, PRESENTS_OPENED } from './presents.js';
import {
    carriedCounter,
    LEADER,
    personCounter,
    STORED_COUNT,
    STORED_SET,
    THINGS_READ,
    thingsSet,
} from './source.js';
import { thingPicture } from './thing-pictures.js';
import { THING_NAMES } from './things.js';

/* What each of them carries and wears, by the game's own names. A thing is drawn only under
 * whoever has it, and two alike are drawn once. */

/* always true: things come and go, and no name here tells the story */
const SAFE_TO_NAME: Condition = { ref: 'safe-to-name' };
export const HELD_CONDITIONS: Record<string, Condition> = {
    'safe-to-name': { any: [{ flag: THINGS_READ }, { not: { flag: THINGS_READ } }] },
};
const NAMES_ACROSS = 4;

const things = THING_NAMES.map((label, number) => ({ number, label })).slice(1);

const withPicture = (thing: number): { icon?: string } => {
    const icon = thingPicture(thing);
    return icon === undefined ? {} : { icon };
};
export const ITEMS: Catalogue['items'] = things.map(({ number, label }) => ({
    id: `thing_${number}`,
    label,
    ...withPicture(number),
    category: 'Things',
    revealWhen: SAFE_TO_NAME,
}));

/* the game's own numbers for what can be worn where: runs of them, the last one too */
type Runs = ReadonlyArray<readonly [from: number, to: number]>;
export const WEARABLE: Readonly<Record<WornPlace, Runs>> = {
    weapon: [
        [17, 53],
        [212, 215],
        [248, 248],
    ],
    body: [
        [54, 63],
        [194, 194],
    ],
    arms: [
        [64, 73],
        [216, 217],
    ],
    other: [
        [74, 87],
        [218, 222],
        [249, 249],
    ],
};
const PLACE_LABELS: Readonly<Record<WornPlace, string>> = {
    weapon: 'Weapon',
    body: 'Body',
    arms: 'Arms',
    other: 'Other',
};
const namesFor = (place: WornPlace): Record<string, string> =>
    Object.fromEntries(
        things
            .filter(({ number }) =>
                WEARABLE[place].some(([from, to]) => number >= from && number <= to),
            )
            .map(({ number, label }) => [String(number), label]),
    );
const WORN_NAMES = new Map(WORN_PLACES.map(place => [place, namesFor(place)]));

export const HELD_COUNTERS: Catalogue['counters'] = [
    { id: 'money', label: 'On hand', amount: true },
    { id: 'bank', label: 'In the bank', amount: true },
    { id: PRESENTS_OPENED, label: 'Presents', max: PRESENT_MARKS.length },
    { id: PHOTOGRAPHS_TAKEN, label: 'Photographs', max: PHOTOGRAPH_MARKS.length },
    { id: STORED_COUNT, label: 'With Escargo Express', max: STORED, amount: true },
    {
        id: LEADER,
        label: 'Led by',
        display: Object.fromEntries(PEOPLE.map((name, i) => [String(i + 1), name])),
        amount: true,
    },
    ...PEOPLE.flatMap((name, i): Catalogue['counters'] => {
        const id = (key: Parameters<typeof personCounter>[1]): string => personCounter(i + 1, key);
        return [
            { id: id('level'), label: 'Level', amount: true },
            { id: id('experience'), label: 'Experience', amount: true },
            { id: carriedCounter(i + 1), label: 'Things', max: CARRIED, amount: true },
            { id: id('hp'), label: 'HP', max: id('maxHp'), amount: true },
            { id: id('pp'), label: 'PP', max: id('maxPp'), amount: true },
            { id: id('maxHp'), label: `${name} Max HP`, amount: true },
            { id: id('maxPp'), label: `${name} Max PP`, amount: true },
            ...WORN_PLACES.map(place => ({
                id: id(place),
                label: PLACE_LABELS[place],
                display: WORN_NAMES.get(place) ?? {},
                amount: true as const,
            })),
        ];
    }),
];

const listOf = (id: string, title: string, set: string): CatalogueLayout => ({
    kind: 'slotGrid',
    id,
    title,
    columns: NAMES_ACROSS,
    count: false,
    /* without it an empty one is drawn as something not seen yet */
    revealWhen: SAFE_TO_NAME,
    slots: things.map(({ number }) => ({
        id: `thing_${number}`,
        when: { bit: { set, index: number >> 3, mask: 1 << (number & 7) } },
    })),
});

export const HELD_LAYOUTS: Catalogue['inventoryLayouts'] = [
    {
        kind: 'counters',
        id: 'found',
        title: 'Found',
        hideMissing: true,
        counters: [PRESENTS_OPENED, PHOTOGRAPHS_TAKEN],
    },
    ...PEOPLE.flatMap((name, i): CatalogueLayout[] => [
        {
            kind: 'counters',
            id: `person-${i + 1}`,
            title: name,
            hideMissing: true,
            revealWhen: SAFE_TO_NAME,
            counters: [...(['level', 'experience', 'hp', 'pp'] as const), ...WORN_PLACES]
                .map(key => personCounter(i + 1, key))
                .concat(carriedCounter(i + 1)),
        },
        listOf(`things-${i + 1}`, `${name} Carries`, thingsSet(i + 1)),
    ]),
    {
        kind: 'counters',
        id: 'bank',
        title: 'Bank',
        hideMissing: true,
        counters: ['bank', STORED_COUNT],
    },
    listOf('stored', 'With Escargo Express', STORED_SET),
];
