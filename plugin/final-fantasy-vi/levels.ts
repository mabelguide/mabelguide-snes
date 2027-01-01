/*
 * How much experience each level takes from the one before, the second first: the game's own table
 * holds an eighth of it (C2/6081, and C3/60DA for its menu). `cartridge.test.ts` holds it to the cartridge.
 */
const EIGHTHS = 8;
/* prettier-ignore */
const STEPS: readonly number[] = [
    4, 8, 14, 24, 34, 48, 62, 79, 99, 120, 143, 169, 195, 224, 257, 289,
    323, 360, 402, 441, 484, 528, 575, 627, 674, 728, 785, 842, 899, 961, 1025, 1088,
    1157, 1224, 1296, 1370, 1443, 1522, 1599, 1680, 1763, 1850, 1936, 2024, 2117, 2208, 2305, 2401,
    2500, 2602, 2704, 2808, 2916, 3024, 3137, 3248, 3365, 3481, 3599, 3722, 3843, 3970, 4096, 4224,
    4357, 4488, 4625, 4762, 4899, 5041, 5183, 5330, 5477, 5625, 5774, 5929, 6083, 6241, 6400, 6562,
    6724, 6888, 7056, 7225, 7397, 7569, 7743, 7921, 8100, 8282, 8464, 8648, 8836, 9025, 9217, 9409,
    9603, 11111,
];

export const LEVEL_STEPS: readonly number[] = STEPS.map(step => step * EIGHTHS);

/** How much is still to come before the next level, of how much it takes; at the last there is no more. */
export function nextLevel(
    level: number,
    experience: number,
): { readonly toNext: number; readonly step?: number } {
    const step = LEVEL_STEPS[level - 1];
    if (step === undefined) return { toNext: 0 };
    const needed = LEVEL_STEPS.slice(0, level).reduce((sum, n) => sum + n, 0);
    return { toNext: needed - experience, step };
}
