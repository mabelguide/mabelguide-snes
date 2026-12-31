import { Bytes, type GameState } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { JU_BUILD } from './game-id.js';
import { source } from './source.js';

/*
 * A running game, made up: work RAM with what a test puts in it, and every read it was asked. The
 * offsets are written out, not the reader's own, so a slip in its table shows.
 */

const WORK_RAM = 0x7e0000;
const WORK_RAM_BYTES = 0x20000;
const PLAY = 0x08;

/** One of the 32 who can be in the room with her. */
export interface FakeEnemy {
    readonly slot?: number;
    readonly kind: number;
    readonly x?: number;
    readonly y?: number;
    readonly is?: number;
    readonly health?: number;
    readonly flash?: number;
    readonly part?: number;
}

export interface FakeGameOptions {
    readonly doing?: number;
    readonly area?: number;
    readonly room?: number;
    /** the room's place on its area's map, in screens */
    readonly at?: readonly [number, number];
    /** its size, in screens */
    readonly size?: readonly [number, number];
    readonly enemies?: readonly FakeEnemy[];
    readonly x?: number;
    readonly y?: number;
    readonly facing?: number;
    /** words of work RAM, by offset */
    readonly words?: Readonly<Record<number, number>>;
    /** bytes of it, by offset */
    readonly bytes?: Readonly<Record<number, number>>;
}

export class FakeGame {
    readonly ram = new Uint8Array(WORK_RAM_BYTES);
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;
    private readonly session;

    constructor(options: FakeGameOptions = {}) {
        const { doing = PLAY, area = 0, room = 0x91f8, at = [23, 0], facing = 8 } = options;
        this.word(0x998, doing);
        this.word(0x79f, area);
        this.word(0x79b, room);
        this.word(0x7a1, at[0]);
        this.word(0x7a3, at[1]);
        const [width, height] = options.size ?? [1, 1];
        this.word(0x7a9, width);
        this.word(0x7ab, height);
        for (const [i, enemy] of (options.enemies ?? []).entries()) this.enemy(enemy, i);
        this.word(0xaf6, options.x ?? 1);
        this.word(0xafa, options.y ?? 1);
        this.ram[0xa1e] = facing;
        this.word(0x9c2, 99);
        this.word(0x9c4, 99);
        for (const [offset, value] of Object.entries(options.words ?? {}))
            this.word(Number(offset), value);
        for (const [offset, value] of Object.entries(options.bytes ?? {}))
            this.ram[Number(offset)] = value;
        this.session = source.createSession(this.memory);
    }

    enemy(options: FakeEnemy, i = 0): void {
        const { kind, x = 100, y = 100, is = 0x2000, health = 20, flash = 0, part = 0, slot } = options;
        const at = 0xf78 + (slot ?? i) * 0x40;
        this.word(at, kind);
        this.word(at + 0x02, x);
        this.word(at + 0x06, y);
        this.word(at + 0x0e, is);
        this.word(at + 0x14, health);
        this.word(at + 0x24, flash);
        this.word(at + 0x3e, part);
    }

    word(offset: number, value: number): void {
        this.ram.set([value & 0xff, value >> 8], offset);
    }

    readonly memory: GameMemory = {
        buildId: JU_BUILD,
        commandLine: [],
        moduleBase: 0n,
        read: (address, length) => {
            const at = Number(address) - WORK_RAM;
            if (this.reads.push(at) - 1 === this.failing) return null;
            return new Bytes(this.ram.slice(at, at + length));
        },
        isValidRange: () => true,
        resolveSymbol: () => null,
        refreshMappings: () => {},
    };

    state(): GameState | null {
        return this.session?.poll() ?? null;
    }
}
