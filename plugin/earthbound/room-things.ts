import type { RoomThing, RoomThingKind } from '@mabelguide/sdk';
import type { Floor, Gazetteer } from './gazetteer.js';
import { happened } from './marks.js';
import { CASH_MACHINES, TELEPHONES } from './looks.js';
import { sectorAt, toWorld } from './places.js';
import { SECTOR_PX } from './sheet.js';

/* What he can use near where he stands, for the chat: what is in a present isn't said. */

const KINDS = {
    present: 'present',
    phone: 'telephone',
    cash: 'cash-machine',
    switch: 'switch',
} as const;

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

/* a room of the app is a square of the sheet, and he can use what stands in the next one as well */
const BESIDE = [-1, 0, 1];

/** The squares of a floor from which he reaches what stands at a spot. */
export const squaresNear = ({ room }: Floor, { x, y }: Pick<Standing, 'x' | 'y'>): number[] =>
    BESIDE.flatMap(down =>
        BESIDE.map(across => sectorAt(x + across * SECTOR_PX.across, y + down * SECTOR_PX.down)),
    ).filter(sector => room.sectors.includes(sector));

/** Each thing once for the square it stands in, and once for each of the same floor beside it. */
export function roomThings(gazetteer: Gazetteer, floor: Floor): RoomThing[] {
    return standingIn(gazetteer, floor).flatMap(({ id, kind, x, y, usedWhen }) => {
        return squaresNear(floor, { x, y }).map((room): RoomThing => ({
            id: `${id}-${room}`,
            kind,
            room,
            world: toWorld(x, y),
            ...(usedWhen ? { usedWhen } : {}),
        }));
    });
}
