import { CollectibleEntrySchema, type AssetOutput, type CollectibleEntry } from '@mabelguide/sdk';
import { z } from 'zod';

/** The rows of a built lists file, as the app reads them. */
export function rowsIn(outputs: readonly AssetOutput[]): Record<string, CollectibleEntry[]> {
    const [file] = outputs.filter(o => o.kind === 'notes');
    return z.record(z.array(CollectibleEntrySchema)).parse(JSON.parse(file?.json ?? 'null'));
}

/** Whether words name a thing she can find, by its own name. Power Bombs aren't the Bombs. */
export const namesItem = (words: string, label: string): boolean =>
    label === 'Bombs' ? /(?<!Power )\bBombs\b/.test(words) : words.includes(label);
