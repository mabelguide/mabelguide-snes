import type { Condition } from '@mabelguide/sdk';
import { FIRST_FIELD, ROM } from './addresses.js';
import { EVENTS_SET, happened, isMarked } from './flags.js';
import type { Rom, Table } from './rom.js';
import { itemName } from './text.js';

/* What a map holds, by the game's own lists: ways out, chests, people who sell, places to save. */

export interface Door {
    readonly x: number;
    readonly y: number;
    /** how many tiles it goes on for, to the right or down */
    readonly across: number;
    readonly down: number;
    /** the map it leads to, or `back` for the one he came in from */
    readonly to: number | 'back';
    readonly toX: number;
    readonly toY: number;
    /** the story has it shut, or not there */
    readonly shutWhen?: Condition;
}

export interface Chest {
    readonly x: number;
    readonly y: number;
    /** its place among the save's marks of what was taken */
    readonly bit: number;
    readonly holds: string;
}

export interface Shop {
    readonly x: number;
    readonly y: number;
    readonly number: number;
    readonly kind: ShopKind;
    /** by the game's numbers */
    readonly sells: readonly number[];
    /** it is there, and sells this, while each of these marks of the story is as it says */
    readonly marks: ReadonlyArray<readonly [mark: number, isSet: boolean]>;
}

export interface Spot {
    readonly x: number;
    readonly y: number;
}

/* each map's part of a list runs to where the next map's starts */
function* recordsOf(rom: Rom, table: Table, map: number, bytes: number): Generator<number> {
    const end = rom.at(table, map + 1);
    for (let at = rom.at(table, map); at + bytes <= end; at += bytes) yield at;
}

const DOOR_BYTES = 6;
const LONG_DOOR_BYTES = 7;
const BACK = 0x1ff;
const GOES_DOWN = 0x80;

/** What a door's last four bytes say: the map, then the spot in it. */
function leadsTo(rom: Rom, at: number): Pick<Door, 'to' | 'toX' | 'toY'> {
    const to = rom.word(at) & BACK;
    return {
        to: to === BACK ? 'back' : to,
        toX: rom.byte(at + 2),
        toY: rom.byte(at + 3),
    };
}

/* orders of a world's scripts, which are not a field's: go elsewhere in the script if any of these is
 * so, or if all of them are, and go into a map */
const IF_ANY = 0xb0;
const IF_ALL = 0xb8;
const CONDITIONS = 7;
const GO_INTO = 0xd2;
const JUMP_BYTES = 3;
const IS_SET = 0x8000;
/* no script of a way in asks more than this one after another */
const DEEPEST = 8;

type WayIn = Pick<Door, 'to' | 'toX' | 'toY' | 'shutWhen'>;

/** Each map a way in may lead to, as the story stands. */
function waysFrom(rom: Rom, script: number, shut: readonly Condition[] = []): WayIn[] {
    const order = rom.byte(script);
    if (order === GO_INTO)
        return [
            {
                ...leadsTo(rom, script + 1),
                ...(shut.length > 0 ? { shutWhen: { any: [...shut] } } : {}),
            },
        ];
    const kind = order & ~CONDITIONS;
    if ((kind !== IF_ANY && kind !== IF_ALL) || shut.length >= DEEPEST) return [];
    const count = (order & CONDITIONS) + 1;
    const asked = Array.from({ length: count }, (_, i): Condition => {
        const word = rom.word(script + 1 + i * 2);
        const mark = isMarked(EVENTS_SET, word & (IS_SET - 1));
        return (word & IS_SET) !== 0 ? mark : { not: mark };
    });
    const [first] = asked;
    const isSo: Condition =
        first !== undefined && count === 1
            ? first
            : kind === IF_ANY
              ? { any: asked }
              : { all: asked };
    const jump = script + 1 + count * 2;
    return [
        ...waysFrom(rom, jump + JUMP_BYTES, [...shut, isSo]),
        ...waysFrom(rom, ROM.scripts + rom.long(jump), [...shut, { not: isSo }]),
    ];
}

