import { Machine } from '../console/machine.js';
import { coloursAt } from '../console/tiles.js';
import { ENEMY, RAM } from './addresses.js';
import { SCREEN_BLOCKS } from './blocks.js';
import type { Rom } from './rom.js';
import type { Room, RoomState } from './rooms.js';

/*
 * A room with those who live in it, brought to life by the cartridge's own routines, a turn at a
 * time, so that each can be drawn as it is. Where the routines and what they read are is from the
 * two sources named in addresses.ts. Nothing is shown or heard, and nobody plays.
 */

/** The cartridge's routines, by the console's own addresses. */
const RUN = {
    /** makes those of the room's list, and gets their tiles ready */
    make: 0xa08a1e,
    begin: 0xa08a9e,
    /** a turn: who is near enough to act, and then what each does */
    choose: 0xa08eb6,
    act: 0xa08fd4,
    /** a turn of what they throw, and of what trails behind them */
    fly: 0x868104,
} as const;
/* they are called with words of 16 bits, and end with a far return */
const CALL_AT = 0x7fff00;
const callOf = (address: number): readonly number[] => [
    0xc2, 0x30, 0x22, address & 0xff, (address >> 8) & 0xff, address >> 16, 0x6b,
];

/** What a routine finds of the room and of her, in work RAM. */
const SET = {
    blocksAcross: 0x7a5,
    blocksDown: 0x7a7,
    levelBytes: 0x7b9,
    roomState: 0x7bb,
    beings: 0x7cf,
    beingSet: 0x7d1,
    radiusX: 0xafe,
    radiusY: 0xb00,
    everyoneActs: 0x183c,
    thrownAct: 0x198d,
} as const;
const PLAY = 8;
const SHE_IS_AT = 0x40;
const HER_RADII = [5, 0x15] as const;
const LEVEL_AT = 0x10002;
const LEVEL_MORE_AT = 0x16402;
/* the routines put tiles here for the screen's blank to copy, which never comes */
const TILES_READY = { from: 0x7000, to: 0x9800, vram: 0xd800 } as const;
const THROWN_ON = 0x8000;
/* what is to be drawn, by layer: the console empties it as it draws, and nothing is drawn here */
const TO_DRAW = { from: 0xf68, to: 0xf78 } as const;
const COLOURS_AT = 0xc200;
/** the picture chip's memory the tiles of living things are in, and the colours that are theirs */
export const THEIR_TILES = 0xc000;
const THEIR_COLOURS = 128 * 4;
const ROWS = 8;
/** where a room's list of kinds is: a word for the kind and one for its row, 32 at most */
const SETS = 0xb40000;
const SET_BYTES = 4;
const LAST_IN_SET = 0xffff;
export const SLOTS = 32;

export class Stage {
    private readonly machine: Machine;

    constructor(
        cartridge: Uint8Array,
        private readonly rom: Rom,
        room: Room,
        private readonly state: RoomState,
    ) {
        this.machine = new Machine(cartridge);
        this.furnish(room);
        this.call(RUN.make);
        const { wram, vram } = this.machine;
        vram.set(wram.subarray(TILES_READY.from, TILES_READY.to), TILES_READY.vram);
        this.call(RUN.begin);
    }

    get vram(): Uint8Array {
        return this.machine.vram;
    }

    /** Whether the room's list gives a kind a row of colours, and not one the room has anyway. */
    bringsColours(kind: number): boolean {
        const list = SETS + this.state.beingSet;
        for (let i = 0; i < SLOTS; i++) {
            const named = this.rom.word(list + i * SET_BYTES);
            if (named === LAST_IN_SET) break;
            if (named === kind) return this.rom.word(list + i * SET_BYTES + 2) < ROWS;
        }
        return false;
    }

    /** Eight rows of sixteen colours, RGBA, as they are now. */
    colours(): Uint8Array {
        return coloursAt(this.machine, COLOURS_AT).slice(THEIR_COLOURS);
    }

    /** A word of one of the 32. */
    word(slot: number, offset: number): number {
        return this.machine.word(RAM.enemies + slot * ENEMY.bytes + offset);
    }

    turn(): void {
        this.set(SET.everyoneActs, 1);
        this.machine.wram.fill(0, TO_DRAW.from, TO_DRAW.to);
        this.call(RUN.choose);
        this.call(RUN.act);
    }

    /** A turn of what they throw, after theirs. */
    fly(): void {
        this.set(SET.thrownAct, THROWN_ON);
        this.call(RUN.fly);
    }

    /** A word of one of the things thrown, `at` naming which of its words. */
    thrown(index: number, at: number): number {
        return this.machine.word(at + index * 2);
    }

    private set(offset: number, value: number): void {
        this.machine.wram[offset] = value & 0xff;
        this.machine.wram[offset + 1] = value >> 8;
    }

    private call(routine: number): void {
        this.machine.wram.set(callOf(routine), CALL_AT & 0x1ffff);
        this.machine.run(CALL_AT);
    }

    private furnish(room: Room): void {
        const { rom, state } = this;
        const level = rom.unpack(state.level);
        const bytes = (level[0] ?? 0) | ((level[1] ?? 0) << 8);
        const words: ReadonlyArray<readonly [offset: number, value: number]> = [
            [RAM.room, room.id],
            [RAM.area, room.area],
            [RAM.roomWidth, room.width],
            [RAM.roomHeight, room.height],
            [SET.blocksAcross, room.width * SCREEN_BLOCKS],
            [SET.blocksDown, room.height * SCREEN_BLOCKS],
            [SET.levelBytes, bytes],
            [SET.roomState, state.at],
            [SET.beings, state.beings],
            [SET.beingSet, state.beingSet],
            [RAM.gameState, PLAY],
            [RAM.x, SHE_IS_AT],
            [RAM.y, SHE_IS_AT],
            [RAM.energy, 99],
            [RAM.energyMax, 99],
            [SET.radiusX, HER_RADII[0]],
            [SET.radiusY, HER_RADII[1]],
        ];
        for (const [offset, value] of words) this.set(offset, value);
        this.machine.wram.set(level.subarray(2, 2 + bytes), LEVEL_AT);
        this.machine.wram.set(level.subarray(2 + bytes, 2 + bytes + bytes / 2), LEVEL_MORE_AT);
    }
}
