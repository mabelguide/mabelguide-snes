import { Bytes, type GameState } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { kinds, sheetOfRows, TOWN, TOWN_KINDS, TOWN_ROWS } from './cartridge.fixtures.js';
import { ALL_GROUPS, type EvidenceGroup } from './evidence.js';
import { US_BUILD } from './game-id.js';
import { sourceFor } from './source.js';

/*
 * A running game, made up: work RAM with what a test puts in it, and every read it was asked. The
 * offsets are written out, not the reader's own, so a slip in its table shows.
 */

const WORK_RAM = 0x7e0000;
export const FIELD = 0xc0;
export const BATTLE = 0xc1;
export const MENU = 0xc3;
export const WORLD = 0xee;
/* the one he leads is the third person of the list */
const LEADER = 0x52;

export class FakeGame {
    readonly ram = new Uint8Array(0x20000);
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;
    /** the clock goes on at every read */
    isRunning = false;
    /** what happens just before the read of that number, counted from 0 */
    readonly before = new Map<number, () => void>();
    private readonly session;

    constructor(tracked: ReadonlySet<EvidenceGroup> = ALL_GROUPS) {
        this.enter(TOWN);
        this.at(3, 3);
        this.ram.set([2, 30, 5, 17], 0x21b);
        /* the bag is empty but for what a test puts in it */
        this.ram.fill(0xff, 0x1869, 0x1969);
        this.session = sourceFor(tracked).createSession(this.memory);
    }

    /** Goes into the made-up town, or another map with the same tiles. */
    enter(map: number): void {
        this.ram[0x1503] = FIELD;
        this.ram[0x84] = 0;
        this.word(0x82, map);
        /* above the number are marks of how he came in */
        this.word(0x1f64, map | 0x2000);
        this.ram[0x520 + 4] = TOWN_KINDS;
        this.ram.set([15, 15], 0x520 + 30);
        const sheet = sheetOfRows(TOWN_ROWS);
        for (let y = 0; y < 16; y++)
            this.ram.set(sheet.slice(y * 16, (y + 1) * 16), 0x10000 + y * 256);
        this.ram.set(kinds(), 0x7600);
        this.word(0x803, LEADER);
        /* the first of the list is someone else, elsewhere */
        this.word(0x86a, 9 * 16);
        this.word(0x86d, 3 * 16);
    }

    /** Puts him on a tile. */
    at(x: number, y: number, facing = 0): void {
        this.word(0x86a + LEADER, x * 16);
        this.word(0x86d + LEADER, y * 16);
        this.ram[0x87f + LEADER] = facing;
    }

    word(offset: number, value: number): void {
        this.ram.set([value & 0xff, value >> 8], offset);
    }

    readonly memory: GameMemory = {
        buildId: US_BUILD,
        commandLine: [],
        moduleBase: 0n,
        read: (address, length) => {
            const at = Number(address) - WORK_RAM;
            this.before.get(this.reads.length)?.();
            if (this.reads.push(at) - 1 === this.failing) return null;
            if (this.isRunning) this.tick();
            return new Bytes(this.ram.slice(at, at + length));
        },
        isValidRange: () => true,
        resolveSymbol: () => null,
        refreshMappings: () => {},
    };

    /** One look of the reader's, whatever the clock does. */
    look(): GameState | null {
        return this.session?.poll() ?? null;
    }

    /** The clock goes on by a frame. */
    tick(): void {
        this.ram[0x21e] = ((this.ram[0x21e] ?? 0) + 1) % 60;
    }

    /** What the reader says once the game has run on for a frame. */
    state(): GameState | null {
        this.look();
        this.tick();
        return this.look();
    }

    /** Out in the first world, on foot on a tile. */
    walk(x: number, y: number, facing: number): void {
        this.ram[0x1503] = WORLD;
        this.word(0x1f64, 0);
        this.ram[0x20] = 3;
        this.ram.set([x, 0, y], 0xe0);
        this.word(0x34, x * 16);
        this.word(0x38, y * 16);
        this.ram[0xf6] = facing;
    }

    /** He goes on by air or on a chocobo: his own tile stands still, as in the game. */
    ride(vehicle: number, x: number, y: number, turned: number): void {
        this.ram[0x20] = vehicle;
        this.word(0x73, turned);
        this.word(0x34, x);
        this.word(0x38, y);
    }
}
