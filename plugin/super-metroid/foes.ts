import type { Condition, ReferenceEntry } from '@mabelguide/sdk';
import { beenIn, roomSeen } from './flags.js';
import {
    BOTWOON,
    CROCOMIRE,
    DRAYGON,
    ESCAPING,
    FIRST_STATUE,
    GOLD_STATUE,
    KRAID,
    PHANTOON,
    RIDLEY,
    SPORE_SPAWN,
} from './story.js';

/*
 * Who she fights and how each is beaten. What hurts whom, and how much, is as the cartridge's own
 * tables have it (2026-12-30); the words are ours. A boss is told of once she has stood in its room.
 */

interface Boss {
    readonly id: string;
    readonly name: string;
    readonly how: string;
    readonly beaten: Condition;
    readonly room: { readonly id: number; readonly area: number };
    /** a square of the area's map that no other room shares */
    readonly at: readonly [column: number, row: number];
}

const BOSSES: readonly Boss[] = [
    {
        id: 'bomb-torizo',
        name: 'Bomb Torizo',
        how: 'Eight missiles or a few charged shots. Shoot the orbs it throws: they drop missiles and energy. Roll under it when it corners you.',
        beaten: FIRST_STATUE,
        room: { id: 0x9804, area: 0 },
        at: [25, 6],
    },
    {
        id: 'spore-spawn',
        name: 'Spore Spawn',
        how: 'Only its core can be hurt, and only while it is open: ten missiles, or charged shots. Between times lie low as a ball. Shoot the spores for refills.',
        beaten: SPORE_SPAWN,
        room: { id: 0x9dc7, area: 1 },
        at: [22, 1],
    },
    {
        id: 'kraid',
        name: 'Kraid',
        how: 'Hit the eye and the mouth opens; shoot into the mouth. Ten missiles do it, or four super missiles. Once it stands up, fight from the high ledges.',
        beaten: KRAID,
        room: { id: 0xa59f, area: 1 },
        at: [55, 18],
    },
    {
        id: 'crocomire',
        name: 'Crocomire',
        how: 'It can’t be shot to death. Each hit in the open mouth pushes it back, a super missile further. Push it off the far edge. Don’t use power bombs: they make it charge.',
        beaten: CROCOMIRE,
        room: { id: 0xa98d, area: 2 },
        at: [15, 10],
    },
    {
        id: 'phantoon',
        name: 'Phantoon',
        how: 'It can be hurt only while its eye is open: 25 missiles, or charged shots. A super missile that doesn’t finish it makes it rage. Shoot the flames for refills.',
        beaten: PHANTOON,
        room: { id: 0xcd13, area: 3 },
        at: [19, 19],
    },
    {
        id: 'botwoon',
        name: 'Botwoon',
        how: 'Only the head can be hurt: ten super missiles, or 30 missiles. Watch the hole at the top left: it starts from there. Move away when it stops to spit.',
        beaten: BOTWOON,
        room: { id: 0xd95e, area: 4 },
        at: [24, 8],
    },
    {
        id: 'draygon',
        name: 'Draygon',
        how: 'Only the belly can be hurt: 20 super missiles, or 60 missiles. Lie still as a ball while it dives. Break a turret first, and when it grabs you, fire your grapple into the sparks: it hurts you both, and Draygon far more.',
        beaten: DRAYGON,
        room: { id: 0xda60, area: 4 },
        at: [39, 9],
    },
    {
        id: 'golden-torizo',
        name: 'Golden Torizo',
        how: 'It dodges missiles and catches a super missile. While it holds one it can’t catch another, so fire two. Charged shots work.',
        beaten: GOLD_STATUE,
        room: { id: 0xb283, area: 2 },
        at: [18, 15],
    },
    {
        id: 'ridley',
        name: 'Ridley',
        how: 'Super missiles hurt most: 30 of them. Charged shots, missiles and power bombs work too. The tail can’t be hurt and hits hard, so keep moving.',
        beaten: RIDLEY,
        room: { id: 0xb32e, area: 2 },
        at: [23, 16],
    },
    {
        id: 'mother-brain',
        name: 'Mother Brain',
        how: 'In the glass, only missiles and super missiles do anything. Once it stands up, aim for the head; charged shots work then too. Crouch under the high rings and jump the low ones.',
        beaten: ESCAPING,
        room: { id: 0xdd58, area: 5 },
        at: [14, 18],
    },
];

