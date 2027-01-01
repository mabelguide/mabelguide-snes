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
const PEOPLE = 0x99ce;
const PERSON_BYTES = 0x5f;

export class FakeGame {
    readonly ram = new Uint8Array(0x20000);
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;
    /** the clock goes on at every read */
    isRunning = false;
    private readonly session;

    constructor(tracked: ReadonlySet<EvidenceGroup> = ALL_GROUPS) {
        this.ledBy(2);
        this.goTo(1, 0, 1000, 2000);
        this.party(1);
        this.person(1, { level: 5, hp: 40, maxHp: 50, pp: 9, maxPp: 12 });
        this.session = sourceFor(tracked).createSession(this.memory);
    }

    word(offset: number, value: number): void {
        this.ram.set([value & 0xff, (value >> 8) & 0xff], offset);
    }
    amount(offset: number, value: number): void {
        this.word(offset, value & 0xffff);
        this.word(offset + 2, value >>> 16);
    }

    /** what the figure he leads is doing: nothing at all, 0xffff, where nobody is led */
    ledBy(doing: number): void {
        this.word(0xa92, doing);
    }
    at(x: number, y: number, facing = 4): void {
        this.word(0x9877, x);
        this.word(0x987b, y);
        this.word(0x987f, facing);
    }
    paint(tiles: number, colours: number): void {
        this.word(0x436e, tiles);
        this.word(0x4370, colours);
    }
    goTo(tiles: number, colours: number, x: number, y: number): void {
        this.paint(tiles, colours);
        this.at(x, y);
    }

    /** who walks with him: 1 to 4 are the friends, the rest are guests */
    party(...who: number[]): void {
        this.ram.fill(0, 0x986f, 0x9875);
        this.ram.set(who, 0x986f);
        this.ram[0x98a3] = who.length;
    }
    person(
        who: number,
        has: {
            level: number;
            hp: number;
            maxHp: number;
            pp: number;
            maxPp: number;
            things?: readonly number[];
            /** the places among their things, from one, of what they wear */
            worn?: readonly number[];
        },
    ): void {
        const at = PEOPLE + (who - 1) * PERSON_BYTES;
        this.ram[at + 5] = has.level;
        this.word(at + 10, has.maxHp);
        this.word(at + 12, has.maxPp);
        this.ram.fill(0, at + 35, at + 53);
        this.ram.set(has.things ?? [], at + 35);
        this.ram.set(has.worn ?? [], at + 49);
        /* what is shown, and beside it what it rolls to */
        this.word(at + 69, has.hp);
        this.word(at + 71, 1);
        this.word(at + 75, has.pp);
        this.word(at + 77, 2);
    }
    /** a mark of the story, counted from one */
    mark(...marks: number[]): void {
        for (const mark of marks) {
            const at = 0x9c08 + ((mark - 1) >> 3);
            this.ram[at] = (this.ram[at] ?? 0) | (1 << ((mark - 1) & 7));
        }
    }

    /** somebody who is drawn about him, in one of the game's places for them */
    figure(
        slot: number,
        is: { x: number; y: number; person: number; foe?: number; doing?: number },
    ): void {
        const put = (list: number, value: number): void => this.word(list + slot * 2, value);
        put(0xa62, is.doing ?? 20);
        put(0xb8e, is.x);
        put(0xbca, is.y);
        put(0x2c9a, is.person);
        put(0x2d12, is.foe ?? 0xffff);
    }
    /** one of a fight: his side has the first eight places */
    fighter(
        slot: number,
        is: { foe: number; left: number; full: number; isIn?: boolean; side?: number },
    ): void {
        const at = 0x9fac + slot * 78;
        this.word(at, is.foe);
        this.ram[at + 12] = is.isIn === false ? 0 : 1;
        this.ram[at + 14] = is.side ?? 1;
        this.word(at + 17, is.left);
        this.word(at + 21, is.full);
    }
    fighting(isOn: boolean): void {
        this.word(0x9643, isOn ? 1 : 0);
    }

    readonly memory: GameMemory = {
        buildId: US_BUILD,
        commandLine: [],
        moduleBase: 0n,
        read: (address, length) => {
            const at = Number(address) - WORK_RAM;
            if (this.reads.push(at) - 1 === this.failing) return null;
            if (this.isRunning) this.tick(1);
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
    tick(frames: number): void {
        this.ram[2] = ((this.ram[2] ?? 0) + frames) & 0xff;
    }
    /** What the reader says once everything has stood still for a second. */
    state(): GameState | null {
        this.look();
        this.tick(60);
        return this.look();
    }
}
