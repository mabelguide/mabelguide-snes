import { ROM } from './addresses.js';
import type { Rom, Table } from './rom.js';

/* The game's two alphabets: one for its pages (things' names), one for what is said (places'). */

const ENDS = 0;
const DIGITS = 10;
const LETTERS = 26;

/** `first` is where the capitals start; the small letters and the digits follow them. */
function letterOf(code: number, first: number, signs: ReadonlyMap<number, string>): string {
    const n = code - first;
    if (n >= 0 && n < LETTERS) return String.fromCharCode(0x41 + n);
    if (n >= LETTERS && n < 2 * LETTERS) return String.fromCharCode(0x61 + n - LETTERS);
    if (n >= 2 * LETTERS && n < 2 * LETTERS + DIGITS) return String(n - 2 * LETTERS);
    return signs.get(code) ?? '';
}

const NEW_LINE = '\n';
const PAGE_CAPITALS = 0x80;
const PAGE_SIGNS = new Map([
    [0xbe, '!'],
    [0xbf, '?'],
    [0xc0, '/'],
    [0xc1, ':'],
    [0xc2, '”'],
    [0xc3, '’'],
    [0xc4, '-'],
    [0xc5, '.'],
    [0xc6, ','],
    [0xca, '+'],
    [0xcd, '%'],
    [0xd3, '“'],
    /* a new line */
    [0x01, NEW_LINE],
    [0xff, ' '],
    [0xfe, ' '],
]);
const SPEECH_CAPITALS = 0x20;
const SPEECH_SIGNS = new Map([
    [0x60, ', '],
    [0x63, '’'],
    [0x65, '.'],
    [0x7f, ' '],
]);

const ITEM_NAME_BYTES = 13;

/** A thing's name; its first byte is the little picture before it. */
export const itemName = (rom: Rom, item: number): string =>
    pageLetters(rom, ROM.itemNames + item * ITEM_NAME_BYTES + 1, ITEM_NAME_BYTES - 1);

/** Letters of the pages at `address`: `length` of them, or as many as there are. */
export const pageLetters = (rom: Rom, address: number, length: number): string =>
    Array.from(rom.part(address, length), code => letterOf(code, PAGE_CAPITALS, PAGE_SIGNS))
        .join('')
        .trim();

const LONGEST_LINE = 160;

/** What a page of the game says of a thing, up to where it ends. */
export function pageText(rom: Rom, table: Table, number: number): string {
    const start = rom.at(table, number);
    let length = 0;
    while (length < LONGEST_LINE && rom.byte(start + length) !== ENDS) length++;
    /* its lines are short: one that starts with a capital says something new */
    return pageLetters(rom, start, length)
        .replaceAll(/\n(?=[A-Z])/g, '. ')
        .replaceAll(NEW_LINE, ' ');
}

const LONGEST_NAME = 40;

/** A place's name as the game writes it on the way in, but not all in capitals. */
export function placeName(rom: Rom, number: number): string {
    let name = '';
    const start = rom.at(ROM.placeNames, number);
    for (let at = start; rom.byte(at) !== ENDS && at < start + LONGEST_NAME; at++)
        name += letterOf(rom.byte(at), SPEECH_CAPITALS, SPEECH_SIGNS);
    return name
        .toLowerCase()
        .replaceAll(
            /(^| )([a-z])/g,
            (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`,
        )
        .replaceAll(/ (?:Of|To|The|In)(?= )/g, word => word.toLowerCase());
}
