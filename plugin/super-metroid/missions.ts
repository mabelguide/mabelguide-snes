import type { Catalogue, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { beenIn, happened } from './flags.js';
import { BOSSES, metBoss, pageOfBoss } from './foes.js';
import { portraitId } from './picture-ids.js';
import { ESCAPING } from './story.js';

/*
 * What the game lets her leave out. Which fights those are is as the cartridge has it: with the room
 * of one of these four taken away, a way still leads to each of the four whose statues bar the way
 * down, to the statues and to the end (cartridge.test.ts). The words are ours. The game sets no
 * quests, so beside the fights there are only the two things it keeps count of itself.
 */

type Mission = Catalogue['missions'][number];

/** of a hundred, as the ending tells it */
export const ITEM_PERCENT = 'itemPercent';
const ALL_OF_THEM = 100;
const FRIENDS_AWAY = happened(0x0f);

const FIGHTS = 'Fights you can leave out';
const OWN_SAKE = 'For its own sake';

/**
 * A fight she can leave out: nothing the end asks for is behind it alone, nor does the end ask for it
 * (cartridge.test.ts holds both). Its mark on the Map, and what she would miss.
 */
const OPTIONAL: ReadonlyArray<
    readonly [boss: string, place: string, pinId: string, where: string, detail: string]
> = [
    [
        'spore-spawn',
        'brinstar',
        'boss2-r9dc7',
        'Brinstar, above the pink cave',
        'You can finish without it. Just past it lie the first Super Missiles most players find; there are more in other places.',
    ],
    [
        'crocomire',
        'norfair',
        'boss2-ra98d',
        'Norfair, at the end of the long hall',
        'You can finish without it, but no other way leads to the Grappling Beam, and without that the water before the wreck is harder to cross.',
    ],
    [
        'botwoon',
        'maridia',
        'boss2-rd95e',
        'Maridia, past the hall to race through',
        'You can finish without it: the lift in the far east of Crateria leads to the rooms past it from the other side.',
    ],
    [
        'golden-torizo',
        'norfair',
        'boss4-rb283',
        'Lower Norfair, left of the second lift',
        'You can finish without it: the way to the bottom goes round its room. The Screw Attack lies just past it, and you can finish without that too.',
    ],
];
export const OPTIONAL_BOSSES: readonly string[] = OPTIONAL.map(([boss]) => boss);

const ON_ZEBES: Condition = { any: [0, 1, 2, 3, 4, 5].map(area => ({ flag: beenIn(area) })) };
const bossOf = (id: string) => need(BOSSES.find(b => b.id === id), `no boss ${id}`);

const OPTIONAL_FIGHTS = OPTIONAL.map(([id, locationId, pinId, where, detail]): Mission => {
    const boss = bossOf(id);
    return {
        id: `fight-${id}`,
        title: boss.name,
        group: 'side',
        section: FIGHTS,
        where,
        detail,
        done: boss.beaten,
        revealWhen: metBoss(boss),
        pins: [{ pinId, locationId }],
        shows: [{ actor: pageOfBoss(boss.name) }],
    };
});

export const MISSIONS: Mission[] = [
    ...OPTIONAL_FIGHTS,
    {
        id: 'find-everything',
        title: 'Find everything',
        group: 'side',
        section: OWN_SAKE,
        detail: 'The ending tells how much of it all you found, of a hundred: this is that count, as it stands.',
        done: { counter: ITEM_PERCENT, gte: ALL_OF_THEM },
        progress: { counter: ITEM_PERCENT, target: ALL_OF_THEM },
        revealWhen: ON_ZEBES,
        shows: [{ icon: portraitId('chozo') }],
    },
    {
        id: 'friends',
        title: 'Let your friends out',
        group: 'side',
        section: OWN_SAKE,
        where: 'Crateria, in the room of the first statue that got up',
        detail: 'Shoot the wall behind them, low on the right. It costs a little of the time you have left.',
        done: FRIENDS_AWAY,
        when: ESCAPING,
        revealWhen: ESCAPING,
        pins: [{ pinId: 'boss4-r9804', locationId: 'crateria' }],
        shows: [{ icon: portraitId('climber') }, { icon: portraitId('runner') }],
    },
];

export const MISSION_SECTIONS: NonNullable<Catalogue['missionSections']> = [
    { section: FIGHTS, revealWhen: { any: OPTIONAL.map(([id]) => metBoss(bossOf(id))) } },
    { section: OWN_SAKE, revealWhen: ON_ZEBES },
];
