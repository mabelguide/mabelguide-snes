import { actorLabelToSlug, type Condition } from '@mabelguide/sdk';
import { roomSeen } from './flags.js';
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
 * The bosses, and how each is beaten. What hurts whom, and how much, is as the cartridge's own
 * tables have it (2026-12-30); the words are ours. A boss is told of once she has stood in its room.
 * What is said of each is in the list of enemies (enemy-notes.ts), which its card on the Map shows too.
 */

export interface Boss {
    readonly id: string;
    readonly name: string;
    readonly how: string;
    readonly beaten: Condition;
    readonly room: { readonly id: number; readonly area: number };
    /** a square of the area's map that no other room shares */
    readonly at: readonly [column: number, row: number];
}

export const BOSSES: readonly Boss[] = [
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
        how: 'Once it stays to fight: super missiles hurt most, 30 of them. Charged shots, missiles and power bombs work too. The tail can’t be hurt and hits hard, so keep moving.',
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
/** What the mark of a boss's room says beside its card, which says how each is beaten. */
export const saidInRoom = (room: number): string | undefined =>
    room === ON_THE_STATION.room ? ON_THE_STATION.how : undefined;

/**
 * The page of a boss in the enemies' file. The app finds a mark's page by the boss's name, made
 * into a key this way, so no other key would be found.
 */
export const pageOfBoss = (name: string): string => actorLabelToSlug(name);

/** She has stood in its room, or beaten it: from here on it is named. */
export const metBoss = ({ beaten, room, at: [column, row] }: Boss): Condition => ({
    any: [beaten, roomSeen(room, [{ column, row }])],
});
