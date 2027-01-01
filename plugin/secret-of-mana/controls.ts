import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { overStep } from './guide.js';

/*
 * The buttons, named as the sdk's picture of the pad has them. Each line was pressed in the emulator's core on a
 * laptop (README.md), and what wasn't pressed isn't here.
 */

type Row = NonNullable<ReferenceEntry['rows']>[number];

/** `short` is the line on the picture. */
const row = (
    buttons: readonly string[],
    label: string,
    short: string,
    detail: string,
    more: Pick<Row, 'when' | 'with'> = {},
): Row => ({ buttons: [...buttons], label, short, detail, ...more });

export const CONTROLS: ReferenceSection = {
    id: 'controls',
    title: 'Controls',
    pad: 'snes',
    defaultOpen: false,
    entries: [
        {
            id: 'how-walking',
            title: 'Walking and Fighting',
            rows: [
                row(['dpad'], 'D-pad', 'Walk', 'Walk'),
                row(
                    ['B'],
                    'B',
                    'Strike, talk',
                    'Strike with the weapon in hand, or talk to whoever is before you',
                ),
                row(
                    ['B'],
                    'B, held',
                    'Charge a blow',
                    'Once you are good enough with the weapon: fill the gauge further, and let go to strike',
                    { when: ['held'] },
                ),
                row(
                    ['L', 'R'],
                    'L or R with B',
                    'Walk sideways',
                    'Hold both to walk without turning round',
                    { with: ['B'] },
                ),
                row(['A'], 'A', 'Run', 'Run straight on, the way you face. It empties the gauge'),
                row(['Y'], 'Y', 'Your ring', 'Open the ring of the one you lead'),
                row(['X'], 'X', 'The others’ ring', 'Open the ring of one of the others'),
                row(['select'], 'Select', 'Lead another', 'Lead the next of the three'),
            ],
        },
        {
            id: 'how-rings',
            title: 'In the Rings',
            rows: [
                row(
                    ['dpad'],
                    'D-pad',
                    'Turn, change ring',
                    'Left and right turn the ring. Up and down change between weapons, things, magic and the screens',
                ),
                row(['B'], 'B', 'Choose', 'Choose what is in front'),
                row(['Y'], 'Y', 'Back', 'Go back, and out of the rings'),
                row(['X'], 'X', 'Next of you', 'Go on to the ring of the next of you'),
            ],
            notes: [
                'The game stands still while a ring is open. The button for your own ring, the strike and the run can be changed: choose Controller Edit in the ring of screens.',
            ],
        },
        {
            id: 'how-shop',
            title: 'In a Shop',
            rows: [
                row(['dpad'], 'D-pad', 'Look', 'Left and right go through what is for sale'),
                row(['B'], 'B', 'Buy', 'Once to choose, and once more to buy'),
                row(['Y'], 'Y', 'Leave', 'Leave the shop'),
            ],
        },
        {
            id: 'how-flying',
            title: 'In the Air',
            revealWhen: overStep('step-throne'),
            rows: [
                row(
                    ['dpad'],
                    'D-pad',
                    'Turn, fly',
                    'Left and right turn, up flies on and down flies back',
                ),
                row(['A'], 'A', 'Climb', 'Climb'),
                row(
                    ['B'],
                    'B',
                    'Sink, land',
                    'Sink. Seen from straight above, press again to land, where the ground allows it',
                ),
                row(['L', 'R'], 'L or R', 'Change view', 'Look from behind or from straight above'),
                row(
                    ['start'],
                    'Start',
                    'The globe',
                    'See the whole world. The D-pad turns it, R shows it as a flat map, and B leaves',
                ),
            ],
        },
    ],
};
