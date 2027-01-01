import { Bytes, type GameState } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { ALL_GROUPS, type EvidenceGroup } from './evidence.js';
import { US_BUILD } from './game-id.js';
import { sourceFor } from './source.js';

/*
 * A running game, made up: work RAM with what a test puts in it, and every read it was asked. The
 * offsets are written out, not the reader's own, so a slip in its table shows.
 */

const WORK_RAM = 0x7e0000;
const HEROES = 0xe000;
const HERO_BYTES = 0x200;
/* what the console's memory is filled with before a game is begun */
const FILLED = 0x55;

export interface FakeHero {
    level?: number;
    hp?: number;
    maxHp?: number;
    mp?: number;
    maxMp?: number;
    /** its kind, and how often it was forged */
    weapon?: number;
    forged?: number;
    /** the pieces on head, body and arms */
    worn?: readonly [number, number, number];
    /** what the next level begins at, and how much there is */
    next?: number;
    experience?: number;
    spells?: readonly number[];
    /** as the game packs them: two kinds to a byte, then two spirits */
    skill?: readonly number[];
    skillPoints?: readonly number[];
}

export interface FakeOther {
    kind: number;
    x?: number;
    y?: number;
    facing?: number;
    left?: number;
    full?: number;
    /** what speaking to them sets off: none for one that no entry of the map stands for */
    event?: number;
}

export class FakeGame {
    readonly ram = new Uint8Array(0x20000);
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;
    /** the clock goes on at every read */
    isRunning = false;
    private readonly session;

    constructor(tracked: ReadonlySet<EvidenceGroup> = ALL_GROUPS) {
        this.ram[0x29] = 9;
        this.bright(15);
        this.ram.fill(0xff, 0xcc24, 0xcc5c);
        /* each row of what is worn has a byte behind it that ends it */
        for (const end of [0xcc2f, 0xcc3b, 0xcc47]) this.ram[end] = 0xfe;
        this.join(1, { level: 3, hp: 40, maxHp: 60 });
        this.goTo(128, 500, 440);
        this.session = sourceFor(tracked).createSession(this.memory);
    }

    word(offset: number, value: number): void {
        this.ram.set([value & 0xff, (value >> 8) & 0xff], offset);
    }

    /** the title: the memory as it is before anything is put in it */
    title(): void {
        this.ram.fill(FILLED);
    }
    bright(level: number): void {
        this.ram[0xe6] = level;
    }
    /** the next map's number is there while the last one is still seen */
    leaveFor(map: number): void {
        this.word(0xdc, map);
        this.ram[0xff] = 0x40;
    }
    goTo(map: number, x: number, y: number, facing = 0): void {
        this.word(0xdc, map);
        this.ram[0xff] = 0;
        this.at(1, x, y, facing);
    }
    at(who: number, x: number, y: number, facing = 0): void {
        const at = HEROES + (who - 1) * HERO_BYTES;
        this.word(at + 2, x);
        this.word(at + 4, y);
        this.ram[at + 0x10] = facing;
    }
    ledBy(who: number): void {
        this.word(0xd4, (who - 1) * HERO_BYTES);
    }
    /** in flight: which of the flights that go by themselves, 0 for the player's own */
    fly(x: number, y: number, heading: number, show = 0): void {
        this.ram[0x29] = 0;
        this.ram[0xe3] = 0x80 | show;
        this.word(0xf6, heading);
        this.word(0xfa, x);
        this.word(0xfc, y);
    }

