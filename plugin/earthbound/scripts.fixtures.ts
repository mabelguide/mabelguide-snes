import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { ordersOf, readBlock, type Block } from './scripts.js';

/*
 * All the scripts of the cartridge, for a test that asks what the game ever does. They are read as
 * scripts from where people, doors and spots on the floor begin one. What only the game's own code
 * begins lies between those: it is taken where reading on from one script ends just where the next
 * known one begins, so no byte in the midst of an order is taken for an order.
 */

const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;
const PEOPLE = 1584;
const PERSON_BYTES = 17;
const PERSON_SCRIPTS = [9, 13] as const;
const SQUARES = 32 * 40;
const BANK = 0xcf0000;
/* where a door's, a switch's and a spot's record has its script, by what kind it is */
const SCRIPT_IN: ReadonlyMap<number, number> = new Map([
    [0, 2],
    [2, 0],
    [5, 0],
    [6, 0],
]);
const LAST_KIND = 6;
const MOST_IN_A_SQUARE = 200;
const LONGEST_GAP = 0x1800;

const isScript = (at: number): boolean => at >= SCRIPTS.from && at < SCRIPTS.to;

function starts(rom: Cartridge): number[] {
    const out: number[] = [];
    for (let i = 0; i < PEOPLE; i++)
        for (const offset of PERSON_SCRIPTS) {
            const at = ROM.people + i * PERSON_BYTES + offset;
            if (rom.byte(at + 3) === 0) out.push(rom.long(at));
        }
    for (let square = 0; square < SQUARES; square++) {
        const list = rom.long(ROM.doors + square * 4);
        const count = rom.word(list);
        if (count > MOST_IN_A_SQUARE) continue;
        for (let i = 0; i < count; i++) {
            const at = list + 2 + i * 5;
            const kind = rom.byte(at + 2);
            if (kind > LAST_KIND) break;
            const offset = SCRIPT_IN.get(kind);
            if (offset !== undefined) out.push(rom.long((BANK | rom.word(at + 3)) + offset));
        }
    }
    return out.filter(isScript);
}

export function everyScript(rom: Cartridge): Map<number, Block> {
    const blocks = new Map<number, Block>();
    const follow = (from: readonly number[]): void => {
        const waiting = [...from];
        for (let at = waiting.pop(); at !== undefined; at = waiting.pop()) {
            if (blocks.has(at)) continue;
            const block = readBlock(rom, at);
            blocks.set(at, block);
            waiting.push(...block.leads);
        }
    };
    follow(starts(rom));
    for (let before = 0; before !== blocks.size;) {
        before = blocks.size;
        const known = [...blocks.keys()].sort((a, b) => a - b);
        for (const [i, from] of known.entries()) {
            const next = known[i + 1] ?? 0;
            let at = blocks.get(from)?.end ?? next;
            if (next - at > LONGEST_GAP) continue;
            const between: number[] = [];
            while (at < next) {
                between.push(at);
                at = readBlock(rom, at).end;
            }
            if (at === next) follow(between);
        }
    }
    return blocks;
}

/* a thing of the room that one looks at, and what its script then does: a mark, or something given */
const LOOKED_AT = 5;
const DOES: readonly number[] = [0x04, 0x1d00, 0x1d0e];
const SQUARE_PX = 256;
const ACROSS = 32;
/** The spots of the rooms with nobody there, where a look makes a mark of the save or gives him something. */
export function spotsThatDo(rom: Cartridge): Array<{ readonly x: number; readonly y: number }> {
    const out: Array<{ readonly x: number; readonly y: number }> = [];
    for (let square = 0; square < SQUARES; square++) {
        const list = rom.long(ROM.doors + square * 4);
        const count = rom.word(list);
        if (count > MOST_IN_A_SQUARE) continue;
        for (let i = 0; i < count; i++) {
            const at = list + 2 + i * 5;
            const kind = rom.byte(at + 2);
            if (kind > LAST_KIND) break;
            if (kind !== LOOKED_AT) continue;
            const script = rom.long(BANK | rom.word(at + 3));
            if (!isScript(script) || ![...ordersOf(rom, script)].some(o => DOES.includes(o.order)))
                continue;
            out.push({
                x: (square % ACROSS) * SQUARE_PX + rom.byte(at + 1) * 8,
                y: Math.floor(square / ACROSS) * SQUARE_PX + rom.byte(at) * 8,
            });
        }
    }
    return out;
}
