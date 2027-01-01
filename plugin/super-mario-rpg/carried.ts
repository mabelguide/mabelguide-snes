import type { Bytes } from '@mabelguide/sdk';

/* What a saved game holds first, as the running game keeps it: the five, the bag and the coins. */

const MEMBERS = 5;
const MEMBER_BYTES = 20;
/* what can be worn, what can be used, and what is kept for the story: one after the other */
const BAG = { at: 0x64, places: 30 + 30 + 15 } as const;
const COINS_AT = 0xaf;
/** up to and with the Frog Coins */
export const CARRIED_BYTES = 0xb5;

/* a place in the bag, or on somebody, with nothing in it */
const NOTHING = 0xff;
/* what the menu throws things away with: it is among what can be used from the start, and no list shows it */
const WASTE_BASKET = 160;

export interface Member {
    readonly level: number;
    readonly hp: number;
    readonly maxHp: number;
    /** all he was ever given */
    readonly experience: number;
    readonly weapon: number | null;
    readonly armour: number | null;
    readonly accessory: number | null;
}

export interface Carried {
    /** by their own numbers, whether they walk with him or not */
    readonly members: readonly Member[];
    /** things by number, as often as he has them */
    readonly bag: readonly number[];
    readonly coins: number;
    readonly fp: number;
    readonly maxFp: number;
    readonly frogCoins: number;
}

const thingIn = (place: number): number | null => (place === NOTHING ? null : place);

export function readCarried(bytes: Bytes): Carried {
    const members = Array.from({ length: MEMBERS }, (_, who): Member => {
        const at = who * MEMBER_BYTES;
        return {
            level: bytes.readUInt8(at),
            hp: bytes.readUInt16LE(at + 1),
            maxHp: bytes.readUInt16LE(at + 3),
            experience: bytes.readUInt16LE(at + 10),
            weapon: thingIn(bytes.readUInt8(at + 12)),
            armour: thingIn(bytes.readUInt8(at + 13)),
            accessory: thingIn(bytes.readUInt8(at + 14)),
        };
    });
    const bag = Array.from({ length: BAG.places }, (_, i) => bytes.readUInt8(BAG.at + i));
    return {
        members,
        bag: bag.filter(thing => thing !== NOTHING && thing !== WASTE_BASKET),
        coins: bytes.readUInt16LE(COINS_AT),
        fp: bytes.readUInt8(COINS_AT + 2),
        maxFp: bytes.readUInt8(COINS_AT + 3),
        frogCoins: bytes.readUInt16LE(COINS_AT + 4),
    };
}
