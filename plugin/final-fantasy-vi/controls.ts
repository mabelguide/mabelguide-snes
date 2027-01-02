import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { happened } from './flags.js';

/* The buttons as a new game sets them, named as the sdk's picture of the pad has them. */

type Row = NonNullable<ReferenceEntry['rows']>[number];

/** `short` is the line on the picture. */
const row = (
    buttons: readonly string[],
    label: string,
    short: string,
    detail: string,
    more: Pick<Row, 'when' | 'withDirection'> = {},
): Row => ({ buttons: [...buttons], label, short, detail, ...more });

export const CONTROLS: ReferenceSection = {
    id: 'controls',
    title: 'Controls',
    pad: 'snes',
    defaultOpen: false,
    entries: [
        {
            id: 'how-buttons',
            title: 'Walking about',
            rows: [
                row(['dpad'], 'D-pad', 'Walk', 'Walk'),
                row(['A'], 'A', 'Talk, open', 'Talk, open, choose'),
                row(['B'], 'B', 'Back', 'Back'),
                row(['X'], 'X', 'Menu', 'The menu'),
                row(['Y'], 'Y', 'Next party', 'The next party, where you lead more than one'),
                row(['start'], 'Start', 'Small map', 'On the World Map: hide or show the small map'),
            ],
        },
        {
            id: 'how-battle-buttons',
            title: 'In a fight',
            rows: [
                row(['L', 'R'], 'L and R', 'Run away', 'Hold both to run away', { when: ['held'] }),
                row(['X'], 'X', 'Next in line', 'Let somebody else who is ready go first'),
                row(['dpad'], 'Left', 'Other row', 'In the list of commands: change to the other row', { withDirection: 'left' }),
                row(['dpad'], 'Right', 'Defend', 'In the list of commands: defend', { withDirection: 'right' }),
                row(['start'], 'Start', 'Pause', 'Pause'),
            ],
        },
        {
            id: 'how-airship',
            title: 'Flying',
            revealWhen: happened(0x05e),
            rows: [
                row(['A'], 'A', 'Forward', 'Forward'),
                row(['dpad'], 'Left and Right', 'Turn', 'Left or right: turn. With L or R as well: turn sharply'),
                row(['dpad'], 'Up and Down', 'Lower, higher', 'Up or down: lower or higher'),
                row(['Y'], 'Y with a direction', 'Slide', 'Slide that way without turning', { when: ['with a direction'] }),
                row(['B'], 'B', 'Land', 'Land'),
                row(['X'], 'X', 'Go below', 'Go below, to change the party or save'),
            ],
        },
    ],
};
