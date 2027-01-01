import type { Manual } from '@mabelguide/sdk';

/* Ref's On screen page: what each part of the picture says, which on-screen-picture.ts draws on the player's PC. */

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
    { label: 'Magic', px: [22, 68], text: 'The green bar. The lamp drinks from it, and more things you find.' },
    { label: 'What Y does', px: [48, 58], text: 'The thing you picked in the menu. Empty until you hold one.' },
    { label: 'Rupees', px: [76, 50], text: 'What you have to spend.' },
    { label: 'Bombs', px: [104, 50], text: 'How many you carry. Pick them in the menu to lay one with Y.' },
    { label: 'Arrows', px: [131, 50], text: 'How many you carry. Without a bow they wait.' },
    { label: 'Small keys', px: [158, 50], text: 'Only in a dungeon: how many you have left there.' },
    { label: 'Life', px: [188, 50], text: 'Your hearts. An empty one is a heart lost; a half one is half gone. Low on them, it beeps.' },
    { label: 'The floor', text: 'In a dungeon its number shows at the right, under your hearts, for a moment as you change floors.' },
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