/** Some towns, and a castle that moves, are gone into by a script and not by a door. */
const scriptedWaysOf = (rom: Rom, map: number): Door[] =>
    [...recordsOf(rom, ROM.triggers, map, TRIGGER_BYTES)].flatMap(at =>
        waysFrom(rom, ROM.scripts + rom.long(at + 2)).map(way => ({
            x: rom.byte(at),
            y: rom.byte(at + 1),
            across: 1,
            down: 1,
            ...way,
        })),
    );

export function doorsOf(rom: Rom, map: number): Door[] {
    const short = [...recordsOf(rom, ROM.doors, map, DOOR_BYTES)].map((at): Door => {
        return {
            x: rom.byte(at),
            y: rom.byte(at + 1),
            across: 1,
            down: 1,
            ...leadsTo(rom, at + 2),
        };
    });
    const long = [...recordsOf(rom, ROM.longDoors, map, LONG_DOOR_BYTES)].map((at): Door => {
        const size = rom.byte(at + 2);
        const tiles = (size & (GOES_DOWN - 1)) + 1;
        const isDown = (size & GOES_DOWN) !== 0;
        return {
            x: rom.byte(at),
            y: rom.byte(at + 1),
            across: isDown ? 1 : tiles,
            down: isDown ? tiles : 1,
            ...leadsTo(rom, at + 3),
        };
    });
    return [...short, ...long, ...(map < FIRST_FIELD ? scriptedWaysOf(rom, map) : [])];
}

const TRIGGER_BYTES = 5;
const CHEST_BYTES = 5;
const CHEST_BITS = 0x1ff;
const HOLDS = { fight: 0x20, item: 0x40, gold: 0x80 } as const;
const GOLD_BY = 100;

function contentsOf(rom: Rom, kind: number, content: number): string {
    if ((kind & HOLDS.gold) !== 0) return `${content * GOLD_BY} GP`;
    if ((kind & HOLDS.item) !== 0) return itemName(rom, content);
    return (kind & HOLDS.fight) !== 0 ? 'A fight' : 'Nothing';
}

export function chestsOf(rom: Rom, map: number): Chest[] {
    return [...recordsOf(rom, ROM.chests, map, CHEST_BYTES)].map(at => ({
        x: rom.byte(at),
        y: rom.byte(at + 1),
        bit: rom.word(at + 2) & CHEST_BITS,
        holds: contentsOf(rom, rom.byte(at + 3), rom.byte(at + 4)),
    }));
}

const PERSON_BYTES = 9;

/* orders of the game's scripts: go elsewhere if a mark is as it says, open a shop, and those one may
 * say first: words, and what somebody in the party makes of it */
const IF = 0xc0;
const IF_BYTES = 6;
const SCRIPT_BITS = 0x3ffff;
const IF_SET = 0x8000;
const OPEN_SHOP = 0x9b;
const SAY = 0x4b;
const WHO_IS_HERE = 0xde;
const FOR_WHOM = 0xbe;

/** What a script does before it comes to a shop: nothing that could end it. */
function pastWords(rom: Rom, from: number): number {
    for (let at = from; ; ) {
        const order = rom.byte(at);
        if (order === SAY) at += 3;
        else if (order === WHO_IS_HERE) at += 1;
        else if (order === FOR_WHOM) at += 2 + 3 * rom.byte(at + 1);
        else return at;
    }
}

interface Opened {
    readonly number: number;
    /** the marks it is so by, and whether each has to be set */
    readonly marks: ReadonlyArray<readonly [mark: number, isSet: boolean]>;
}

/** Each shop a script opens, as the story goes on: what it sells changes with the marks it asks for. */
function shopsOpenedBy(rom: Rom, script: number): Opened[] {
    const found: Opened[] = [];
    const before: Array<readonly [number, boolean]> = [];
    let at = pastWords(rom, ROM.scripts + script);
    for (; rom.byte(at) === IF; at += IF_BYTES) {
        const asks = rom.word(at + 1);
        const [mark, isSet] = [asks & ~IF_SET, (asks & IF_SET) !== 0] as const;
        const to = ROM.scripts + (rom.long(at + 3) & SCRIPT_BITS);
        if (rom.byte(to) === OPEN_SHOP)
            found.push({ number: rom.byte(to + 1), marks: [...before, [mark, isSet]] });
        before.push([mark, !isSet]);
    }
    if (rom.byte(at) === OPEN_SHOP) found.push({ number: rom.byte(at + 1), marks: before });
    return found;
}

