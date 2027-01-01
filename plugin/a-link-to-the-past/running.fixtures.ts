import { Bytes, type GameState } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import { need } from '../console/need.js';
import { RAM, SAVE } from './addresses.js';
import { US_BUILD } from './game-id.js';
import { source } from './source.js';

/* A running game, made up: work RAM with what a test puts in it, and every read it was asked. */

const WORK_RAM = 0x7e0000;
const WORK_RAM_BYTES = 0x20000;
const OVERWORLD = 0x09;
const NO_PALACE = 0xff;

export interface FakeGameOptions {
    readonly module?: number;
    readonly indoors?: boolean;
    readonly area?: number;
    readonly x?: number;
    readonly y?: number;
    readonly facing?: number;
    /** bytes of the save, by offset */
    readonly save?: Readonly<Record<number, number>>;
    /** the save's bytes for areas, by area */
    readonly areas?: Readonly<Record<number, number>>;
    /** the save's words for rooms, by room */
    readonly rooms?: Readonly<Record<number, number>>;
    /** the room he is in, and the dungeon it is of: 0xff is none */
    readonly room?: number;
    readonly palace?: number;
    /** the quarters of that room he has been in, a bit each, once the room is settled */
    readonly quarters?: number;
}

export class FakeGame {
    readonly ram = new Uint8Array(WORK_RAM_BYTES);
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;

    constructor(options: FakeGameOptions = {}) {
        const { module = OVERWORLD, indoors = false, area = 0x1b, facing = 2 } = options;
        this.ram[RAM.module] = module;
        this.ram[RAM.indoors] = indoors ? 1 : 0;
        this.ram[RAM.area] = area;
        this.ram[RAM.facing] = facing;
        this.word(RAM.x, options.x ?? 1);
        this.word(RAM.y, options.y ?? 1);
        this.word(RAM.room, options.room ?? 0);
        this.word(RAM.palace, options.palace ?? NO_PALACE);
        for (const [room, value] of Object.entries(options.rooms ?? {}))
            this.word(RAM.save + Number(room) * 2, value);
        if (options.quarters !== undefined) {
            this.word(RAM.quartersSeen, options.quarters);
            this.word(RAM.roomLoaded, options.room ?? 0);
        }
        const saved = { [SAVE.healthMax]: 24, [SAVE.health]: 20, ...options.save };
        for (const [at, value] of Object.entries(saved)) this.ram[RAM.save + Number(at)] = value;
        for (const [at, value] of Object.entries(options.areas ?? {}))
            this.ram[RAM.save + SAVE.areas + Number(at)] = value;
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
            if (this.reads.push(at) - 1 === this.failing) return null;
            return new Bytes(this.ram.slice(at, at + length));
        },
        isValidRange: () => true,
        resolveSymbol: () => null,
        refreshMappings: () => {},
    };

    /** one watch of the game, that goes on from poll to poll */
    session() {
        return need(source.createSession(this.memory), 'no session');
    }

    state(): GameState | null {
        return this.session().poll();
    }
}
