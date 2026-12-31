import type { Condition, ReferenceEntry } from '@mabelguide/sdk';
import { beenIn, bossBeaten, roomSeen } from './flags.js';
import { portraitId, type Portrait } from './picture-ids.js';
import { ESCAPING, THE_FOUR } from './story.js';

/*
 * Who is who, each told of once the game has shown them. The words are ours; the facts are from
 * three sources that agree, and where the animals stand is the cartridge's own.
 */

interface Seen {
    readonly room: { readonly id: number; readonly area: number };
    /** squares of the area's map where they are in sight, that no other room shares */
    readonly at: ReadonlyArray<readonly [column: number, row: number]>;
}

const seenAt = ({ room, at }: Seen): Condition =>
    roomSeen(
        room,
        at.map(([column, row]) => ({ column, row })),
    );

/** Where she first meets those who have a place of their own. */
export const MET = {
    scientists: { room: { id: 0xe021, area: 6 }, at: [[16, 16], [17, 16]] },
    leader: { room: { id: 0xe0b5, area: 6 }, at: [[20, 16]] },
    statues: { room: { id: 0xa66a, area: 0 }, at: [[17, 8], [17, 9]] },
    climbers: { room: { id: 0x9ad9, area: 1 }, at: [[11, 11]] },
    runner: { room: { id: 0x9cb3, area: 1 }, at: [[10, 12]] },
    brain: { room: { id: 0xdd58, area: 5 }, at: [[14, 18]] },
} as const satisfies Record<string, Seen>;

/* the station's own fight is over: the game marks no map in that room, so this holds on the way back */
const HE_FLEW_OFF = bossBeaten(6, 1);
const ON_ZEBES: Condition = { any: [0, 1, 2, 3, 4, 5].map(area => ({ flag: beenIn(area) })) };

const PEOPLE: ReadonlyArray<
    readonly [id: string, title: string, summary: string, revealWhen?: Condition]
> = [
    [
        'samus',
        'Samus Aran',
        'You. She hunts for pay, and nobody is better at it. The suit was made for her by the Chozo, who took her in as a child.',
    ],
    [
        'hatchling',
        'The hatchling',
        'The last of the Metroids you were sent to end. You were the first thing it saw, so it takes you for its mother.',
    ],
    [
        'chozo',
        'The Chozo',
        'They looked like birds, and Zebes was one of their homes. They are gone; their statues still sit there, some with a gift in their hands.',
    ],
    [
        'scientists',
        'The scientists',
        'They had the hatchling to study, and learnt that its power could do people good. None of them was alive when you came back.',
        { any: [seenAt(MET.scientists), seenAt(MET.leader), ON_ZEBES] },
    ],
    [
        'pirates',
        'Whoever holds Zebes',
        'Pirates, who raid ships and colonies. Zebes is their base. You wrecked it once; they have built it again, further down.',
        ON_ZEBES,
    ],
    [
        'leader',
        'Whoever took it',
        'He has wings and a long tail, and leads the pirates. You have fought before.',
        { any: [seenAt(MET.leader), HE_FLEW_OFF, ON_ZEBES] },
    ],
    [
        'climbers',
        'Three small green ones',
        'Friends. They hop up a shaft from wall to wall, and you can do as they do.',
        { any: [seenAt(MET.climbers), ESCAPING] },
    ],
    [
        'runner',
        'The bird that runs',
        'A friend too. It runs until it glows, then flies up like a rocket.',
        { any: [seenAt(MET.runner), ESCAPING] },
    ],
    [
        'guards',
        'The four on the statue',
        'Each holds a part of Zebes for the pirates. The way down stays shut while one of them lives; a dead one’s figure turns grey.',
        { any: [seenAt(MET.statues), ...THE_FOUR] },
    ],
    [
        'brain',
        'The mind in the glass',
        'The Chozo made it to help them look after Zebes, and it went over to the pirates. You destroyed it the last time you were here.',
        { any: [seenAt(MET.brain), ESCAPING] },
    ],
    [
        'saved',
        'They need a way out too',
        'The three green ones and the bird are in the room of the first statue that got up, not far off your way. Shoot the wall behind them, low on the right, and they get away.',
        ESCAPING,
    ],
];

/** Who can be drawn: the rest are nobody the cartridge has a picture of, or she herself. */
const PICTURED: Readonly<Record<string, Portrait>> = {
    hatchling: 'hatchling',
    chozo: 'chozo',
    pirates: 'pirate',
    leader: 'leader',
    climbers: 'climber',
    runner: 'runner',
    brain: 'brain',
    saved: 'climber',
};

export const PEOPLE_ENTRIES: ReferenceEntry[] = PEOPLE.map(([id, title, summary, revealWhen]) => ({
    id: `who-${id}`,
    title,
    summary,
    ...(PICTURED[id] ? { icon: portraitId(PICTURED[id]) } : {}),
    ...(revealWhen ? { revealWhen } : {}),
}));
