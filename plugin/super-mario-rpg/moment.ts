import type { Bytes } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { RUNNING } from './addresses.js';
import type { Foe, Standing } from './around.js';
import { CARRIED_BYTES, readCarried, type Carried } from './carried.js';

/*
 * One moment of the running game. It keeps no count of its frames that every part of it goes on
 * with, so all of it is read twice, and only what is the same both times is of one moment.
 */

const PARTS = { field: 0xc00283, pages: 0xc300df, fight: 0xc20656, parade: 0xffa4e2 } as const;
const PAGES = {
    files: 0,
    menu: 1,
    world: 2,
    shop: 3,
    saving: 4,
    things: 5,
    lesson: 7,
    stars: 8,
    start: 12,
    opening: 14,
} as const;
const BEFORE_PLAY: readonly number[] = [PAGES.files, PAGES.start, PAGES.opening];
const MENUS: readonly number[] = [
    PAGES.menu,
    PAGES.shop,
    PAGES.saving,
    PAGES.things,
    PAGES.lesson,
    PAGES.stars,
];

const ROOM_BITS = 0x1ff;
const MOST_MEMBERS = 5;
const PARTY_BYTES = 3 + MOST_MEMBERS;
const HERO_BYTES = 9;
/* the marks, and the numbers after them */
const STORY_BYTES = 0xc0;
const MARK_BYTES = 0x60;
const HIDDEN_FOUND_AT = 0x88;
const CHEST_BYTES = 32;
const FIGHTERS = 3;
const FIGHTER_BYTES = 128;
const FIGHTERS_UP = 0x80;
const FOES = 8;
/* beaten, or an empty place, hidden or gone */
const IS_OUT = 0xc0;
/* the room's list has room for no more */
const MOST_THINGS = 28;
const THING_BYTES = 0x60;
const SPRITE_BYTES = 12;
const MOST_SPRITES = 40;
const NO_SPRITE = 0x3ff;

/** Where he is and what the story has come to. */
export interface Field {
    /** in sixteenths of a pixel of the room's sheet */
    readonly x: number;
    readonly y: number;
    readonly height: number;
    /** 0 is right, and on clockwise to 7 */
    readonly way: number;
    readonly marks: readonly number[];
    readonly hiddenFound: number;
    readonly chests: readonly number[];
}

/** What a fight keeps for itself until it is over. */
export interface Fight {
    readonly fighters: ReadonlyArray<{ readonly who: number; readonly hp: number }>;
    readonly fp: number;
    /** those who still stand */
    readonly foes: readonly Foe[];
}

interface Party {
    readonly room: number;
    /** the numbers of those who walk with him, himself first */
    readonly who: readonly number[];
    readonly carried: Carried;
}

export type Moment =
    /** the logos, the scenes before the title, the choice of a file: no game of his yet */
    | { readonly kind: 'title' }
    /** dark, or a ride or a show of its own: nothing here says anything new */
    | { readonly kind: 'between' }
    | ({ readonly kind: 'walking'; readonly field: Field; readonly things: readonly Standing[] } & Party)
    /** `fight` is null while the fighters are still being set up */
    | ({ readonly kind: 'fighting'; readonly field: Field; readonly fight: Fight | null } & Party)
    | ({ readonly kind: 'menu' | 'world' } & Party);

/** A read that failed: nothing of the moment is known. */
class Unreadable extends Error {}

type At = (address: number, length: number) => Bytes;

const bytesOf = (bytes: Bytes, length: number): number[] =>
    Array.from({ length }, (_, i) => bytes.readUInt8(i));

function readField(at: At, from: Record<'hero' | 'story' | 'chests', number>): Field {
    const hero = at(from.hero, HERO_BYTES);
    const story = at(from.story, STORY_BYTES);
    return {
        x: hero.readUInt16LE(0),
        y: hero.readUInt16LE(2),
        height: hero.readUInt16LE(4),
        way: hero.readUInt8(8) & 7,
        marks: bytesOf(story, MARK_BYTES),
        hiddenFound: story.readUInt8(HIDDEN_FOUND_AT),
        chests: bytesOf(at(from.chests, CHEST_BYTES), CHEST_BYTES),
    };
}

