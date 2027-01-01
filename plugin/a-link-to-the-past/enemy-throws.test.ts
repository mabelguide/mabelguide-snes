import { describe, expect, it } from 'vitest';
import { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { BEING, LIVING, RAM, ROUTINE, SAVE } from './addresses.js';
import { CARTRIDGE, realCartridge } from './cartridge.fixtures.js';
import { ENEMIES } from './enemy-list.js';
import { homesOf, roomsOf } from './enemy-places.js';
import { isThere } from './enemy-signs.js';
import { loadArea } from './overworld.js';
import { cornerOf } from './palace-floors.js';
import { loadRoom } from './palace-rooms.js';
import { beingsOf } from './palace-things.js';

/*
 * The real cartridge's own routines, run for one enemy alone where it lives with him beside it: what it
 * throws comes out of the game itself, under an enemy's number, and has to be told from the enemy.
 */

const LONG_MS = 300_000;
const TURNS = 900;
const SLOTS = 16;
const MIDDLE = 8;
const KINDS: ReadonlySet<number> = new Set(ENEMIES.flatMap(e => e.kinds));
/* a statue on a wall, that is no enemy of the list */
const MEDUSA = 0xc5;
/* where he stands from it: below, and to its right, its left and above */
const BESIDE = [
    [0, 40],
    [48, 0],
    [-48, 0],
    [0, -48],
] as const;

interface Maker {
    readonly kind: number;
    readonly x: number;
    readonly y: number;
    readonly load: () => Machine;
    /** none in the open */
    readonly room?: number;
}

function makersOf(rom: Uint8Array, kinds: readonly number[]): Maker[] {
    const machine = new Machine(rom);
    const homes = homesOf(rom, machine);
    return kinds.map((kind): Maker => {
        if (kind === MEDUSA)
            for (const { id, entrance } of roomsOf(machine)) {
                const [one] = beingsOf(machine, id, new Set([kind]));
                const { left, top } = cornerOf(id);
                if (one)
                    return { kind, x: left + one.x, y: top + one.y, room: id, load: () => loadRoom(rom, id, entrance) };
            }
        const { at, x, y } = need(homes.find(h => h.kind === kind), `${kind} lives nowhere`);
        return 'area' in at
            ? { kind, x, y, load: () => loadArea(rom, at.area.index) }
            : { kind, x, y, room: at.room.id, load: () => loadRoom(rom, at.room.id, at.room.entrance) };
    });
}

function place({ wram }: Machine, { kind, x, y, room }: Maker, [across, down]: readonly [number, number]): void {
    const word = (offset: number, value: number) => wram.set([value & 0xff, (value >> 8) & 0xff], offset);
    wram[RAM.module] = room === undefined ? 0x09 : 0x07;
    wram[RAM.submodule] = 0;
    wram[RAM.indoors] = room === undefined ? 0 : 1;
    word(RAM.room, room ?? 0);
    word(RAM.x, x - MIDDLE + across);
    word(RAM.y, y - MIDDLE + down);
    word(RAM.screenX, x - 128);
    word(RAM.screenY, y - 112);
    wram[RAM.save + SAVE.health] = wram[RAM.save + SAVE.healthMax] = 160;
    wram.fill(0, BEING.state, BEING.state + SLOTS);
    wram[BEING.state] = 8;
    wram[BEING.kind] = kind;
    wram.set([(x - MIDDLE) & 0xff], BEING.xLow);
    wram.set([(x - MIDDLE) >> 8], BEING.xHigh);
    wram.set([(y - MIDDLE) & 0xff], BEING.yLow);
    wram.set([(y - MIDDLE) >> 8], BEING.yHigh);
}

/** The kind of everything it sent out that has an enemy's number, and whether we take it for one. */
function sentBy(maker: Maker): Map<number, boolean> {
    const machine = maker.load();
    const { wram } = machine;
    const loaded = wram.slice();
    const sent = new Map<number, boolean>();
    for (const beside of BESIDE) {
        wram.set(loaded);
        place(machine, maker, beside);
        for (let turn = 0; turn < TURNS; turn++) {
            wram[RAM.frame] = turn & 0xff;
            machine.run(ROUTINE.startDrawing, { bank: 6 });
            for (let slot = 0; slot < SLOTS; slot++)
                if (wram[BEING.state + slot] !== 0) machine.run(ROUTINE.oneBeing, { x: slot, bank: 6 });
            for (let slot = 1; slot < SLOTS; slot++) {
                const kind = wram[BEING.kind + slot] ?? 0;
                if (!LIVING.has(wram[BEING.state + slot] ?? 0) || !KINDS.has(kind)) continue;
                const isTaken = isThere(kind, offset => wram[offset + slot] ?? 0);
                sent.set(kind, (sent.get(kind) ?? false) || isTaken);
            }
        }
    }
    return sent;
}

describe.runIf(CARTRIDGE)('what the real game’s enemies throw', () => {
    it(
        'ALTTP-86: has an enemy’s number, and is never taken for the enemy',
        () => {
            /* who throws it, and the number of what comes out */
            const throws: ReadonlyArray<readonly [string, number, readonly number[]]> = [
                ['a soldier', 0x41, [0x41]],
                ['a bomb thrower', 0x4a, [0x4a]],
                ['a Hinox', 0x11, [0x4a]],
                ['a Medusa', MEDUSA, [0x55]],
                ['a Beamos', 0x61, [0x41, 0x61]],
                ['a Wizzrobe', 0x9b, [0x9b]],
                ['a Zazak', 0xa6, [0xa5]],
                ['a Lynel', 0xd0, [0xa5]],
                ['a Zirro', 0xa8, [0xa8]],
                ['a Gibo', 0xc3, [0xc3]],
                ['a Swamola', 0xcf, [0xcf]],
            ];
            const makers = makersOf(realCartridge(), throws.map(([, kind]) => kind));
            for (const [i, [who, , kinds]] of throws.entries()) {
                const sent = [...sentBy(need(makers[i], who))].sort(([a], [b]) => a - b);
                expect(sent, who).toEqual(kinds.map(kind => [kind, false]));
            }
        },
        LONG_MS,
    );
});
