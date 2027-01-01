import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { everJoined } from './flags.js';
import { PEOPLE } from './names.js';

/*
 * What each of them can do that nobody else can, and how: the presses, the levels and the places,
 * in our own words. A line is there once whoever it is about has joined.
 */

type Row = NonNullable<ReferenceEntry['rows']>[number];
const rows = (list: ReadonlyArray<readonly [label: string, detail: string]>): Row[] =>
    list.map(([label, detail]) => ({ label, detail }));

const skill = (
    person: number,
    title: string,
    summary: string,
    more: Pick<ReferenceEntry, 'rows' | 'notes'> = {},
): ReferenceEntry => ({
    id: `skill-${title.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`,
    /* with whose it is: a plain word like Tools is the name of other things too */
    title: `${PEOPLE[person] ?? 'Anybody'}: ${title}`,
    summary,
    revealWhen: everJoined(person),
    ...more,
});

export const SABIN = 5;
const [TERRA, LOCKE, CYAN, SHADOW, EDGAR, CELES] = [0, 1, 2, 3, 4, 6];
const [STRAGO, RELM, SETZER, MOG, GAU, GOGO, UMARO] = [7, 8, 9, 10, 11, 12, 13];

export const SKILLS: readonly ReferenceSection[] = [
    {
        id: 'skills',
        title: 'What Each Can Do',
        intro: 'How the commands work that only one person has.',
        defaultOpen: false,
        entries: [
            skill(
                TERRA,
                'Morph',
                'For some turns she hits harder and takes less harm from magic. How long depends on the magic points won in fights since the last time.',
            ),
            skill(
                LOCKE,
                'Steal',
                'Takes something from an enemy; most have a common thing and a rare one. A Thief Glove makes it a blow as well, and a Sneak Ring makes it work more often.',
            ),
            skill(EDGAR, 'Tools', 'Tools are never used up, and need no MP.', {
                rows: rows([
                    ['AutoCrossbow', 'Hits every enemy'],
                    ['NoiseBlaster', 'Confuses all of them'],
                    ['Bio Blaster', 'Poison on all of them'],
                    ['Flash', 'Light on all of them, and blinds'],
                    ['Drill', 'One enemy, whatever its armour'],
                    ['Debilitator', 'Gives an enemy a new weak spot'],
                    ['Chain Saw', 'One enemy; now and then it ends it at once'],
                    ['Air Anchor', 'The enemy falls as soon as it acts'],
                ]),
            }),
            skill(
                SABIN,
                'Blitz',
                'Choose Blitz, let go, press the buttons one after the other, then A. Take your time: it waits. A slanted direction can be pressed as two at once. He learns one at each level given on the page Blitz.',
            ),
            skill(
                CYAN,
                'SwdTech',
                'A number counts up while everybody else goes on: press A at the one you want. The higher, the longer it takes.',
                {
                    rows: rows([
                        ['1 Dispatch (level 1)', 'One strong blow'],
                        ['2 Retort (6)', 'Waits, and strikes back when he is hit'],
                        ['3 Slash (12)', 'Takes half of an enemy’s HP'],
                        ['4 Quadra Slam (15)', 'Four blows, wherever they fall'],
                        ['5 Empowerer (24)', 'Takes HP and MP for himself'],
                        ['6 Stunner (34)', 'Hits all, and may stop them'],
                        ['7 Quadra Slice (44)', 'Four stronger blows'],
                        ['8 Cleave (70)', 'Ends all of them at once, but for the strongest'],
                    ]),
                },
            ),
            skill(
                SHADOW,
                'Throw',
                'Throws a weapon, a Shuriken or a Skean, and it is gone. Old swords do well. His dog steps in the way of some blows.',
            ),
            skill(
                GAU,
                'Rage',
                'He fights as an enemy does, by himself until the end of the fight. To learn more, Leap on the Veldt: he comes back after a later fight there and knows those you met.',
                {
                    notes: [
                        'Only enemies you have fought somewhere before turn up on the Veldt.',
                        'Stray Cat is a strong one to look for early.',
                    ],
                },
            ),
            skill(
                CELES,
                'Runic',
                'She holds up her sword until her next turn, and the next spell goes into it and gives her MP, whoever casts it. So let your own people cast nothing meanwhile.',
            ),
            skill(SETZER, 'Slot', 'Stop each wheel with A. Three alike:', {
                rows: rows([
                    ['7 7 7', 'Every enemy falls'],
                    ['7 7 BAR', 'Your own party falls. Beware'],
                    ['Three dragons', 'Sun Flare on all'],
                    ['Three BARs', 'An esper comes'],
                    ['Three airships', 'H-Bomb on all'],
                    ['Three chocobos', 'Chocobop on all'],
                    ['Three diamonds', '7-Flush on all'],
                    ['Anything else', 'Heals a little'],
                ]),
            }),
            skill(
                STRAGO,
                'Lore',
                'He learns some of what enemies cast, by seeing it done: he has to be in the party and able to see.',
            ),
            skill(
                RELM,
                'Sketch',
                'Draws an enemy, and the drawing makes one of its attacks. With a FakeMustache she takes hold of the enemy instead, and you choose what it does.',
            ),
            skill(
                MOG,
                'Dance',
                'He dances until the fight ends, and what happens belongs to the ground. He learns each by winning a fight on that ground. On other ground he may stumble.',
                {
                    rows: rows([
                        ['Wind Song', 'Grass'],
                        ['Forest Suite', 'Forest'],
                        ['Desert Aria', 'Desert'],
                        ['Love Sonata', 'Towns and houses'],
                        ['Earth Blues', 'Mountains'],
                        ['Water Rondo', 'On or under water, on the river or in the current'],
                        ['Dusk Requium', 'Caves'],
                        ['Snowman Jazz', 'Snow'],
                    ]),
                },
            ),
            skill(
                GOGO,
                'Mimic',
                'Does once more what was just done, at no cost. In the menu you can give three commands of the others besides.',
            ),
            skill(
                UMARO,
                'On His Own',
                'He takes no orders and changes no gear, but for two relics made for him.',
            ),
        ],
    },
];

