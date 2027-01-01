import type { Manual } from '@mabelguide/sdk';

/* Ref's On screen page: what each part of a fight says, which on-screen-picture.ts draws on the player's PC. */

export const ON_SCREEN_ICON = 'on-screen';
export const SCREEN = { width: 256, height: 224 } as const;

type Section = Extract<Manual['sections'][number], { kind: 'onScreen' }>;
interface Part {
    readonly label: string;
    readonly text: string;
    /** where its number goes, in the game's pixels; none when the picture doesn't show it */
    readonly px?: readonly [x: number, y: number];
}

const PARTS: readonly Part[] = [
    {
        label: 'What to do',
        px: [196, 28],
        text: 'Bash hits with what you hold. Goods is your bag. Auto Fight chooses for you until you press B. Defend halves what hits you.',
    },
    { label: 'The enemy', px: [172, 100], text: 'With more than one, you point at whom you mean. The back row stands higher up.' },
    {
        label: 'Whose turn it is',
        px: [84, 156],
        text: 'The box that stands up is whoever you are choosing for. All of you choose first, and the quick act first.',
    },
    {
        label: 'HP',
        px: [176, 177],
        text: 'It rolls down after a blow, and only what it shows has been lost. Heal or win before it stops.',
    },
    { label: 'PP', px: [176, 205], text: 'What PSI costs. It rolls too.' },
    {
        label: 'The colour before it',
        text: 'As a fight begins the screen swirls. Green: you have the first turn to yourselves. Red: they have. Grey: nobody has.',
    },
    {
        label: 'While you walk',
        text: 'Nothing is on the screen. Press B for your money and everybody’s HP and PP.',
    },
    { label: 'What isn’t there', text: 'How much an enemy has left. Mabel’s Map says that.' },
];

export const ON_SCREEN: Section = {
    id: 'on-screen',
    title: 'On screen',
    kind: 'onScreen',
    picture: ON_SCREEN_ICON,
    callouts: PARTS.map(({ label, text, px }) => ({
        label,
        text,
        ...(px ? { at: [px[0] / SCREEN.width, px[1] / SCREEN.height] } : {}),
    })),
};
