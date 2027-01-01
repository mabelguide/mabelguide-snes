import type { Manual } from '@mabelguide/sdk';

/* Ref's On screen page: what a fight shows, which on-screen-picture.ts draws on the player's PC. Nobody is named in the
 * words but him: the page is always shown. */

export const ON_SCREEN_ICON = 'on-screen';
/** In the game's own pixels. */
export const SCREEN = { width: 256, height: 176 } as const;
/** Where things stand in the picture, as in the game's first fights. */
export const AT = {
    face: { x: 56, y: 10 },
    hp: { x: 80, y: 16 },
    buttons: { x: 63, y: 114 },
    hero: { x: 76, y: 127 },
    foe: { x: 168, y: 72 },
} as const;

type Section = Extract<Manual['sections'][number], { kind: 'onScreen' }>;
interface Part {
    readonly label: string;
    readonly text: string;
    /** where its number goes; none when the picture doesn't show it */
    readonly px?: readonly [x: number, y: number];
}

const PARTS: readonly Part[] = [
    {
        label: 'Whose turn it is',
        px: [72, 48],
        text: 'The face of whoever you choose for.',
    },
    {
        label: 'HP',
        px: [152, 24],
        text: 'What they have left, and the most they can have.',
    },
    {
        label: 'What to do',
        px: [126, 139],
        text: 'The four buttons: A strikes, Y is for special moves, X for your bag, B to defend or run.',
    },
    {
        label: 'Whom you fight',
        px: [210, 98],
        text: 'Once you press A, a red arrow and a name say whom you mean. The D-pad chooses another.',
    },
    {
        label: 'FP',
        text: 'Over the list of special moves: what you have left and the most you can have. All of you share it.',
    },
    {
        label: 'While you walk',
        text: 'Nothing is on the screen. Press X for HP, coins and Frog Coins.',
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
