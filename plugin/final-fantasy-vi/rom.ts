import { guard } from '@mabelguide/sdk';
import { Cartridge, hirom } from '../console/rom.js';

/* The cartridge by the console's own addresses, and its packed data unpacked. */

const SHORT_BYTES = 2;
const LONG_BYTES = 3;

/** A list of parts: where each starts is in a table, counted from `base`. */
export interface Table {
    readonly pointers: number;
    readonly base: number;
    readonly pointerBytes: typeof SHORT_BYTES | typeof LONG_BYTES;
}

export class Rom extends Cartridge {
    constructor(bytes: Uint8Array) {
        super(bytes, hirom);
    }

    /** Where the nth part of a table starts. */
    at({ pointers, base, pointerBytes }: Table, n: number): number {
        const from = pointers + n * pointerBytes;
        return base + (pointerBytes === LONG_BYTES ? this.long(from) : this.word(from));
    }

    /** What is packed at `address`, unpacked. */
    unpack(address: number): Uint8Array {
        return unpack(this.part(address + SHORT_BYTES, this.word(address) - SHORT_BYTES));
    }
}

/* the last 2 KB made, which a repeat names by its place there and not by how far back it is */
const WINDOW_BYTES = 0x800;
const WINDOW_START = 0x7de;
const SHORTEST_REPEAT = 3;

/**
 * The format: a byte of eight marks, the lowest first, then what each is for: a byte as it is, or
 * two bytes that say where in the window to repeat from (11 bits) and how many bytes (5 bits).
 */
export function unpack(from: Uint8Array): Uint8Array {
    const out: number[] = [];
    const window = new Uint8Array(WINDOW_BYTES);
    let put = WINDOW_START;
    const make = (value: number): void => {
        out.push(value);
        window[put] = value;
        put = (put + 1) % WINDOW_BYTES;
    };
    for (let at = 0; at < from.length;) {
        const marks = from[at++] ?? 0;
        for (let mark = 0; mark < 8 && at < from.length; mark++) {
            const low = from[at++] ?? 0;
            if (((marks >> mark) & 1) !== 0) {
                make(low);
                continue;
            }
            const high = from[at++];
            guard(high !== undefined, 'packed data ends in the middle of a repeat');
            const start = low | ((high & 7) << 8);
            const count = (high >> 3) + SHORTEST_REPEAT;
            for (let i = 0; i < count; i++) make(window[(start + i) % WINDOW_BYTES] ?? 0);
        }
    }
    return Uint8Array.from(out);
}
