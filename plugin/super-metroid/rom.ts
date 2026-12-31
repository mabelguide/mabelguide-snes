import { Cartridge, lorom } from '../console/rom.js';

/* The cartridge by the console's own addresses, and its packed data unpacked. */

export class Rom extends Cartridge {
    constructor(bytes: Uint8Array) {
        super(bytes, lorom);
    }

    /** What is packed at `address`, unpacked. */
    unpack(address: number): Uint8Array {
        return unpack(this.bytes, this.board(address));
    }
}

const END = 0xff;
/* nothing the game unpacks is bigger than its 128 KB of memory */
const MOST_BYTES = 0x20000;

const COPY = 0x00;
const REPEAT = 0x20;
const REPEAT_PAIR = 0x40;
/* from here on it repeats what it has made: from its start, or so many bytes back */
const AGAIN = 0x80;
const AGAIN_BACK = 0xc0;
const TURNED = 0x20;

/**
 * The format: a byte says what to do (3 bits) and how many bytes it makes (5 bits), or, starting
 * with 111, the same in two bytes with a count of 10 bits.
 */
function unpack(from: Uint8Array, start: number): Uint8Array {
    const out = new Uint8Array(MOST_BYTES);
    let at = start;
    let made = 0;
    const next = (): number => {
        const value = from[at++];
        if (value === undefined) throw new Error('packed data ran past the cartridge');
        return value;
    };
    for (;;) {
        const head = next();
        if (head === END) return out.slice(0, made);
        const isLong = (head & 0xe0) === 0xe0;
        const what = (isLong ? head << 3 : head) & 0xe0;
        const count = (isLong ? ((head & 3) << 8) | next() : head & 0x1f) + 1;
        if (made + count > MOST_BYTES) throw new Error('packed data is not what it should be');
        const end = made + count;
        if (what >= AGAIN) {
            let source = what >= AGAIN_BACK ? made - next() : next() | (next() << 8);
            const turn = (what & TURNED) !== 0 ? 0xff : 0;
            while (made < end) out[made++] = (out[source++] ?? 0) ^ turn;
        } else if (what === COPY) while (made < end) out[made++] = next();
        else if (what === REPEAT) {
            out.fill(next(), made, end);
            made = end;
        } else if (what === REPEAT_PAIR) {
            const pair = [next(), next()] as const;
            for (let i = 0; made < end; i++) out[made++] = pair[i & 1] ?? 0;
        } else {
            /* what is left counts up from a byte */
            for (let value = next(); made < end; value++) out[made++] = value;
        }
    }
}