type Press = 'up' | 'down' | 'left' | 'right' | '↖' | '↗' | '↙' | '↘' | 'L' | 'R' | 'X' | 'Y';
const PRESSED: ReadonlyArray<
    readonly [name: string, level: number, does: string, presses: readonly Press[]]
> = [
    ['Pummel', 1, 'Blows on one enemy.', ['left', 'right', 'left']],
    ['AuraBolt', 6, 'Pearl on one enemy.', ['down', '↙', 'left']],
    ['Suplex', 10, 'Throws one enemy. The biggest can’t be thrown.', ['X', 'Y', 'down', 'up']],
    ['Fire Dance', 15, 'Fire on every enemy.', ['left', '↙', 'down', '↘', 'right']],
    ['Mantra', 23, 'Heals the others.', ['R', 'L', 'R', 'L', 'X', 'Y']],
    ['Air Blade', 30, 'Wind on every enemy.', ['up', '↗', 'right', '↘', 'down', '↙', 'left']],
    [
        'Spiraler',
        42,
        'Heals the others fully, but he leaves the fight.',
        ['R', 'L', 'X', 'Y', 'right', 'left'],
    ],
    [
        'Bum Rush',
        70,
        'The strongest of them, on one enemy.',
        ['left', '↖', 'up', '↗', 'right', '↘', 'down', '↙', 'left'],
    ],
];

/** What he presses, a move to an entry, and A to end it. */
export const BLITZ: ReferenceSection = {
    id: 'blitz-moves',
    title: 'Blitz',
    pad: 'snes',
    intro: 'Choose Blitz, let go, press these one after the other, then A.',
    defaultOpen: false,
    entries: PRESSED.map(([name, level, does, presses]) => ({
        id: `blitz-${name.toLowerCase().replaceAll(' ', '-')}`,
        title: name,
        summary: `From level ${level}. ${does}`,
        sequence: [...presses, 'A'],
        revealWhen: everJoined(SABIN),
    })),
};