const SHOP_BYTES = 9;
const SHOP_ITEMS = 8;
const NO_ITEM = 0xff;
const SHOP_KINDS = [
    'Shop',
    'Weapon shop',
    'Armor shop',
    'Item shop',
    'Relic shop',
    'Shop',
] as const;
export type ShopKind = (typeof SHOP_KINDS)[number];

/** Each of these marks of the story is as it says. */
export const allMarked = (marks: ReadonlyArray<readonly [mark: number, isSet: boolean]>): Condition => ({
    all: marks.map(([mark, isSet]) => (isSet ? happened(mark) : { not: happened(mark) })),
});

export function shopsOf(rom: Rom, map: number): Shop[] {
    return [...recordsOf(rom, ROM.people, map, PERSON_BYTES)].flatMap(at =>
        shopsOpenedBy(rom, rom.long(at) & SCRIPT_BITS).map(({ number, marks }) => {
            const shop = ROM.shops + number * SHOP_BYTES;
            return {
                x: rom.byte(at + 4) & 0x7f,
                y: rom.byte(at + 5) & 0x3f,
                number,
                kind: SHOP_KINDS[rom.byte(shop) & 7] ?? 'Shop',
                sells: [...rom.part(shop + 1, SHOP_ITEMS)].filter(item => item !== NO_ITEM),
                /* the keeper has a mark too, as everybody does */
                marks: [[hereMark(rom, at), true], ...marks],
            };
        }),
    );
}

/** The mark that somebody of a map's list stands there by. */
const hereMark = (rom: Rom, at: number): number => FIRST_WHO + ((rom.word(at + 2) >> 6) & 0x3ff);

export interface Talker extends Spot {
    /** their place in the map's list */
    readonly number: number;
    /** the game has a mark for each: they stand there while it is set */
    readonly hereWhen: Condition;
}

/* an order that shows words: and stops for them to be read, or goes on */
const SAYS: ReadonlySet<number> = new Set([0x48, 0x4b]);
/* marks of who is there come after those of the story */
const FIRST_WHO = 0x300;
/* drawings past these are of things, not of people */
const DRAWN_PEOPLE = 0x40;

/** Everybody who has something to say, but who sells. */
export function talkersOf(rom: Rom, map: number): Talker[] {
    return [...recordsOf(rom, ROM.people, map, PERSON_BYTES)].flatMap((at, number) => {
        const script = rom.long(at) & SCRIPT_BITS;
        let first = ROM.scripts + script;
        while (rom.byte(first) === IF) first += IF_BYTES;
        if (!SAYS.has(rom.byte(first)) || rom.byte(at + 6) >= DRAWN_PEOPLE) return [];
        return [
            {
                number,
                x: rom.byte(at + 4) & 0x7f,
                y: rom.byte(at + 5) & 0x3f,
                hereWhen: isMarked(EVENTS_SET, hereMark(rom, at)),
            },
        ];
    });
}

/** Everyone the game stands on a map at some time: a room with one of them in it is used. */
export const peopleOf = (rom: Rom, map: number): Spot[] =>
    [...recordsOf(rom, ROM.people, map, PERSON_BYTES)].map(at => ({
        x: rom.byte(at + 4) & 0x7f,
        y: rom.byte(at + 5) & 0x3f,
    }));

/* what stepping on any save point starts, the same for all of them */
const SAVE_POINT = 0x29aeb;

export interface Trigger extends Spot {
    readonly isSavePoint: boolean;
}

export const triggersOf = (rom: Rom, map: number): Trigger[] =>
    [...recordsOf(rom, ROM.triggers, map, TRIGGER_BYTES)].map(at => ({
        x: rom.byte(at),
        y: rom.byte(at + 1),
        isSavePoint: rom.long(at + 2) === SAVE_POINT,
    }));
