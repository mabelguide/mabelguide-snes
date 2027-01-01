import type { Condition } from '@mabelguide/sdk';

/* The save's own marks, as the state carries them: a list of bytes for each. */

/** which chests were opened */
export const CHESTS_SET = 'chests';
/** the 1,792 things the story keeps count of */
export const EVENTS_SET = 'events';
/** which of the battles that can come again on the Veldt he has fought */
export const MET_SET = 'met';
/** which spells anybody knows */
export const SPELLS_SET = 'spells';
/** which things somebody who joined has on: the bag doesn't count those */
export const WORN_SET = 'worn';
/** who is before him in a fight now, by the cartridge's number: not the save's */
export const FOES_SET = 'foes';
export const FLAG_SETS = [CHESTS_SET, EVENTS_SET, MET_SET, SPELLS_SET, WORN_SET, FOES_SET];

export const isMarked = (set: string, bit: number): Condition => ({
    bit: { set, index: bit >> 3, mask: 1 << (bit & 7) },
});

export const isOpened = (bit: number): Condition => isMarked(CHESTS_SET, bit);

/** Whether the story has come past what this mark stands for. */
export const happened = (bit: number): Condition => isMarked(EVENTS_SET, bit);

/** he has been told what an esper is, and carries the first */
export const FIRST_ESPERS = 0x054;

/* two marks for each person: that they ever joined, and that they can be chosen now. The world's
 * end takes the second away from all */
export const JOINED = 0x2e0;
export const everJoined = (person: number): Condition => happened(JOINED + person);
const CAN_BE_CHOSEN = 0x2f0;
export const isWithHim = (person: number): Condition => happened(CAN_BE_CHOSEN + person);

/** Whether they are in the party now. */
export const isLed = (person: number): Condition => ({ has: `person_${person}` });

/** Whether he has fought this battle, of those the save keeps a mark for. */
export const hasMet = (battle: number): Condition => isMarked(MET_SET, battle);
export const isFought = (foe: number): Condition => isMarked(FOES_SET, foe);
export const isWorn = (item: number): Condition => isMarked(WORN_SET, item);
export const knowsSpell = (spell: number): Condition => isMarked(SPELLS_SET, spell);
