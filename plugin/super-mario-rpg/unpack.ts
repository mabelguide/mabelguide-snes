/*! Derived from verdite-project/super-mario-rpg-disasm (MIT, Copyright (c) 2026 the tales-of-phantasia-disasm contributors) */
import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';

/*
 * The game's packed blocks. A block is a byte that nothing reads, then orders: bytes as they are,
 * runs of several kinds, and copies of what was written before.
 */

const PLAIN_UP_TO = 0xf0;
const END = 0xff;
/* a block goes into one bank of the console's memory */
const MOST_BYTES = 0x10000;

const signed = (byte: number): number => (byte > 0x7f ? byte - 0x100 : byte);

export function unpack(rom: Cartridge, address: number): Uint8Array {
    const out: number[] = [];
    let at = address + 1;
    const next = (): number => rom.byte(at++);
    const some = (count: number): number[] => Array.from({ length: count }, next);
    const times = (count: number, values: readonly number[]): void => {
        /* spread-ok: an order repeats a few bytes */
        for (let i = 0; i < count; i++) out.push(...values);
    };
    const each = (count: number, value: (i: number) => number): void => {
        for (let i = 0; i < count; i++) out.push(value(i) & 0xff);
    };
    /** the same few bytes in front of each byte that follows */
    const inFront = (size: number, least: number): void => {
        const count = next() + least;
        const front = some(size);
        /* spread-ok: a few bytes */
        for (let i = 0; i < count; i++) out.push(...front, next());
    };
    const copy = (distance: number, count: number): void => {
        guard(distance <= out.length, () => `a copy of what is not there yet, ${address.toString(16)}`);
        for (let i = 0; i < count; i++) out.push(out[out.length - distance] ?? 0);
    };
    const orders: ReadonlyArray<() => void> = [
        () => {
            const b = next();
            times((b & 15) + 3, [b >> 4]);
        },
        () => {
            const n = next();
            times(n + 4, some(1));
        },
        () => {
            const n = next();
            const b = next();
            times(n + 2, [b & 15, b >> 4]);
        },
        () => {
            const n = next();
            times(n + 2, some(2));
        },
        () => {
            const n = next();
            times(n + 2, some(3));
        },
        () => inFront(1, 4),
        () => inFront(2, 3),
        () => inFront(3, 2),
        () => {
            const n = next();
            const v = next();
            each(n + 4, i => v + i);
        },
        () => {
            const n = next();
            const v = next();
            each(n + 4, i => v - i);
        },
        () => {
            const n = next();
            const [v = 0, step = 0] = some(2);
            each(n + 5, i => v + i * step);
        },
        () => {
            const n = next();
            const [low = 0, high = 0, step = 0] = some(3);
            for (let i = 0; i < n + 3; i++) {
                const word = (low | (high << 8)) + i * signed(step);
                out.push(word & 0xff, (word >> 8) & 0xff);
            }
        },
        () => {
            const [low = 0, b = 0] = some(2);
            copy((((b & 15) << 8) | low) + 1, (b >> 4) + 4);
        },
        () => {
            const [d = 0, n = 0] = some(2);
            copy(d + 1, n + 20);
        },
        () => {
            const b = next();
            copy((b >> 4) * 8 + 8, (b & 15) + 3);
        },
    ];
    for (let order = next(); order !== END; order = next()) {
        /* spread-ok: fewer than 256 bytes */
        if (order < PLAIN_UP_TO) out.push(...some(order + 1));
        else orders[order - PLAIN_UP_TO]?.();
        guard(out.length <= MOST_BYTES, () => `a block past a bank, ${address.toString(16)}`);
    }
    return Uint8Array.from(out);
}

/** Where each block of a run of banks begins: numbered through, as the game numbers them. */
export function blocksOf(
    rom: Cartridge,
    { first, banks }: { readonly first: number; readonly banks: number },
): number[] {
    return Array.from({ length: banks }, (_, i) => first + i * 0x10000).flatMap(bank =>
        Array.from({ length: rom.word(bank) / 2 }, (_, n) => bank + rom.word(bank + n * 2)),
    );
}
