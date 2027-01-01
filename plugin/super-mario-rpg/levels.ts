/*
 * How much experience each level stands for in all, from the second on. `cartridge.test.ts` holds it to the cartridge.
 */
/* prettier-ignore */
export const LEVELS_AT: readonly number[] = [
    16, 48, 84, 130, 200, 290, 402, 538, 700, 890, 1110, 1360, 1640, 1950, 2290, 2660, 3060, 3490, 3950,
    4440, 4960, 5510, 6088, 6692, 7320, 7968, 8634, 9315, 9999,
];

/** How much is still to come before the next level, of how much it takes; at the last there is no more. */
export function nextLevel(
    level: number,
    experience: number,
): { readonly toNext: number; readonly step?: number } {
    const at = LEVELS_AT[level - 1];
    if (at === undefined) return { toNext: 0 };
    return { toNext: Math.max(0, at - experience), step: at - (LEVELS_AT[level - 2] ?? 0) };
}