/** null where the list is longer than the game ever makes one */
function readThings(at: At): Standing[] | null {
    const { count, first, sprites } = RUNNING.things;
    const length = at(count, 1).readUInt8(0);
    if (length > MOST_THINGS) return null;
    if (length === 0) return [];
    const list = at(first, length * THING_BYTES);
    const pictures = at(sprites, MOST_SPRITES * SPRITE_BYTES);
    return Array.from({ length }, (_, place): Standing => {
        const from = place * THING_BYTES;
        const picture = list.readUInt8(from + 0x20);
        return {
            place,
            x: list.readUInt16LE(from),
            y: list.readUInt16LE(from + 2),
            height: list.readUInt16LE(from + 4),
            isShown: (list.readUInt8(from + 7) & 0x80) !== 0,
            way: list.readUInt8(from + 8) & 7,
            kind: list.readUInt8(from + 0x58) & 7,
            starts: list.readUInt8(from + 0x59) >> 4,
            event: list.readUInt16LE(from + 0x52) & 0xfff,
            pack: list.readUInt8(from + 0x53),
            sprite: picture < MOST_SPRITES ? pictures.readUInt16LE(picture * SPRITE_BYTES) : NO_SPRITE,
        };
    });
}

function readFoes(at: At): Foe[] {
    const all = at(RUNNING.fight.foes, FOES * FIGHTER_BYTES);
    return Array.from({ length: FOES }, (_, place) => {
        const from = place * FIGHTER_BYTES;
        return {
            place,
            isOut: (all.readUInt8(from) & IS_OUT) !== 0,
            foe: all.readUInt8(from + 1),
            left: all.readUInt16LE(from + 0x11),
            full: all.readUInt16LE(from + 0x13),
        };
    }).flatMap(({ isOut, ...foe }) => (isOut ? [] : [foe]));
}

function readFight(at: At): Fight | null {
    const { state, points, members } = RUNNING.fight;
    if ((at(state, 2).readUInt8(1) & FIGHTERS_UP) === 0) return null;
    const all = at(members, FIGHTERS * FIGHTER_BYTES);
    return {
        fp: at(points, 1).readUInt8(0),
        foes: readFoes(at),
        fighters: Array.from({ length: FIGHTERS }, (_, i) => ({
            who: all.readUInt8(i * FIGHTER_BYTES + 1),
            hp: all.readUInt16LE(i * FIGHTER_BYTES + 0x11),
        })),
    };
}

/** null where memory holds nothing the game would put there, as before its first frame */
function lookOnce(at: At): Moment | null {
    const jump = at(RUNNING.part, 3);
    const part = jump.readUInt16LE(0) | (jump.readUInt8(2) << 16);
    const page = at(RUNNING.page, 1).readUInt8(0);
    const isPage = part === PARTS.pages;
    const party = at(RUNNING.room, PARTY_BYTES);
    const count = party.readUInt8(2);
    if (!Object.values(PARTS).some(known => known === part) || count > MOST_MEMBERS) return null;
    if (at(RUNNING.isDemo, 1).readUInt8(0) !== 0 || count === 0 || (isPage && BEFORE_PLAY.includes(page)))
        return { kind: 'title' };
    const who = Array.from({ length: count }, (_, i) => party.readUInt8(3 + i));
    if (who.some(n => n >= MOST_MEMBERS)) return null;
    const room = party.readUInt16LE(0) & ROOM_BITS;
    const withParty = (): Party => ({ room, who, carried: readCarried(at(RUNNING.save, CARRIED_BYTES)) });
    if (part === PARTS.fight)
        return {
            kind: 'fighting',
            ...withParty(),
            field: readField(at, RUNNING.fight.kept),
            fight: readFight(at),
        };
    if (isPage && page === PAGES.world) return { kind: 'world', ...withParty() };
    if (isPage && MENUS.includes(page)) return { kind: 'menu', ...withParty() };
    /* a room is put together in the dark: number, spot and marks come one after the other */
    if (part !== PARTS.field || at(RUNNING.light, 1).readUInt8(0) === 0) return { kind: 'between' };
    const things = readThings(at);
    if (!things) return null;
    return { kind: 'walking', ...withParty(), field: readField(at, RUNNING.field), things };
}

const LOOKS = 4;

/** null when any of it can't be read, or the game moves on under every look */
export function momentOf(memory: GameMemory): Moment | null {
    const at: At = (address, length) => {
        const bytes = memory.read(BigInt(address), length);
        if (!bytes) throw new Unreadable();
        return bytes;
    };
    try {
        let before = lookOnce(at);
        for (let look = 1; look < LOOKS; look++) {
            const now = lookOnce(at);
            if (JSON.stringify(now) === JSON.stringify(before)) return now;
            before = now;
        }
        return null;
    } catch (error) {
        /* the emulator is closing or loading: the next poll looks again */
        if (error instanceof Unreadable) return null;
        throw error;
    }
}
