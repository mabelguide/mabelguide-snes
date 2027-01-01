import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { happened } from './flags.js';

/* The buttons as a new game sets them. The sdk after 0.61.0 has a picture of this console's pad: with it each
 * row can name its buttons, and the page is drawn on the pad. */

type Row = NonNullable<ReferenceEntry['rows']>[number];

const row = (label: string, detail: string): Row => ({ label, detail });

export const CONTROLS: ReferenceSection = {
    id: 'controls',
    title: 'Controls',
    defaultOpen: false,
    entries: [
        {
            id: 'how-buttons',
            title: 'Walking about',
            rows: [
                row('D-pad', 'Walk'),
                row('A', 'Talk, open, choose'),
                row('B', 'Back'),
                row('X', 'The menu'),
                row('Y', 'The next party, where you lead more than one'),
                row('Start', 'On the World Map: hide or show the small map'),
            ],
        },
        {
            id: 'how-battle-buttons',
            title: 'In a fight',
            rows: [
                row('L and R', 'Hold both to run away'),
                row('X', 'Let somebody else who is ready go first'),
                row('Left', 'In the list of commands: change to the other row'),
                row('Right', 'In the list of commands: defend'),
                row('Start', 'Pause'),
            ],
        },
        {
            id: 'how-airship',
            title: 'Flying',
            revealWhen: happened(0x05e),
            rows: [
                row('A', 'Forward'),
                row('Left and Right', 'Turn. With L or R as well: turn sharply'),
                row('Up and Down', 'Lower and higher'),
                row('Y with a direction', 'Slide that way without turning'),
                row('B', 'Land'),
                row('X', 'Go below, to change the party or save'),
            ],
        },
    ],
};
