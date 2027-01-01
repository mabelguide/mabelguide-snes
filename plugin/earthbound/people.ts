import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { readMarkIs, type MarkIs } from './marks.js';
import { BLOCK_PX, BLOCKS_ACROSS, BLOCKS_DOWN } from './sheet.js';

/* Who and what stands about in the world, and its doors, from the cartridge's own lists. */

/** a square of the sheet, in pixels: people and doors are listed by them */
const SQUARE_PX = 256;
const ACROSS = (BLOCKS_ACROSS * BLOCK_PX) / SQUARE_PX;
const DOWN = (BLOCKS_DOWN * BLOCK_PX) / SQUARE_PX;
const PEOPLE_BANK = 0xcf0000;
const PERSON_BYTES = 17;
const KIND_PRESENT = 2;
/* when somebody is there: always, until their mark is made, or from then on */
const SHOWN = { untilMarked: 1, onceMarked: 2 } as const;
/* what a present holds is a thing's number, and from here on an amount of money */
const MONEY_FROM = 0x100;

export interface Person {
    /** the game's own number for them */
    readonly id: number;
    /** where they stand on the sheet, in pixels */
    readonly x: number;
    readonly y: number;
    /** what they look like, by the number of the drawing */
    readonly looks: number;
    /** where the script begins that runs when they are spoken to */
    readonly script: number;
    /** null for somebody who is always there */
    readonly thereWhen: MarkIs | null;
    /** what a present holds, and the mark made when it is opened; null for anybody else */
    readonly present: { readonly holds: Held; readonly openedMark: number } | null;
}

export type Held =
    | { readonly kind: 'thing'; readonly thing: number }
    | { readonly kind: 'money'; readonly amount: number }
    | { readonly kind: 'nothing' };

const heldIn = (word: number): Held => {
    if (word >= MONEY_FROM)
        return word === MONEY_FROM
            ? { kind: 'nothing' }
            : { kind: 'money', amount: word - MONEY_FROM };
    return word === 0 ? { kind: 'nothing' } : { kind: 'thing', thing: word };
};

export function peopleOf(rom: Cartridge): Person[] {
    const out: Person[] = [];
    for (let square = 0; square < ACROSS * DOWN; square++) {
        const pointer = rom.word(ROM.placements + square * 2);
        if (pointer === 0) continue;
        const list = PEOPLE_BANK | pointer;
        for (let i = 0; i < rom.word(list); i++) {
            const at = list + 2 + i * 4;
            const id = rom.word(at);
            const record = ROM.people + id * PERSON_BYTES;
            const mark = rom.word(record + 6);
            const shown = rom.byte(record + 8);
            const isThereOnMark = shown === SHOWN.untilMarked || shown === SHOWN.onceMarked;
            out.push({
                id,
                x: (square % ACROSS) * SQUARE_PX + rom.byte(at + 3),
                y: Math.floor(square / ACROSS) * SQUARE_PX + rom.byte(at + 2),
                looks: rom.word(record + 1),
                script: rom.long(record + 9),
                thereWhen:
                    isThereOnMark && mark !== 0
                        ? { mark, isMade: shown === SHOWN.onceMarked }
                        : null,
                present:
                    rom.byte(record) === KIND_PRESENT
                        ? { holds: heldIn(rom.word(record + 13)), openedMark: mark }
                        : null,
            });
        }
    }
    return out;
}

/** a door's place is counted in tiles of 8 pixels */
const TILE_PX = 8;
const DOOR_BYTES = 5;
const DOOR = 2;
const LAST_KIND = 6;
const TILES_DOWN = 0x3fff;

export interface Door {
    /** where it is, and where one comes out, in pixels */
    readonly x: number;
    readonly y: number;
    readonly toX: number;
    readonly toY: number;
    /** null for a door that always opens */
    readonly opensWhen: MarkIs | null;
}

export function doorsOf(rom: Cartridge): Door[] {
    const out: Door[] = [];
    for (let square = 0; square < ACROSS * DOWN; square++) {
        const list = rom.long(ROM.doors + square * 4);
        for (let i = 0; i < rom.word(list); i++) {
            const at = list + 2 + i * DOOR_BYTES;
            const kind = rom.byte(at + 2);
            /* the cartridge has a few lists that run into other data: they end at what is no kind */
            if (kind > LAST_KIND) break;
            if (kind !== DOOR) continue;
            const to = PEOPLE_BANK | rom.word(at + 3);
            const toX = rom.word(to + 8) * TILE_PX;
            const toY = (rom.word(to + 6) & TILES_DOWN) * TILE_PX;
            if (toX >= BLOCKS_ACROSS * BLOCK_PX || toY >= BLOCKS_DOWN * BLOCK_PX) continue;
            out.push({
                x: (square % ACROSS) * SQUARE_PX + rom.byte(at + 1) * TILE_PX,
                y: Math.floor(square / ACROSS) * SQUARE_PX + rom.byte(at) * TILE_PX,
                toX,
                toY,
                opensWhen: readMarkIs(rom.word(to + 4)),
            });
        }
    }
    return out;
}

const SWITCH = 0;
/** What is stepped on to open a way: where each lies, in pixels. */
export function switchesOf(rom: Cartridge): Array<{ readonly x: number; readonly y: number }> {
    const out: Array<{ readonly x: number; readonly y: number }> = [];
    for (let square = 0; square < ACROSS * DOWN; square++) {
        const list = rom.long(ROM.doors + square * 4);
        for (let i = 0; i < rom.word(list); i++) {
            const at = list + 2 + i * DOOR_BYTES;
            const kind = rom.byte(at + 2);
            if (kind > LAST_KIND) break;
            if (kind !== SWITCH) continue;
            out.push({
                x: (square % ACROSS) * SQUARE_PX + rom.byte(at + 1) * TILE_PX,
                y: Math.floor(square / ACROSS) * SQUARE_PX + rom.byte(at) * TILE_PX,
            });
        }
    }
    return out;
}