    join(who: number, has: FakeHero): void {
        const at = HEROES + (who - 1) * HERO_BYTES;
        this.ram[at] = 1;
        this.ram[at + 0x180] = 0x7f + who;
        this.ram[at + 0x181] = (has.level ?? 1) - 1;
        this.word(at + 0x182, has.hp ?? 10);
        this.word(at + 0x184, has.maxHp ?? 10);
        this.ram[at + 0x186] = has.mp ?? 0;
        this.ram[at + 0x187] = has.maxMp ?? 0;
        this.ram.set(has.spells ?? [0, 0, 0, 0, 0, 0, 0, 0], at + 0x1c8);
        this.ram.set(has.skill ?? [0, 0, 0, 0, 0, 0, 0, 0], at + 0x1c0);
        this.ram.set(has.skillPoints ?? [0, 0, 0, 0, 0, 0, 0, 0], at + 0x1d0);
        this.long(at + 0x17d, has.next ?? 16);
        this.long(at + 0x18d, has.experience ?? 0);
        this.ram.set(has.worn ?? [0, 0, 0], at + 0x1e0);
        this.ram[at + 0x1e3] = (has.weapon ?? 1) * 9 + (has.forged ?? 0);
        this.ram[at + 0x1e4] = has.weapon ?? 1;
    }
    /** somebody near, in one of the nine records behind the heroes' */
    near(place: number, has: FakeOther): void {
        const record = (3 + place) * HERO_BYTES;
        const at = HEROES + record;
        this.ram[at] = 1;
        this.ram[at + 0x180] = has.kind;
        this.word(at + 2, has.x ?? 100);
        this.word(at + 4, has.y ?? 100);
        this.ram[at + 0x10] = has.facing ?? 1;
        this.word(at + 0x182, has.left ?? 20);
        this.word(at + 0x184, has.full ?? 20);
        const entry = 0xc800 + place * 16;
        this.word(at + 0x34, place * 16);
        this.ram[entry] = has.event === undefined ? 1 : 0x81;
        this.word(entry + 2, record);
        this.word(entry + 14, 0x4000 | (has.event ?? 0));
    }
    /** what the player typed, in the game's letters */
    called(who: number, name: string): void {
        const letters = [...name].map(c => (c === ' ' ? 0x80 : c.charCodeAt(0) - 65 + 0x9b));
        this.ram.fill(0, 0xcc00 + (who - 1) * 12, 0xcc00 + who * 12);
        this.ram.set(letters, 0xcc00 + (who - 1) * 12);
    }
    /** as the game's own order for it does: nothing but the state is changed */
    leave(who: number): void {
        this.ram[HEROES + (who - 1) * HERO_BYTES] = 0x80;
    }
    money(amount: number): void {
        this.long(0xcc6a, amount);
    }
    long(offset: number, value: number): void {
        this.ram.set([value & 0xff, (value >> 8) & 0xff, value >> 16], offset);
    }
    /** a place of the bag of things: which, and how many */
    carry(place: number, good: number, many: number): void {
        this.ram[0xcc48 + place] = (many << 5) | good;
    }
    /** a place in the row of what is worn on the head (0), the body or the arms; whoever has it on, or nobody */
    own(row: number, place: number, piece: number, by = 0): void {
        this.ram[0xcc24 + row * 12 + place] = (by << 6) | piece;
    }
    /** what the save remembers: the high half of the byte is something else's */
    mark(number: number, value: number): void {
        this.ram[0xcf00 + number] = 0xa0 | value;
    }
    /** a kind of weapon: how often it was forged, in whose hands (the high bits), and orbs so far */
    weapon(kind: number, forged: number, orbs: number, holder = 1): void {
        this.ram[0xcc54 + kind] = (holder << 6) | forged;
        this.ram[0xcfc0 + kind] = orbs;
        /* kept a second time among the marks; 0xff is a weapon nobody has */
        this.ram[0xcfb0 + kind] = forged === 0xff ? 0 : forged;
    }

    readonly memory: GameMemory = {
        buildId: US_BUILD,
        commandLine: [],
        moduleBase: 0n,
        read: (address, length) => {
            const at = Number(address) - WORK_RAM;
            if (this.reads.push(at) - 1 === this.failing) return null;
            if (this.isRunning) this.ram[0xf4] = ((this.ram[0xf4] ?? 0) + 1) & 0xff;
            return new Bytes(this.ram.slice(at, at + length));
        },
        isValidRange: () => true,
        resolveSymbol: () => null,
        refreshMappings: () => {},
    };

    look(): GameState | null {
        return this.session?.poll() ?? null;
    }
}
