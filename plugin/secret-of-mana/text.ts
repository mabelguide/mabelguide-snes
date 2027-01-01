import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';

/* The names the cartridge has, and those the player gave, in the game's own letters. */

const MOST_LETTERS = 24;
const letterRun = (first: number, letters: string): [number, string][] =>
    [...letters].map((letter, i) => [first + i, letter]);
const LETTERS: ReadonlyMap<number, string> = new Map([
    [0x80, ' '],
    ...letterRun(0x81, 'abcdefghijklmnopqrstuvwxyz'),
    ...letterRun(0x9b, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
    ...letterRun(0xb5, '0123456789'),
    [0xc1, '/'],
    [0xc2, '’'],
    [0xc6, '-'],
]);

/** What the player calls somebody: undefined while they have no name yet, or none we can read. */
export function givenName(letters: readonly number[]): string | undefined {
    const end = letters.indexOf(0);
    const name = letters.slice(0, end < 0 ? undefined : end).map(letter => LETTERS.get(letter));
    return name.includes(undefined) ? undefined : name.join('').trim() || undefined;
}

/** A name of a list of them: letters up to a zero. */
export function nameIn(rom: Cartridge, list: number, number: number): string {
    const bank = list & 0xff0000;
    const from = bank | rom.word(list + number * 2);
    let name = '';
    for (let i = 0; i < MOST_LETTERS; i++) {
        const byte = rom.byte(from + i);
        if (byte === 0) return name;
        const letter = LETTERS.get(byte);
        guard(letter !== undefined, () => `no letter ${byte} in name ${number}`);
        name += letter;
    }
    throw new Error(`name ${number} has no end`);
}
