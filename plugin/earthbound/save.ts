import type { Bytes } from '@mabelguide/sdk';
import { CARRIED, PERSON, SAVE, STORED, STORY_BYTES } from './addresses.js';

/* The save as the game has it in memory while it runs. */

/** The four, in the game's own order: a person's number is their place here, from one. */
export const PEOPLE = ['Ness', 'Paula', 'Jeff', 'Poo'] as const;
/** The places a thing can be worn, in the game's order. */
export const WORN_PLACES = ['weapon', 'body', 'arms', 'other'] as const;
export type WornPlace = (typeof WORN_PLACES)[number];

export interface Member {
    /** 1 to 4 */
    readonly who: number;
    readonly level: number;
    readonly experience: number;
    /** as the meter shows them: they roll towards what is left after a blow */
    readonly hp: number;
    readonly maxHp: number;
    readonly pp: number;
    readonly maxPp: number;
    /** the numbers of the things they carry, worn or not */
    readonly things: readonly number[];
    readonly worn: Readonly<Partial<Record<WornPlace, number>>>;
}

export interface Save {
    readonly party: readonly Member[];
    readonly money: number;
    readonly bank: number;
    readonly stored: readonly number[];
    readonly story: readonly number[];
}

const PLACES_IN_PARTY = 6;
const HIGHEST_LEVEL = 99;

function memberOf(save: Bytes, who: number): Member {
    const at = SAVE.people + (who - 1) * PERSON.bytes;
    const word = (offset: number): number => save.readUInt16LE(at + offset);
    const carried = Array.from({ length: CARRIED }, (_, i) =>
        save.readUInt8(at + PERSON.things + i),
    );
    const worn: Partial<Record<WornPlace, number>> = {};
    for (const [i, place] of WORN_PLACES.entries()) {
        const thing = carried[save.readUInt8(at + PERSON.worn + i) - 1];
        if (thing) worn[place] = thing;
    }
    return {
        who,
        level: save.readUInt8(at + PERSON.level),
        experience: save.readUInt32LE(at + PERSON.experience),
        hp: word(PERSON.hp),
        maxHp: word(PERSON.maxHp),
        pp: word(PERSON.pp),
        maxPp: word(PERSON.maxPp),
        things: carried.filter(thing => thing !== 0),
        worn,
    };
}

export function readSave(save: Bytes): Save {
    const size = Math.min(save.readUInt8(SAVE.partySize), PLACES_IN_PARTY);
    const walking = Array.from({ length: size }, (_, i) => save.readUInt8(SAVE.party + i));
    return {
        party: walking
            .filter(who => who >= 1 && who <= PEOPLE.length)
            .map(who => memberOf(save, who)),
        money: save.readUInt32LE(SAVE.money),
        bank: save.readUInt32LE(SAVE.bank),
        stored: Array.from({ length: STORED }, (_, i) => save.readUInt8(SAVE.stored + i)).filter(
            thing => thing !== 0,
        ),
        story: Array.from({ length: STORY_BYTES }, (_, i) => save.readUInt8(SAVE.story + i)),
    };
}

/** Whether a game is under way: at the title nobody has a level yet. */
export const isBegun = ({ party }: Save): boolean =>
    party.length > 0 &&
    party.every(({ level, maxHp }) => level >= 1 && level <= HIGHEST_LEVEL && maxHp > 0);
