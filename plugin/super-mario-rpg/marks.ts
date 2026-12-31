import type { Condition } from '@mabelguide/sdk';
import { STORY_SET } from './game-id.js';

/*
 * The marks the game's scripts set as the story goes on, named as the disassembly names them: the
 * byte by its address for the scripts, and its bit.
 */

export type Mark = `70${string}.${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`;

const FIRST = 0x7040;
const HEX = 16;

/** Where a mark is in what the reader gives. */
export function placeOf(mark: Mark): { index: number; mask: number } {
    const [byte = '', bit] = mark.split('.');
    return { index: Number.parseInt(byte, HEX) - FIRST, mask: 1 << Number(bit) };
}

export const happened = (mark: Mark): Condition => ({ bit: { set: STORY_SET, ...placeOf(mark) } });
export const anyOf = (marks: readonly Mark[]): Condition => ({ any: marks.map(happened) });
