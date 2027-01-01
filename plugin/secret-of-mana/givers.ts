import type { Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { both, mayName } from './been.js';
import { FIGHTS } from './boss-fights.js';
import { partOf, placeName } from './gazetteer.js';
import {
    DWARF_ELDER,
    GIFT_MARKS,
    giftPin,
    ISLANDER,
    KAKKARA_KING,
    PALACE_KNIGHT,
} from './guide.js';
import type { Had } from './keepers.js';
import { atLeast, from, within } from './marks.js';
import { SPELLS, SPIRITS } from './names.js';
import type { Goal } from './steps.js';
import { goodId } from './things.js';

/*
 * What is given once, and where: the spirits' magic, and the few things of a chest or of somebody. Who stands there
 * and what sets it off is the cartridge's; `cartridge.test.ts` goes from here to it and back.
 */

/* each spirit's own mark; at 2 it has given what it gives */
const HAS_GIVEN = 2;
/* in the spirits' order */
export const SPIRITS_AT: readonly (Goal & { mark: number })[] = [
    { map: 276, event: 0x22e, mark: 0xa8 },
    { map: 278, event: 0x581, mark: 0xa9 },
    { map: 194, event: 0x38c, mark: 0xaa },
    { map: 273, event: 0x252, mark: 0xab },
    { map: 351, event: 0x584, mark: 0xae },
    { map: 431, event: 0x4b5, mark: 0xaf },
    { map: 375, event: 0x586, mark: 0xad },
    { map: 120, event: 0x587, mark: 0xac },
];
const given = (mark: number): Condition => atLeast(mark, HAS_GIVEN);

/** Holds once a spirit has given its magic: by its place in the spirits' order. */
export const spiritGave = (spirit: number): Condition =>
    given(need(SPIRITS_AT[spirit], `no spirit ${spirit}`).mark);

/** After the fight in his hall he has an orb for them. */
export const TASNICA_KING = { map: 51, event: 0x2d5 } as const;

/** Everybody marked as one with a gift: there from `from` on, and ticked once `over`. */
export const GIFTS: readonly (Goal & { over: Condition; from?: Condition })[] = [
    { ...ISLANDER, over: GIFT_MARKS.tail },
    { ...KAKKARA_KING, over: GIFT_MARKS.belt, from: GIFT_MARKS.tail },
    { ...DWARF_ELDER, over: GIFT_MARKS.mallet, from: atLeast(0x1e, 5) },
    {
        ...PALACE_KNIGHT,
        over: GIFT_MARKS.palaceOrb,
        from: within({ mark: 0x1e, least: 5, most: 7 }),
    },
    { ...TASNICA_KING, over: atLeast(0x3c, 5), from: atLeast(0x3c, 4) },
    ...SPIRITS_AT.map(({ map, event, mark }, spirit) => ({
        map,
        event,
        over: given(mark),
        /* this one comes only once the seed beside it is at rest */
        ...(spirit === 0 ? { from: atLeast(mark, 1) } : {}),
    })),
];

interface Given {
    readonly items: readonly string[];
    readonly map: number;
    readonly pinId: string;
    readonly says: string;
    readonly over: Condition;
}

/** Given at the end of a fight, where the boss is marked once he is beaten. */
function afterFight(kind: number, items: readonly string[], says: string): Given {
    const { map, past } = need(
        FIGHTS.find(one => one.kind === kind),
        `no fight with ${kind}`,
    );
    return { items, map, pinId: `boss-${kind}`, says, over: within(past) };
}

const MANA_MAGIC = ['spell-2-5-2', 'spell-3-5-2'];
const OF_THE_FORTRESS = 121;
const OF_THE_BRIDGE = 100;
export const GIVEN: readonly Given[] = [
    ...SPIRITS_AT.map((at, spirit) => ({
        items: SPELLS.filter(({ id, index }) => index === spirit && !MANA_MAGIC.includes(id)).map(
            ({ id }) => id,
        ),
        map: at.map,
        pinId: giftPin(at),
        says: `${need(SPIRITS[spirit], `no spirit ${spirit}`).name} gives it`,
        over: given(at.mark),
    })),
    afterFight(OF_THE_FORTRESS, MANA_MAGIC, 'Dryad gives it after the fight'),
    afterFight(OF_THE_BRIDGE, [goodId(7)], 'The king of Matango gives it after the fight'),
    {
        items: [goodId(6)],
        map: 289,
        pinId: 'chest-289-1671',
        says: 'In a chest',
        over: within(from(0xd7, 1)),
    },
    {
        items: [goodId(8)],
        map: KAKKARA_KING.map,
        pinId: giftPin(KAKKARA_KING),
        says: 'The king gives it',
        over: GIFT_MARKS.belt,
    },
    {
        items: [goodId(9)],
        map: DWARF_ELDER.map,
        pinId: giftPin(DWARF_ELDER),
        says: 'The dwarves’ elder gives it',
        over: GIFT_MARKS.mallet,
    },
];

const placeOf = ({ map }: Given): string => need(partOf(map), `map ${map} is in no place`).place;
const givenName = ({ pinId }: Given): string => `had-${pinId}`;
/** When each is told of, by name, as the keepers' are: once it was given. */
export const GIVEN_CONDITIONS: Readonly<Record<string, Condition>> = Object.fromEntries(
    GIVEN.map(one => [givenName(one), both([mayName(placeOf(one)), one.over])] as const),
);

/** Where a thing that is had once was given: none for one that is sold or forged. */
export const givenAt = (item: string): Had[] =>
    GIVEN.filter(({ items }) => items.includes(item)).map(one => {
        const place = placeOf(one);
        return {
            place: placeName(place) ?? place,
            says: one.says,
            when: { ref: givenName(one) },
            pin: { pinId: one.pinId, locationId: place },
        };
    });
