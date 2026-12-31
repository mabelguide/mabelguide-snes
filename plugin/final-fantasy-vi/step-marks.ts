import type { Condition } from '@mabelguide/sdk';
import { happened } from './flags.js';
import type { Step } from './steps.js';

/** Each way a step can be over by its own marks. */
export function waysOver({ over, takesAll, stillThere }: Step): Condition[] {
    const marks = over.map(happened);
    if (takesAll) return [{ all: marks }];
    if (stillThere === undefined) return marks;
    return marks.map(mark => ({ all: [mark, { not: happened(stillThere) }] }));
}
