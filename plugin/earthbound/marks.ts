import type { Condition } from '@mabelguide/sdk';

/*
 * What the save remembers of the story: just over a thousand marks, counted from one. A number says
 * which, as the game's own list of them has it.
 */

export const STORY_SET = 'story';
export const MARKS = 1024;

/** Whether this has happened. */
export const happened = (mark: number): Condition => ({
    bit: { set: STORY_SET, index: (mark - 1) >> 3, mask: 1 << ((mark - 1) & 7) },
});

/* beside a mark's number in the cartridge: once it is made, and not until then */
const FROM_THEN_ON = 0x8000;

/** A mark as the cartridge writes it down: made already, or still to be made. */
export interface MarkIs {
    readonly mark: number;
    readonly isMade: boolean;
}

/** Null for no condition at all. */
export const readMarkIs = (word: number): MarkIs | null =>
    word === 0
        ? null
        : { mark: word & ~FROM_THEN_ON, isMade: (word & FROM_THEN_ON) !== 0 };

export const holdsWhen = ({ mark, isMade }: MarkIs): Condition =>
    isMade ? happened(mark) : { not: happened(mark) };
