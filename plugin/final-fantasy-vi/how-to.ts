import type { ReferenceSection } from '@mabelguide/sdk';
import { FIRST_ESPERS, happened } from './flags.js';

/* How the game is played, on the console's own pad as the game sets it. */
export const HOW_TO_PLAY: ReferenceSection = {
    id: 'how-to-play',
    title: 'How to Play',
    defaultOpen: false,
    entries: [
        {
            id: 'how-buttons',
            title: 'Buttons',
            rows: [
                { label: 'D-pad', detail: 'Walk' },
                { label: 'A', detail: 'Talk, open, choose' },
                { label: 'B', detail: 'Back' },
                { label: 'X', detail: 'The menu' },
                { label: 'Y', detail: 'The next party, where you lead more than one' },
                { label: 'Start', detail: 'On the World Map: hide or show the small map' },
            ],
        },
        {
            id: 'how-battle-buttons',
            title: 'Buttons in Battle',
            rows: [
                { label: 'L and R', detail: 'Hold both to run away' },
                { label: 'X', detail: 'Let somebody else who is ready go first' },
                { label: 'Left', detail: 'In the list of commands: change to the other row' },
                { label: 'Right', detail: 'In the list of commands: defend' },
                { label: 'Start', detail: 'Pause' },
            ],
        },
        {
            id: 'how-battle',
            title: 'Battle',
            notes: [
                'Each person can act once their bar is full, and time runs on for the enemies too. In the menu, under Config, set the battle to Wait: it then stands still while you look through your magic and your things.',
                'Whoever stands in the back row takes half the harm from plain blows, and deals half with most weapons. Magic is the same from both rows.',
                'Somebody who has fallen gets nothing for the fight. Fenix Down or a Life spell brings them back.',
            ],
        },
        {
            id: 'how-gear',
            title: 'Gear and Relics',
            notes: [
                'Each person has two hands, a head, a body and two relics. In the menu, Optimum picks the strongest gear but never the relics.',
                'Relics are worth a look at each new shop: they let one run faster, strike twice, or be safe from poison.',
            ],
        },
        {
            id: 'how-saving',
            title: 'Saving and Resting',
            notes: [
                'Save anywhere on the World Map, and inside only on a shining spot. A Tent works in the same places and heals everybody.',
                'If everybody falls you go on from your last save, but keep the levels you won since.',
            ],
        },
        {
            id: 'how-espers',
            title: 'Learning magic',
            revealWhen: happened(FIRST_ESPERS),
            notes: [
                'Give each person one under Skills. The points won in a fight teach them its spells: a spell marked ×10 comes ten times as fast as one marked ×1. Once at 100% it is theirs for good, so pass the esper on.',
                'Some give a bonus too, but only if they are worn at the moment a level is gained. Change them just before.',
                'In a fight, whoever wears one can call it once.',
            ],
        },
        {
            id: 'how-airship',
            title: 'Flying',
            revealWhen: happened(0x05e),
            rows: [
                { label: 'A', detail: 'Forward' },
                { label: 'Left and Right', detail: 'Turn. With L or R as well: turn sharply' },
                { label: 'Up and Down', detail: 'Lower and higher' },
                { label: 'Y with a direction', detail: 'Slide that way without turning' },
                { label: 'B', detail: 'Land' },
                { label: 'X', detail: 'Go below, to change the party or save' },
            ],
        },
    ],
};
