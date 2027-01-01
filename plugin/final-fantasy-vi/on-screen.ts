import type { Manual } from '@mabelguide/sdk';

/* What the game draws in a fight, for the page that explains it. The picture is put together from the
 * player's cartridge (on-screen-picture.ts). Nobody is named in the words: the page is always shown. */

export const ON_SCREEN_ICON = 'on-screen';
/** The two windows at the foot of a fight, in the game's pixels. */
export const SCREEN = { width: 256, height: 64 } as const;

type Section = Extract<Manual['sections'][number], { kind: 'onScreen' }>;
interface Part {
    readonly label: string;
    readonly text: string;
    /** where its number goes; none when the picture doesn't show it */
    readonly px?: readonly [x: number, y: number];
}

const PARTS: readonly Part[] = [
    {
        label: 'Who you fight',
        px: [62, 15],
        text: 'The enemies still standing. Three of one kind are there once.',
    },
    {
        label: 'Your party',
        px: [175, 15],
        text: 'Up to four. Whoever’s name is yellow is the one you choose for now.',
    },
    {
        label: 'HP',
        px: [198, 57],
        text: 'What each has left. At nothing they fall, and if all of you fall, the fight is lost.',
    },
    {
        label: 'The bar',
        px: [232, 57],
        text: 'It fills as time goes by, faster for whoever is quick. Full, it turns gold, and they can act.',
    },
    {
        label: 'Numbers over somebody',
        text: 'White is HP lost, green is HP won back. “Miss” means the blow did nothing.',
    },
    {
        label: 'The small map',
        text: 'Out in the world, at the lower right. The dot is you. Start puts it away and brings it back.',
    },
    {
        label: 'What isn’t there',
        text: 'How much an enemy has left. The game never says.',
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
