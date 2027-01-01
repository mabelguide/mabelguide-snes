import type { ReferenceSection } from '@mabelguide/sdk';

/* How the game is played, on the console's own pad. */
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
                { label: 'A', detail: 'The menu, and choose' },
                { label: 'B', detail: 'Back. While you walk: money and HP' },
                { label: 'X', detail: 'The town’s map, once you have one' },
                { label: 'L', detail: 'Talk to somebody or look at something, with no menu' },
                { label: 'R', detail: 'The bell, on the bicycle' },
            ],
        },
        {
            id: 'how-meter',
            title: 'HP that rolls',
            notes: [
                'A blow doesn’t take your HP at once: the numbers roll down to it. Win the fight or heal before they get there, and you keep what is left.',
                'So when somebody takes a blow that would fell them, heal them at once and don’t read slowly.',
            ],
        },
        {
            id: 'how-fights',
            title: 'Fights',
            notes: [
                'Enemies walk about where you see them. Touch one from behind and you go first; let one touch your back and it does. The swirl says which: green for you, red for them.',
                'Once you are far stronger than an enemy, the fight is won as you touch it.',
                'Auto Fight does the choosing for you, and will use up PP to heal.',
            ],
        },
        {
            id: 'how-saving',
            title: 'Saving and Money',
            notes: [
                'Call your father from any telephone: he saves the game. He also puts your winnings in the bank.',
                'Take money out at a cash machine. If you fall you lose half of what you carry, and nothing from the bank.',
            ],
        },
        {
            id: 'how-things',
            title: 'Things',
            notes: [
                'Each of you carries 14 things, and what you wear counts too. Call your sister to have things stored or brought.',
                'A new weapon does nothing until you choose Equip for it.',
            ],
        },
        {
            id: 'how-ills',
            title: 'What a Night’s Sleep Doesn’t Cure',
            notes: [
                'Somebody who has fallen, turned to diamond or can’t move needs the healer in a hospital, or the right thing or PSI.',
                'If one of you is homesick, call your mother.',
            ],
        },
    ],
};
