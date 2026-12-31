import { CollectibleEntrySchema, type AssetOutput, type CollectibleEntry } from '@mabelguide/sdk';
import { z } from 'zod';

/** The rows of a built lists file, as the app reads them. */
export function rowsIn(outputs: readonly AssetOutput[]): Record<string, CollectibleEntry[]> {
    const [file] = outputs.filter(o => o.kind === 'notes');
    return z.record(z.array(CollectibleEntrySchema)).parse(JSON.parse(file?.json ?? 'null'));
}
