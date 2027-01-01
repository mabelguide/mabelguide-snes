import type { Cartridge } from '../console/rom.js';
import type { Thing } from './rooms.js';
import { thingNameOf } from './text.js';

/*
 * What a chest holds. Its event goes on in one of three that open a chest, and the chest's own number
 * means another thing in each; the events that decide by more than that number are left out.
 */

/** the three that open one: for what the game keeps no thing of, for a thing, and for coins */
export const OPENS = { kind: 3072, thing: 3073, coins: 3074 } as const;
/** one that looks like the others and is no chest to the game: its event gives the thing itself, and sets a
 *  mark of the story for it */
export const LIKE_A_CHEST = { event: 2604, thing: 28, mark: '708F.5' } as const;
export const BY_KIND: readonly number[] = [32, 511, 1538, 1547, 1781, 1793, 1822, 2232, 2310, 3150, 3317];
export const BY_THING: readonly number[] = [1354, 1546, 1823, 1841, 3247, 3310, 3748];
const COINS = 34;
/** several chests of a room have the one event: a number from 0x80 on is one with coins */
export const KIND_OR_COINS: readonly number[] = [1812, 3152];
const FIRST_COINS = 0x80;
/** where the event names it and not the chest: a thing by its number, or what it is */
const BY_EVENT: ReadonlyMap<number, number | string> = new Map<number, number | string>([
    [2585, 108],
    [3623, 'Frog Coin'],
    [3625, 'Frog Coin'],
    [3674, 'Flower'],
    [3682, 'Flower'],
    [3709, 'Frog Coin'],
    [3710, 'Frog Coin'],
    [3818, 'Coins'],
    [3819, 'Flower'],
    [3820, 'Recovery Mushroom'],
    [3832, 'Flower'],
    [3833, 'Flower'],
]);
const KINDS: ReadonlyMap<number, string> = new Map([
    [0, 'Recovery Mushroom'],
    [1, 'Star'],
    [2, 'Flower'],
    [3, 'Frog Coin'],
]);

/** The number of the thing in it, if it is one he can carry. */
export const thingHeldBy = ({ event, holds }: Pick<Thing, 'event' | 'holds'>): number | undefined => {
    if (BY_THING.includes(event)) return holds;
    const own = BY_EVENT.get(event);
    return typeof own === 'number' ? own : undefined;
};

/** What is in a chest, where its event says so plainly. */
export function heldBy(rom: Cartridge, chest: Pick<Thing, 'event' | 'holds'>): string | undefined {
    const { event, holds } = chest;
    const thing = thingHeldBy(chest);
    if (thing !== undefined) return thingNameOf(rom, thing);
    const own = BY_EVENT.get(event);
    if (typeof own === 'string') return own;
    const isCoins = event === COINS || (KIND_OR_COINS.includes(event) && holds >= FIRST_COINS);
    if (isCoins) return 'Coins';
    return BY_KIND.includes(event) || KIND_OR_COINS.includes(event) ? KINDS.get(holds >> 4) : undefined;
}
