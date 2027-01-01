import type { Bytes } from '@mabelguide/sdk';
import { ARMOR, armorId, goodId, GOODS, weaponId, WEAPON_FORMS, WORN } from './things.js';

/*
 * The bags: three rows of places for what is worn, with whoever wears it in the two high bits, and twelve places
 * for things, with how many in the three high bits.
 */

/** In a row, eleven places and a byte that ends it. */
const PLACES_WORN = 11;
const A_ROW = 12;
const THING_PLACES = 12;
export const BAG_BYTES = WORN.length * A_ROW + THING_PLACES;
const EMPTY = 0xff;
const PIECE = 0x3f;
const GOOD = 0x1f;
const HOW_MANY = 5;

/** How many of each thing are carried, by the thing's number: none that there is none of. */
export function goodsIn(bags: Bytes): ReadonlyMap<number, number> {
    const goods = new Map<number, number>();
    for (let i = 0; i < THING_PLACES; i++) {
        const place = bags.readUInt8(WORN.length * A_ROW + i);
        const good = place & GOOD;
        /* the game itself passes over a number it has nothing for */
        if (place === EMPTY || good >= GOODS.length) continue;
        goods.set(good, (goods.get(good) ?? 0) + (place >> HOW_MANY));
    }
    return goods;
}

/** The pieces carried, worn or not. */
export function armorIn(bags: Bytes): readonly number[] {
    const all = WORN.flatMap((_, row) =>
        Array.from({ length: PLACES_WORN }, (__, i) => bags.readUInt8(row * A_ROW + i)),
    );
    return all.filter(place => place !== EMPTY).map(place => place & PIECE);
}

const order = (a: number, b: number): number => a - b;

/** All of it by the items' ids, each once. */
export const idsOf = (bags: Bytes): string[] => [
    ...[...goodsIn(bags)]
        .filter(([, many]) => many > 0)
        .map(([good]) => good)
        .sort(order)
        .map(goodId),
    ...[...new Set(armorIn(bags))]
        .filter(piece => ARMOR.has(piece))
        .sort(order)
        .map(armorId),
];

/** A weapon's own number, from its kind and how often it was forged. */
export const weaponOf = (kind: number, forged: number): string | undefined => {
    const form = WEAPON_FORMS.find(w => w.kind === kind && w.level === forged + 1);
    return form && weaponId(form.number);
};
