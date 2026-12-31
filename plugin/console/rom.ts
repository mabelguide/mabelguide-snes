import { guard } from '@mabelguide/sdk';

/** Where one of the console's own addresses is in the file: it depends on the cartridge's board. */
export type Board = (address: number) => number;

const LOROM_BANK_BYTES = 0x8000;
/** Each bank is 32 KB of the file, seen at the bank's upper half. */
export const lorom: Board = address =>
    ((address >> 16) & 0x7f) * LOROM_BANK_BYTES + (address & 0x7fff);

const HIROM_FIRST_BANK = 0xc00000;
/** The banks from C0 on are the file from end to end. */
export const hirom: Board = address => address - HIROM_FIRST_BANK;

/** A cartridge read by the console's own addresses. */
export class Cartridge {
    constructor(
        protected readonly bytes: Uint8Array,
        protected readonly board: Board,
    ) {}

    private inFile(at: number): number {
        const value = this.bytes[at];
        guard(value !== undefined, () => `${at.toString(16)} is not in the cartridge`);
        return value;
    }

    byte(address: number): number {
        return this.inFile(this.board(address));
    }

    word(address: number): number {
        const at = this.board(address);
        return this.inFile(at) | (this.inFile(at + 1) << 8);
    }

    /** a whole address: an offset, then its bank */
    long(address: number): number {
        return this.word(address) | (this.byte(address + 2) << 16);
    }

    part(address: number, length: number): Uint8Array {
        const at = this.board(address);
        guard(at >= 0 && at + length <= this.bytes.length, 'a part past the cartridge');
        return this.bytes.subarray(at, at + length);
    }
}
