import type { Bytes } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { RUNNING } from './addresses.js';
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
    | ({ readonly kind: 'walking'; readonly field: Field } & Party)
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

function readFight(at: At): Fight | null {
    const { state, points, members } = RUNNING.fight;
    if ((at(state, 2).readUInt8(1) & FIGHTERS_UP) === 0) return null;
    const all = at(members, FIGHTERS * FIGHTER_BYTES);
    return {
        fp: at(points, 1).readUInt8(0),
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
    return { kind: 'walking', ...withParty(), field: readField(at, RUNNING.field) };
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
