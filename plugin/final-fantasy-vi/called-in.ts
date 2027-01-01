import { ROM } from './addresses.js';
import type { Rom } from './rom.js';

/*
 * Whom a battle is against, by the cartridge: who is there as it begins, and whoever their own orders bring
 * in later. Each enemy has a list of orders, one for its turns and one for when it is hit.
 */

const BATTLE_BYTES = 15;
const IN_A_BATTLE = 6;
/* how long each order is, from 0xf0 on; one below that is a spell, and a byte */
const ORDER_BYTES = [4, 2, 4, 3, 4, 4, 4, 2, 3, 4, 4, 3, 4, 1, 1, 1] as const;
const FIRST_LONG = 0xf0;
const LIST_ENDS = 0xff;
const LISTS = 2;
/** shows or takes away places of the battle: how it looks, which it does, and a bit for each place */
const PLACES_CHANGE = 0xf5;
/* of what that does, these two bring somebody in: fresh, or as they left */
const BRINGS_IN: readonly number[] = [0, 2];

/** The places of the battle its orders can bring somebody into, a bit for each. */
function bringsInto(rom: Rom, foe: number): number {
    let at = rom.at(ROM.foeOrders, foe);
    let places = 0;
    for (let ended = 0; ended < LISTS; ) {
        const order = rom.byte(at);
        if (order === PLACES_CHANGE && BRINGS_IN.includes(rom.byte(at + 2)))
            places |= rom.byte(at + 3);
        if (order === LIST_ENDS) ended++;
        at += ORDER_BYTES[order - FIRST_LONG] ?? 1;
    }
    return places;
}

export interface Battle {
    readonly atFirst: readonly number[];
    /** nobody the battle begins with is among them */
    readonly calledIn: readonly number[];
}

export function battleOf(rom: Rom, number: number): Battle {
    const at = ROM.battles + number * BATTLE_BYTES;
    const inPlaces = (places: number): number[] =>
        Array.from({ length: IN_A_BATTLE }, (_, i) => i)
            .filter(i => (places >> i) & 1)
            .map(i => rom.byte(at + 2 + i) | (((rom.byte(at + 14) >> i) & 1) << 8));
    const first = rom.byte(at + 1);
    let there = first;
    /* whoever is brought in can bring in others */
    for (let before = 0; before !== there; ) {
        before = there;
        for (const foe of inPlaces(before)) there |= bringsInto(rom, foe);
    }
    const atFirst = inPlaces(first);
    const calledIn = [...new Set(inPlaces(there & ~first))].filter(foe => !atFirst.includes(foe));
    return { atFirst, calledIn };
}

const BET_BYTES = 4;
const BETS = 255;
/** Whom a bet at the Colosseum is fought against, for whichever thing. */
export const foesOfBets = (rom: Rom): ReadonlySet<number> =>
    new Set(Array.from({ length: BETS }, (_, bet) => rom.byte(ROM.bets + bet * BET_BYTES)));
