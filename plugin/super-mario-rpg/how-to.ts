import type { ReferenceSection } from '@mabelguide/sdk';

/* How the game is played, on the console's own pad. */
export const HOW_TO_PLAY: ReferenceSection = {
    id: 'how-to-play',
    title: 'How to Play',
    defaultOpen: false,
    entries: [
        {
            id: 'how-buttons',
            title: 'Buttons in a Fight',
            rows: [
                { label: 'A', detail: 'Strike' },
                { label: 'Y', detail: 'Special moves, which use FP' },
                { label: 'X', detail: 'Things from your bag' },
                { label: 'B', detail: 'Defend, or run' },
            ],
            notes: ['Outside a fight X opens the menu.'],
        },
        {
            id: 'how-presses',
            title: 'Timed Presses',
            notes: [
                'When you strike, press once more as the weapon lands. Close is worth half as much again, and just right doubles the blow. Each weapon has its own moment.',
                'When an enemy strikes, press just before it lands. Close takes away half of the harm, and just right all of it. Some attacks can’t be held off like that.',
                'Any of A, B, X and Y will do. Press once only: two presses spoil it.',
            ],
        },
        {
            id: 'how-fp',
            title: 'FP and Flowers',
            notes: [
                'All of you use up the same FP. A Flower Tab, Flower Jar or Flower Box raises the most you can have for good, so look for them.',
            ],
        },
        {
            id: 'how-levels',
            title: 'New Levels',
            notes: [
                'Everybody who walks with you learns from each fight, those who sat it out too. The highest level is 30.',
                'At each new level you choose one bonus: blows, HP or magic. The one that jumps up and down is worth more this time.',
            ],
        },
        {
            id: 'how-hidden',
            title: 'Hidden Chests',
            notes: [
                'There are 39 in the thin air. Jump in odd corners. The Map can show them: switch on Hidden chests.',
                'Signal Ring makes a sound in a room that still has one.',
            ],
        },
        {
            id: 'how-bag',
            title: 'The Bag',
            notes: [
                'Weapons and the like have 30 places, and so have things you use up. What you win with a full bag is lost, so sell or use something now and then.',
            ],
        },
    ],
};