/** Who gets away here, and is fought again far below. */
const ON_THE_STATION = {
    room: 0xe0b5,
    how: 'Nobody wins here. Shoot, stay out of the way of the tail, and hold out until it flies off.',
};
/** How the boss of a room is beaten. */
export const howToBeat = (room: number): string | undefined =>
    room === ON_THE_STATION.room ? ON_THE_STATION.how : BOSSES.find(b => b.room.id === room)?.how;

export const BOSS_ENTRIES: ReferenceEntry[] = BOSSES.map(
    ({ id, name, how, beaten, room, at: [column, row] }) => ({
        id: `boss-${id}`,
        title: name,
        summary: how,
        revealWhen: { any: [beaten, roomSeen(room, [{ column, row }])] },
    }),
);

const [CRATERIA, BRINSTAR, NORFAIR, WRECKED_SHIP, MARIDIA, TOURIAN] = [0, 1, 2, 3, 4, 5] as const;
const FOES: ReadonlyArray<
    readonly [id: string, name: string, areas: readonly [number, ...number[]], how: string]
> = [
    [
        'skree',
        'Skree',
        [CRATERIA, BRINSTAR, NORFAIR],
        'Hangs from the ceiling and drops when you walk under. One shot, aimed up before you get there.',
    ],
    [
        'geemer',
        'Geemer',
        [CRATERIA, BRINSTAR, NORFAIR],
        'Crawls along floors and walls. Any shot; a bomb hurts it twice as much.',
    ],
    [
        'ripper',
        'Ripper',
        [CRATERIA, BRINSTAR, MARIDIA, NORFAIR],
        'Flies to and fro and ignores your beam. Frozen, most are a step to stand on; a super missile kills it.',
    ],
    [
        'pirates',
        'Space Pirates',
        [CRATERIA, BRINSTAR, NORFAIR, MARIDIA, TOURIAN],
        'Missiles hurt most of them twice as much. The gold ones deep in Norfair can be hurt only as they leap at you.',
    ],
    [
        'kihunter',
        'Kihunter',
        [CRATERIA, BRINSTAR, WRECKED_SHIP, NORFAIR],
        'A flying pirate. Missiles hurt it far more than your beam does. Without its wings it hops, and spits acid.',
    ],
    [
        'sidehopper',
        'Sidehopper',
        [BRINSTAR, NORFAIR, TOURIAN],
        'Jumps on you. Stay under it, crouch, and shoot up as it lands. The big ones take missiles, the biggest only super missiles.',
    ],
    ['cacatac', 'Cacatac', [BRINSTAR, NORFAIR, MARIDIA], 'Throws needles all round it. Any shot, from a distance.'],
    [
        'firefly',
        'Fireflea',
        [BRINSTAR, NORFAIR],
        'It lights the room. Leave it be: each one you shoot makes the room darker.',
    ],
    [
        'multiviola',
        'Multiviola',
        [NORFAIR],
        'A ball of fire that bounces off the walls. Any shot; a freezing one hurts it twice as much.',
    ],
    [
        'robot',
        'Work Robot',
        [WRECKED_SHIP],
        'Nothing destroys it. It walks once the power is back: stand on it, or step round it.',
    ],
    [
        'mochtroid',
        'Mochtroid',
        [MARIDIA],
        'The pirates’ first try at making their own hatchlings. It takes hold of you too, but any shot hurts it.',
    ],
    ['evir', 'Evir', [MARIDIA], 'Shoots thorns from its tail. Any shot; a freezing one stops it.'],
    [
        'metroid',
        'Metroid',
        [TOURIAN],
        'Freeze it, then one super missile or five missiles. If it has hold of you, roll up and lay bombs until it lets go.',
    ],
    ['rinka', 'Rinka', [TOURIAN], 'A ring of fire that flies at you. Any shot breaks it, and another comes.'],
];

export const FOE_ENTRIES: ReferenceEntry[] = FOES.map(([id, title, areas, summary]) => ({
    id: `foe-${id}`,
    title,
    summary,
    revealWhen: { any: areas.map(area => ({ flag: beenIn(area) })) },
}));
