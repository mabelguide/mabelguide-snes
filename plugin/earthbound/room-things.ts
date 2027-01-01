import type { RoomThing, RoomThingKind } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Floor, Gazetteer } from './gazetteer.js';
import { DOOR_WORDS } from './locks.js';
import { happened } from './marks.js';
import { CASH_MACHINES, TELEPHONES } from './looks.js';
import { fromWorld, sectorAt, toWorld } from './places.js';
import { exitPins } from './room-pins.js';
import { SECTOR_PX } from './sheet.js';

/* What he can use near where he stands, for the chat: what is in a present isn't said. A door that waits for something
 * is told with the words of its sign on the Map. */

const KINDS = {
    present: 'present',
    phone: 'telephone',
    cash: 'cash-machine',
    switch: 'switch',
} as const;

const doorKind = (words: number): string => `door-${words + 1}`;

export const ROOM_THINGS: RoomThingKind[] = [
    {
        id: KINDS.present,
        name: 'Present',
        workedBy: 'L, standing before it.',
        does: 'Gives what is in it.',
        states: { used: 'opened', unused: 'not opened' },
    },
    {
        id: KINDS.phone,
        name: 'Telephone',
        does: 'A call to your father saves the game.',
    },
    {
        id: KINDS.cash,
        name: 'Cash machine',
        workedBy: 'The ATM card.',
        does: 'Pays out from the bank and takes money in.',
    },
    {
        id: KINDS.switch,
        name: 'Switch in the floor',
        workedBy: 'Step on it.',
        does: 'Opens a way.',
    },
    ...DOOR_WORDS.map((words, i) => ({
        id: doorKind(i),
        name: 'Door',
        workedBy: words,
        states: { used: 'open', unused: 'shut' },
    })),
];

interface Standing {
    readonly id: string;
    readonly kind: string;
    readonly x: number;
    readonly y: number;
    readonly usedWhen?: RoomThing['usedWhen'];
}

function standingIn(gazetteer: Gazetteer, floor: Floor): Standing[] {
    const people = floor.people.flatMap(({ id, x, y, looks, present }): Standing[] => {
        if (present)
            return [
                { id: `${id}`, kind: KINDS.present, x, y, usedWhen: happened(present.openedMark) },
            ];
        if (TELEPHONES.includes(looks)) return [{ id: `${id}`, kind: KINDS.phone, x, y }];
        return CASH_MACHINES.includes(looks) ? [{ id: `${id}`, kind: KINDS.cash, x, y }] : [];
    });
    const switches = gazetteer.switches
        .filter(({ x, y }) => gazetteer.at(x, y) === floor)
        .map(({ x, y }, i): Standing => ({ id: `switch-${i + 1}`, kind: KINDS.switch, x, y }));
    return [...people, ...switches];
}

/** Each door that ever waits for something, told of while its sign says so. */
function doorsIn(gazetteer: Gazetteer, floor: Floor): RoomThing[] {
    return exitPins(gazetteer, floor).flatMap(pin => {
        const { id, context, contextRevealWhen: isShut, hiddenWhen: isAway, world } = pin;
        if (context === undefined) return [];
        const words = DOOR_WORDS.indexOf(context);
        const kind = doorKind(need(words < 0 ? undefined : words, `no kind for ${context}`));
        const unmet = [...(isAway ? [{ not: isAway }] : []), ...(isShut ? [isShut] : [])];
        return squaresNear(floor, fromWorld(world)).map(room => ({
            id: `${id}-${room}`,
            kind,
            room,
            world,
            ...(unmet.length > 0 ? { when: { all: unmet } } : {}),
            ...(isShut ? { usedWhen: { not: isShut } } : {}),
        }));
    });
}

/* a room of the app is a square of the sheet, and he can use what stands in the next one as well */
const BESIDE = [-1, 0, 1];

/** The squares of a floor from which he reaches what stands at a spot. */
export const squaresNear = ({ room }: Floor, { x, y }: Pick<Standing, 'x' | 'y'>): number[] =>
    BESIDE.flatMap(down =>
        BESIDE.map(across => sectorAt(x + across * SECTOR_PX.across, y + down * SECTOR_PX.down)),
    ).filter(sector => room.sectors.includes(sector));

/** Each thing once for the square it stands in, and once for each of the same floor beside it. */
export function roomThings(gazetteer: Gazetteer, floor: Floor): RoomThing[] {
    const standing = standingIn(gazetteer, floor).flatMap(({ id, kind, x, y, usedWhen }) => {
        return squaresNear(floor, { x, y }).map((room): RoomThing => ({
            id: `${id}-${room}`,
            kind,
            room,
            world: toWorld(x, y),
            ...(usedWhen ? { usedWhen } : {}),
        }));
    });
    return [...standing, ...doorsIn(gazetteer, floor)];
}
