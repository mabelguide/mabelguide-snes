import type { Catalogue, Condition, ReferenceEntry } from '@mabelguide/sdk';

/*
 * What he can do with the buttons beside the plain one each has, and how a thing he holds is worked.
 * A button is called what is printed on the console's pad.
 */

type Section = Catalogue['reference'][number];

/** How a thing is worked, as a row on its page. */
export const pressed = (buttons: string): Pick<ReferenceEntry, 'rows'> => ({
    rows: [{ label: 'Buttons', detail: buttons }],
});

interface Move {
    readonly id: string;
    readonly title: string;
    readonly text: string;
    readonly buttons: string;
    /** told of from here on; without it, from the start */
    readonly when?: Condition;
}

const anyOf = (...ids: string[]): Condition => ({ any: ids.map(has => ({ has })) });
const ARMED = anyOf('fighters_sword', 'master_sword', 'tempered_sword', 'golden_sword');
const THROWS_BEAMS = anyOf('master_sword', 'tempered_sword', 'golden_sword');

const MOVES_KNOWN: readonly Move[] = [
    {
        id: 'throw',
        title: 'Lift and throw',
        text: 'A pot or a bush in the air is a weapon: throw it at whoever is in the way. Small hearts and rupees lie under many.',
        buttons: 'A to lift, A again to throw',
    },
    {
        id: 'pull',
        title: 'Pull',
        text: 'Some levers and statues have to be pulled, not pushed. Take hold, then walk away from it.',
        buttons: 'A held, then the direction away from it',
    },
    {
        id: 'spin',
        title: 'The spin',
        text: 'Hold the sword out until it flashes and let go: a blow all round you, harder than a swing. You can walk while you hold it.',
        buttons: 'B held, then let go',
        when: ARMED,
    },
    {
        id: 'blade-out',
        title: 'Blade in front',
        text: 'With the sword held out, walk into an enemy: it is hit and pushed back, and you never swing. Tap a wall with it, too: one that sounds hollow gives way to a bomb.',
        buttons: 'B held, then walk',
        when: ARMED,
    },
    {
        id: 'beam',
        title: 'The beam',
        text: 'With every heart full, a swing throws a beam ahead of you.',
        buttons: 'B',
        when: THROWS_BEAMS,
    },
    {
        id: 'dash',
        title: 'The run',
        text: 'Your feet go before you do: hold on until you are off. Any other direction stops you, and running into something solid throws you back.',
        buttons: 'A held, facing the way you want to go',
        when: { has: 'pegasus_boots' },
    },
    {
        id: 'swim',
        title: 'Swim faster',
        text: 'Each press is a strong stroke. Keep pressing to outrun what lives in the water.',
        buttons: 'A, B or Y, again and again, with a direction',
        when: { has: 'flippers' },
    },
];

export const MOVES: Section = {
    id: 'moves',
    title: 'Moves',
    entries: MOVES_KNOWN.map(({ id, title, text, buttons, when }) => ({
        id: `move-${id}`,
        title,
        summary: text,
        ...pressed(buttons),
        ...(when ? { revealWhen: when } : {}),
    })),
};
