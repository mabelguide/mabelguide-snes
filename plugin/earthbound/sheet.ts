/* How the one sheet with the whole world on it is divided. Shared by the reader and the builder. */

export const BLOCK_PX = 32;
export const BLOCKS_ACROSS = 256;
export const BLOCKS_DOWN = 320;
/** a sector, in blocks: its tiles and colours are the same all over */
export const SECTOR = { across: 8, down: 4 } as const;
export const SECTORS_ACROSS = BLOCKS_ACROSS / SECTOR.across;
export const SECTOR_PX = {
    across: SECTOR.across * BLOCK_PX,
    down: SECTOR.down * BLOCK_PX,
} as const;
export const SHEET_PX = {
    across: BLOCKS_ACROSS * BLOCK_PX,
    down: BLOCKS_DOWN * BLOCK_PX,
} as const;
