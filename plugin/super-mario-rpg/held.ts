import type { Catalogue, CatalogueCounter, CatalogueLayout, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { LIST_COUNTERS } from './lists.js';
import { MEMBERS, memberCounter, withHim, WORN, type MemberKey } from './members.js';
import { AGAINST, HIDDEN_FOUND, LEVEL_STEP, TO_NEXT } from './source.js';
import { KINDS, thingId, THING_NAMES, THINGS, type KindId } from './things.js';

/* What he carries, who walks with him and what each wears. A thing is drawn once he has it, and a
 * member once he has joined. */

const NAMES_ACROSS = 4;
const HIDDEN_IN_ALL = 39;

/* always true: things come and go, and no name here tells the story */
const SAFE_TO_NAME: Condition = { ref: 'safe-to-name' };
const HAS_PLAYED: Condition = { counter: withHim(0), gte: 0 };
export const HELD_CONDITIONS: Record<string, Condition> = {
    'safe-to-name': { any: [HAS_PLAYED, { not: HAS_PLAYED }] },
};

export const ITEMS: Catalogue['items'] = KINDS.flatMap(({ id, title }) =>
    THINGS[id].map(([number, label]) => ({
        id: thingId(number),
        label,
        category: title,
        revealWhen: SAFE_TO_NAME,
    })),
);

const LABELS: Readonly<Record<MemberKey, string>> = {
    level: 'Level',
    hp: 'HP',
    maxHp: 'Max HP',
    weapon: 'Weapon',
    armour: 'Armor',
    accessory: 'Accessory',
};
const DISPLAY = Object.fromEntries([...THING_NAMES].map(([n, label]) => [String(n), label]));

export const HELD_COUNTERS: readonly CatalogueCounter[] = [
    { id: 'coins', label: 'Coins', amount: true },
    { id: 'frogCoins', label: 'Frog Coins', amount: true },
    { id: 'fp', label: 'FP', max: 'maxFp', amount: true },
    { id: 'maxFp', label: 'Max FP', amount: true },
    /* a plain number: not all 39 are known by place, so the list of them can't say how many are left */
    { id: HIDDEN_FOUND, label: `Hidden chests found, of ${HIDDEN_IN_ALL}`, amount: true },
    { id: AGAINST, label: 'Whom he fights', amount: true },
    { id: TO_NEXT, label: 'To the next level', amount: true },
    { id: LEVEL_STEP, label: 'The next level takes', amount: true },
    ...MEMBERS.flatMap((name, who): CatalogueCounter[] => [
        { id: withHim(who), label: `${name} walks with you`, amount: true },
        {
            id: memberCounter(who, 'hp'),
            label: LABELS.hp,
            max: memberCounter(who, 'maxHp'),
            amount: true,
        },
        { id: memberCounter(who, 'maxHp'), label: `${name} Max HP`, amount: true },
        { id: memberCounter(who, 'level'), label: LABELS.level, amount: true },
        ...WORN.map(key => ({
            id: memberCounter(who, key),
            label: LABELS[key],
            display: DISPLAY,
            amount: true as const,
        })),
    ]),
];

const bagOf = (id: KindId, title: string): CatalogueLayout => ({
    kind: 'slotGrid',
    id: `bag-${id}`,
    title,
    columns: NAMES_ACROSS,
    count: false,
    /* without it an empty one is drawn as something not seen yet */
    revealWhen: SAFE_TO_NAME,
    slots: THINGS[id].map(([number]) => ({
        id: thingId(number),
        when: { has: thingId(number) },
    })),
});

/** the members by the game's own numbers, as they join */
const BY_JOINING = [0, 4, 3, 2, 1] as const;

export const HELD_LAYOUTS: readonly CatalogueLayout[] = [
    /* only of those who walk with him is anything read, and one with nothing isn't drawn, nor its name */
    ...BY_JOINING.map((who): CatalogueLayout => ({
        kind: 'counters',
        id: `member-${who}`,
        title: need(MEMBERS[who], 'a member'),
        hideMissing: true,
        revealWhen: SAFE_TO_NAME,
        counters: (['level', 'hp', ...WORN] as const).map(key => memberCounter(who, key)),
    })),
    {
        kind: 'counters',
        id: 'lists',
        title: 'What You Have, and What It Does',
        hideMissing: true,
        counters: LIST_COUNTERS.map(({ id }) => id),
    },
    ...KINDS.map(({ id, title }) => bagOf(id, title)),
    {
        kind: 'counters',
        id: 'journey',
        title: 'Journey',
        hideMissing: true,
        counters: [HIDDEN_FOUND],
    },
];
