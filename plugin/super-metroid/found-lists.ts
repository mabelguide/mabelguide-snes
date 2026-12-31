import type { AssetOutput, CollectibleEntry, Condition, MapLandmark } from '@mabelguide/sdk';
import { itemTaken } from './flags.js';
import { holdsLine } from './pins.js';
import { KINDS, LISTS_ASSET, type Kind } from './kinds.js';

/*
 * The rows of the five lists, from the pins of the areas: each opens its own on the Map. An item in
 * a block that looks like the others joins once she has it (SMETROID-15), and is no number: a gap in
 * the numbers would tell of it.
 */

/** A room's pins, the cells of those nothing tells of yet, and what says she has been in it. */
export interface PinnedRoom {
    readonly pins: readonly MapLandmark[];
    readonly secrets: Readonly<Record<string, Condition>>;
    readonly seen: Condition;
}
export interface PinnedArea {
    readonly place: string;
    readonly rooms: readonly PinnedRoom[];
}

const bitOf = (pin: MapLandmark): number | undefined => {
    const [, bit] = /^item(\d+)-/.exec(pin.id) ?? [];
    return bit === undefined ? undefined : Number(bit);
};

function rowsOf({ label, icon }: Kind, areas: readonly PinnedArea[]): CollectibleEntry[] {
    const all = areas.flatMap(({ place, rooms }) =>
        rooms.flatMap(({ pins, secrets, seen }) =>
            pins.flatMap(pin => {
                const bit = bitOf(pin);
                const isOfKind = pin.label === label || pin.holds === holdsLine(label);
                if (bit === undefined || !isOfKind) return [];
                const isHidden = pin.cell !== undefined && pin.cell in secrets;
                return [{ place, pin, bit, isHidden, seen }];
            }),
        ),
    );
    let number = 0;
    return all.map(({ place, pin, bit, isHidden, seen }): CollectibleEntry => {
        const taken = itemTaken(bit);
        const row = { id: `item${bit}`, icon, locationId: place, pinId: pin.id, collectedBy: taken };
        if (isHidden)
            return { ...row, name: label, where: 'It was inside a block like any other.', when: taken };
        number += 1;
        const name = `${label} ${number}`;
        /* the orb says nothing of what is in it, so the row waits until she has it */
        return pin.holds === undefined
            ? { ...row, name, revealWhen: seen }
            : { ...row, name, where: 'It was in a Chozo orb.', revealWhen: taken };
    });
}

export const foundLists = (areas: readonly PinnedArea[]): AssetOutput => ({
    kind: 'notes',
    id: LISTS_ASSET,
    json: JSON.stringify(Object.fromEntries(KINDS.map(kind => [kind.id, rowsOf(kind, areas)]))),
});
