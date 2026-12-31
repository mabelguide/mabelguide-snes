import { ROM } from './addresses.js';
import type { Cartridge } from '../console/rom.js';

/* The letters of the game's menus: the plain ones, but for these. */

const NEW_LINE = '\n';
const SIGNS: ReadonlyMap<number, string> = new Map([
    /* a new line */
    [0x01, NEW_LINE],
    [0x22, '“'],
    [0x23, '”'],
    [0x7d, '-'],
    [0x7e, '’'],
    [0x8e, '’'],
    [0x8f, '’'],
    [0x9c, '&'],
]);
/* a small picture of the game's own, in two of the moves' lines */
const PICTURE = 0x24;
const [FIRST, LAST] = [0x20, 0x7a];
/* the longest line of the cartridge is far shorter */
const LONGEST = 200;

const letterOf = (code: number): string => {
    const sign = SIGNS.get(code);
    if (sign !== undefined) return sign;
    return code >= FIRST && code <= LAST && code !== PICTURE ? String.fromCharCode(code) : '';
};
const lettersOf = (codes: Iterable<number>): string =>
    [...codes]
        .map(letterOf)
        .join('')
        /* a word in two parts may go on in the next line */
        .replaceAll(/-\n\s*/g, '-')
        .replaceAll(/\s+/g, ' ')
        .trim();

/** A name of so many letters. */
export const nameAt = (rom: Cartridge, at: number, letters: number): string =>
    lettersOf(rom.part(at, letters));

/** A line from a list of them: a word for each, in the list's own bank, and 0 ends it. */
export function lineAt(rom: Cartridge, list: number, number: number): string {
    const at = (list & 0xff0000) | rom.word(list + number * 2);
    const codes = rom.part(at, LONGEST);
    const end = codes.indexOf(0);
    return lettersOf(end < 0 ? codes : codes.subarray(0, end));
}

const NAME_BYTES = 15;
/** A thing's name: its first letter is a small picture. */
export const thingNameOf = (rom: Cartridge, thing: number): string =>
    nameAt(rom, ROM.thingNames + thing * NAME_BYTES + 1, NAME_BYTES - 1);
