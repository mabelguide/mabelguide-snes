import type { InputFile } from '@mabelguide/sdk';

/* A Super Nintendo cartridge file, as the player's dump has it. */

/* a dump some copiers made starts with a header of the copier's own, 512 bytes */
const COPIER_HEADER_BYTES = 512;
const ROM_BLOCK_BYTES = 1024;
/* the cartridge's own header, in a LoROM; a HiROM has it a bank further on */
const HEADER_AT = { lorom: 0x7fc0, hirom: 0xffc0 } as const;
const TITLE_BYTES = 21;
const VERSION_IN_HEADER = 0x1b;
const CHECKSUM_IN_HEADER = 0x1e;

const headerBytesOf = (file: InputFile): number =>
    file.size % ROM_BLOCK_BYTES === COPIER_HEADER_BYTES ? COPIER_HEADER_BYTES : 0;

export interface CartridgeName {
    readonly title: string;
    readonly checksum: number;
    /** 0 for the first pressing */
    readonly version: number;
}

/** What a cartridge calls itself, or null for a file too short to be one. */
export function cartridgeNameOf(
    file: InputFile,
    layout: keyof typeof HEADER_AT = 'lorom',
): CartridgeName | null {
    const skip = headerBytesOf(file);
    if (file.size < skip + ROM_BLOCK_BYTES * 32) return null;
    const at = skip + HEADER_AT[layout];
    if (file.size < at + CHECKSUM_IN_HEADER + 2) return null;
    const title = file.read(at, TITLE_BYTES);
    const checksum = file.read(at + CHECKSUM_IN_HEADER, 2);
    return {
        title: Array.from(title, c => String.fromCharCode(c))
            .join('')
            .trim(),
        checksum: (checksum[0] ?? 0) | ((checksum[1] ?? 0) << 8),
        version: file.read(at + VERSION_IN_HEADER, 1)[0] ?? 0,
    };
}

/** The whole cartridge, without a copier's header. */
export function readCartridge(file: InputFile): Uint8Array {
    const skip = headerBytesOf(file);
    return file.read(skip, file.size - skip);
}
