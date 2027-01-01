import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { overStep } from './side-quests.js';

/* The buttons, named as the sdk's picture of the pad has them. Each of walking, the menu and a fight was pressed in the
 * emulator's core on a laptop (README.md); the cart's are the cartridge's. */

type Row = NonNullable<ReferenceEntry['rows']>[number];

/** `short` is the line on the picture. */
const row = (
    buttons: readonly string[],
    label: string,
    short: string,
    detail: string,
    more: Pick<Row, 'when'> = {},
): Row => ({ buttons: [...buttons], label, short, detail, ...more });

export const CONTROLS: ReferenceSection = {
    id: 'controls',
    title: 'Controls',
    pad: 'snes',
    defaultOpen: false,
    entries: [
        {
            id: 'how-walking',
            title: 'Walking About',
            rows: [
                row(['dpad'], 'D-pad', 'Walk', 'Walk'),
                row(['Y'], 'Y', 'Run', 'Hold it to run', { when: ['held'] }),
                row(['B'], 'B', 'Jump', 'Jump. From below, a jump opens a chest'),
                row(['A'], 'A', 'Talk', 'Talk, look, go on'),
                row(['X'], 'X', 'Menu', 'The menu, and out of it again'),
            ],
            notes: ['L, R, Select and Start pressed together start the game anew, and what isn’t saved is lost.'],
        },
        {
            id: 'how-buttons',
            title: 'In a Fight',
            rows: [
                row(['A'], 'A', 'Attack', 'Strike'),
                row(['Y'], 'Y', 'Special', 'Special moves, which use FP'),
                row(['X'], 'X', 'Item', 'Things from your bag'),
                row(['B'], 'B', 'Defend, run', 'Defend, or run'),
                row(['dpad'], 'D-pad', 'Choose whom', 'Choose whom it is for'),
            ],
            notes: ['A once more strikes, and B once more defends. Press again just as the blow lands.'],
        },
        {
            id: 'how-cart',
            title: 'In the Mine Cart',
            revealWhen: overStep('step-bombs'),
            rows: [
                row(['A', 'Y'], 'A or Y', 'Brake', 'Brake'),
                row(['B'], 'B', 'Jump', 'Jump'),
                row(['X'], 'X', 'Speed', 'Use up a mushroom for speed'),
            ],
        },
    ],
};
