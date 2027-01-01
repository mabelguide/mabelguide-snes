import type { ReferenceSection } from '@mabelguide/sdk';
import { happened } from './marks.js';

/*
 * What each button does, as the game's own code asks for it: cartridge.test.ts holds the rows to what it tests while he walks,
 * in the menus and on the bicycle. Nothing asks for Y.
 */
export const CONTROLS: ReferenceSection = {
    id: 'controls',
    title: 'Controls',
    pad: 'snes',
    entries: [
        {
            id: 'controls-walking',
            title: 'While you walk',
            rows: [
                { label: 'Walk', detail: 'D-pad. Eight ways', buttons: ['dpad'] },
                { label: 'Talk or look, in one press', detail: 'L. Opens a present, too', buttons: ['L'] },
                { label: 'The menu, and your money', detail: 'A', buttons: ['A'] },
                { label: 'HP and money at a glance', detail: 'B or Select', buttons: ['B', 'select'] },
                { label: 'The town’s map', detail: 'X, once you have one', buttons: ['X'] },
            ],
        },
        {
            id: 'controls-bicycle',
            title: 'On the bicycle',
            revealWhen: happened(81),
            rows: [
                { label: 'Ring the bell', detail: 'R', buttons: ['R'] },
                { label: 'Get off', detail: 'A or L', buttons: ['A', 'L'] },
            ],
        },
        {
            id: 'controls-menus',
            title: 'In menus, talks and fights',
            rows: [
                { label: 'Move the arrow', detail: 'D-pad', buttons: ['dpad'] },
                { label: 'Choose, and read on', detail: 'A or L. One thumb can play all of it', buttons: ['A', 'L'] },
                { label: 'Back', detail: 'B or Select', buttons: ['B', 'select'] },
                { label: 'Done, as you type a name', detail: 'Start', buttons: ['start'] },
            ],
        },
    ],
};
