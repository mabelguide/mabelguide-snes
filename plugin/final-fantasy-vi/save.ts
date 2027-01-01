import type { Bytes } from '@mabelguide/sdk';
import { CHEST_BYTES, EVENT_BYTES, MET_BYTES, SAVE, SAVE_BYTES } from './addresses.js';
import { JOINED } from './flags.js';
import { ESPER_NAMES, PEOPLE, SPELL_NAMES } from './names.js';

/*
 * The save as the game has it in memory while it runs, which is also what it writes to the
 * cartridge at a save point. One reading of it for both.
 */

export interface Member {
    /** who they are, by the game's number: a guest stands in another's record under their own */
    readonly who: number;
    /** which of the save's records is theirs now */
    readonly record: number;
    readonly level: number;
    readonly hp: number;
    readonly maxHp: number;
    readonly mp: number;
    readonly maxMp: number;
    /** all of it, since the first level */
    readonly experience: number;
    /** what they wear, by its number, and the esper they have on: a place with nothing isn't there */
    readonly gear: Readonly<Partial<Record<GearPlace, number>>>;
}

export const GEAR_PLACES = [
    'esper',
    'hand',
    'otherHand',
    'head',
    'body',
    'relic',
    'relic2',
] as const;
export type GearPlace = (typeof GEAR_PLACES)[number];

export interface Save {
    readonly party: readonly Member[];
    /** what everybody has on who ever joined, in the party now or not: it isn't in the bag */
    readonly worn: readonly number[];
    readonly gil: number;
    /** how many of each thing the bag holds, by its number */
    readonly items: ReadonlyMap<number, number>;
    readonly espers: readonly number[];
    readonly chests: readonly number[];
    readonly events: readonly number[];
    /** a bit for each battle fought that can come again */
    readonly met: readonly number[];
    /** the spells somebody has learned to the end */
    readonly spells: readonly number[];
}

const RECORDS = 16;
const RECORD_BYTES = 37;
const OF_RECORD = { who: 0, level: 8, hp: 9, maxHp: 11, mp: 13, maxMp: 15, experience: 17, gear: 0x1e } as const;
const PLACES_IN_BAG = 256;
const NO_ITEM = 0xff;
/* the first twelve can learn spells: how far each has come with each, or this once it is theirs */
const LEARNERS = 12;
const LEARNED = 0xff;

/* a person's byte: which party they are in, and where they stand in it */
const PARTY = 0x07;
const PLACE = 0x18;

/* the two top bits say what gear adds to it: an eighth, a quarter, a half */
const MOST = 0x3fff;
const ADDS = [0, 1 / 4, 1 / 2, 1 / 8] as const;
const HIGHEST_HP = 9999;
const HIGHEST_MP = 999;

function mostOf(word: number, highest: number): number {
    const most = word & MOST;
    return Math.min(highest, most + Math.floor(most * (ADDS[word >> 14] ?? 0)));
}

/** Everybody the save has a record of, and how each stands: in a party, or at rest. */
function recordsIn(save: Bytes): Array<{ readonly standing: number; readonly member: Member }> {
    const word = (at: number): number => save.readUInt16LE(at);
    return Array.from({ length: RECORDS }, (_, i) => {
        const at = SAVE.people + i * RECORD_BYTES;
        const member: Member = {
            record: i,
            who: save.readUInt8(at + OF_RECORD.who),
            level: save.readUInt8(at + OF_RECORD.level),
            hp: word(at + OF_RECORD.hp),
            maxHp: mostOf(word(at + OF_RECORD.maxHp), HIGHEST_HP),
            mp: word(at + OF_RECORD.mp),
            maxMp: mostOf(word(at + OF_RECORD.maxMp), HIGHEST_MP),
            experience: word(at + OF_RECORD.experience) + (save.readUInt8(at + OF_RECORD.experience + 2) << 16),
            gear: Object.fromEntries(
                GEAR_PLACES.map(
                    (place, n) => [place, save.readUInt8(at + OF_RECORD.gear + n)] as const,
                ).filter(([, worn]) => worn !== NO_ITEM),
            ),
        };
        return { standing: save.readUInt8(SAVE.party + i), member };
    });
}

/* the game's own shops count what everybody has on who ever joined; a guest takes theirs along */
const hasJoined = (save: Bytes, { who, record }: Member): boolean =>
    who < PEOPLE.length &&
    ((save.readUInt8(SAVE.events + ((JOINED + record) >> 3)) >> (record & 7)) & 1) === 1;

export function readSave(save: Bytes): Save {
    const partyNow = save.readUInt8(SAVE.partyNow);
    const records = recordsIn(save);
    const inParty = records.filter(
        ({ standing }) => partyNow !== 0 && (standing & PARTY) === partyNow,
    );
    const items = new Map<number, number>();
    for (let i = 0; i < PLACES_IN_BAG; i++) {
        const item = save.readUInt8(SAVE.items + i);
        const amount = save.readUInt8(SAVE.amounts + i);
        if (item !== NO_ITEM && amount > 0) items.set(item, (items.get(item) ?? 0) + amount);
    }
    const part = (at: number, length: number): number[] => [...save.data.subarray(at, at + length)];
    return {
        party: inParty
            .sort((a, b) => (a.standing & PLACE) - (b.standing & PLACE))
            .map(({ member }) => member),
        worn: records.flatMap(({ member }) =>
            hasJoined(save, member)
                ? Object.entries(member.gear).flatMap(([place, item]) =>
                      place === 'esper' ? [] : [item],
                  )
                : [],
        ),
        gil: save.readUInt16LE(SAVE.gil) + (save.readUInt8(SAVE.gil + 2) << 16),
        items,
        espers: ESPER_NAMES.flatMap((_, i) =>
            (save.readUInt8(SAVE.espers + (i >> 3)) >> (i & 7)) & 1 ? [i] : [],
        ),
        chests: part(SAVE.chests, CHEST_BYTES),
        events: part(SAVE.events, EVENT_BYTES),
        met: part(SAVE.met, MET_BYTES),
        spells: SPELL_NAMES.flatMap((_, spell) =>
            Array.from({ length: LEARNERS }, (__, person) =>
                save.readUInt8(SAVE.spells + person * SPELL_NAMES.length + spell),
            ).includes(LEARNED)
                ? [spell]
                : [],
        ),
    };
}

/** Whether 0xA00 bytes of the cartridge's memory are a save: its sum is in its last two. */
export function isWholeSave(save: Bytes): boolean {
    let sum = 0;
    for (let i = 0; i < SAVE.checksum; i++) sum = (sum + save.readUInt8(i)) & 0xffff;
    return save.length === SAVE_BYTES && sum === save.readUInt16LE(SAVE.checksum);
}
