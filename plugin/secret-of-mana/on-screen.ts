import type { Manual } from '@mabelguide/sdk';

/* Ref's On screen page: what the game shows while one walks and fights, which on-screen-picture.ts draws on the player's PC. */

export const ON_SCREEN_ICON = 'on-screen';
/** In the game's own pixels. */
export const SCREEN = { width: 256, height: 224 } as const;
/** Where things stand in the picture, the lower row as on the game's own screen. */
export const AT = {
    hero: { x: 92, y: 100 },
    foe: { x: 168, y: 118 },
    face: { x: 48, y: 198 },
    number: { x: 61, y: 198 },
    hp: { x: 77, y: 199 },
    gauge: { x: 64, y: 206 },
} as const;
/** How far across and down each of those goes that a number points at, so that none lies over it. */
export const TAKES = {
    face: [26, 16],
    hp: [40, 7],
    gauge: [64, 10],
    foe: [24, 24],
} as const;
/** Half a number's disc on a phone, where the picture is smallest. */
export const DISC = 14;

type Section = Extract<Manual['sections'][number], { kind: 'onScreen' }>;
interface Part {
    readonly label: string;
    readonly text: string;
    /** where its number goes; none when the picture doesn't show it */
    readonly px?: readonly [x: number, y: number];
}

const PARTS: readonly Part[] = [
    {
        label: 'Who is with you',
        px: [32, 204],
        text: 'A face for each of you. The small 1 is beside the one you lead.',
    },
    { label: 'HP', px: [96, 184], text: 'What is left, and the most there can be.' },
    {
        label: 'The gauge',
        px: [144, 212],
        text: 'Empty after a blow or a run, with a number that climbs to 100%. Wait for it before you strike again. It fills once more while you charge a blow.',
    },
    {
        label: 'An enemy',
        px: [207, 126],
        text: 'The game never shows how much it has left. Mabel’s Map does.',
    },
    {
        label: 'Words at the top',
        text: 'What people say, and what you find in a chest.',
    },
    {
        label: 'The rings',
        text: 'They turn round whoever they belong to. What is in front has its name and numbers at the top.',
    },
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
