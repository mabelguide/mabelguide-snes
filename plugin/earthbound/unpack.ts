/*! Derived from monofuel/decompbound (MIT, Copyright (c) 2025 Author) */
import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';

/*
 * The cartridge's packed drawings, unpacked. A byte says what to do and how many times; a large
 * number of times takes a second byte. What is repeated is found by its place from the start.
 */

const END = 0xff;
const LONG = 0xe0;
/** the most that is ever unpacked at once: a bank of work RAM */
const MOST_BYTES = 0x10000;

const turned = (byte: number): number => {
    let out = 0;
    for (let bit = 0; bit < 8; bit++) out |= ((byte >> bit) & 1) << (7 - bit);
    return out;
};

export function unpack(rom: Cartridge, address: number): Uint8Array {
    const out: number[] = [];
    let at = address;
    const next = (): number => rom.byte(at++);
    const seen = (from: number): number => {
        const byte = out[from];
        guard(byte !== undefined, 'packed data repeats what is not there yet');
        return byte;
    };
    for (let order = next(); order !== END; order = next()) {
        const isLong = (order & LONG) === LONG;
        const what = isLong ? (order >> 2) & 7 : order >> 5;
        const times = (isLong ? ((order & 3) << 8) | next() : order & 31) + 1;
        guard(out.length + times <= MOST_BYTES, 'packed data goes on past a bank');
        if (what === 0) for (let i = 0; i < times; i++) out.push(next());
        else if (what === 1) {
            const byte = next();
            for (let i = 0; i < times; i++) out.push(byte);
        } else if (what === 2) {
            const [first, second] = [next(), next()];
            for (let i = 0; i < times; i++) out.push(first, second);
        } else if (what === 3) {
            const byte = next();
            for (let i = 0; i < times; i++) out.push((byte + i) & 0xff);
        } else {
            const from = (next() << 8) | next();
            for (let i = 0; i < times; i++)
                out.push(
                    what === 6
                        ? seen(from - i)
                        : what === 5
                          ? turned(seen(from + i))
                          : seen(from + i),
                );
        }
    }
    return Uint8Array.from(out);
}
