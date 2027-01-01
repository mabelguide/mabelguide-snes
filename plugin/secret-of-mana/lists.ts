import type { CatalogueCounter, CollectibleSet, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { hasBeen } from './been.js';
import { partOf, placeName } from './gazetteer.js';
import { SEALS } from './guide.js';
import { atLeast, within, type Stretch } from './marks.js';
import { sealed, type Step } from './steps.js';

/* The two lists a number in Items opens: the Mana Seeds at rest, and the chests with a mark of their own. */

export const SEED_COUNTER = 'seedsAtRest';
export const CHEST_COUNTER = 'chestsOpened';

interface Chest {
    readonly map: number;
    readonly event: number;
    /** the mark it has in the save, and the values at which it has been opened */
    readonly opened: Stretch;
    /** the story has led them to it once this step is over */
    readonly since: Step['id'];
}
const chest = (
    map: number,
    event: number,
    mark: number,
    since: Chest['since'],
    [least, most]: readonly [number, number] = [1, 15],
): Chest => ({ map, event, since, opened: { mark, least, most } });

/** `cartridge.test.ts` holds each to the cartridge, and that there is no other. */
export const CHESTS: readonly Chest[] = [
    chest(258, 1664, 0xd0, 'step-home'),
    ...[0, 1, 2, 3].map(i => chest(268, 1667 + i, 0xd3 + i, 'step-ruins')),
    chest(289, 1671, 0xd7, 'step-ruins'),
    /* these two stand only once the lady of the castle is beaten */
    chest(306, 1672, 0xd8, 'step-witch', [2, 15]),
    chest(306, 1673, 0xd9, 'step-witch', [2, 15]),
    chest(328, 1674, 0xda, 'step-fire'),
    chest(345, 1675, 0xdb, 'step-fire'),
    /* shut from 2 on, opened or not: nothing tells then, so it leaves the list */
    chest(378, 1677, 0xdd, 'step-invited', [1, 1]),
    chest(368, 1678, 0xde, 'step-dark'),
];

const isIn = ({ mark, least, most }: Stretch, markOf: (mark: number) => number): boolean =>
    markOf(mark) >= least && markOf(mark) <= most;
const countOf = (stretches: readonly Stretch[], markOf: (mark: number) => number): number =>
    stretches.filter(stretch => isIn(stretch, markOf)).length;
export const seedsAtRest = (markOf: (mark: number) => number): number =>
    countOf(
        SEALS.map(({ mark }) => sealed(mark)),
        markOf,
    );
export const chestsOpened = (markOf: (mark: number) => number): number =>
    countOf(
        CHESTS.map(({ opened }) => opened),
        markOf,
    );

const ALL_VALUES = 15;
/* "Treasury (2)", for the second of a room */
function nameIn({ map }: Chest, at: number): string {
    const room = need(partOf(map), `map ${map} is in no place`).name;
    if (CHESTS.filter(c => c.map === map).length === 1) return room;
    return `${room} (${CHESTS.slice(0, at + 1).filter(c => c.map === map).length})`;
}
const NEAR_FIRST_SEED: Condition = atLeast(0x11, 8);

export const LISTS: readonly CollectibleSet[] = [
    {
        id: 'mana-seeds',
        title: 'Mana Seeds',
        noun: 'Mana Seed',
        counter: SEED_COUNTER,
        revealWhen: NEAR_FIRST_SEED,
        entries: SEALS.map(({ title, mark, place, pin, near }, i) => ({
            id: `seed-at-rest-${i + 1}`,
            name: title,
            locationId: place,
            locationName: placeName(place) ?? place,
            pinId: pin,
            collectedBy: within(sealed(mark)),
            revealWhen: { any: [near, within(sealed(mark))] },
        })),
    },
    {
        id: 'chests',
        title: 'Chests',
        noun: 'chest',
        counter: CHEST_COUNTER,
        entries: CHESTS.map((c, i) => {
            const { place } = need(partOf(c.map), `map ${c.map} is in no place`);
            const opened = within(c.opened);
            return {
                id: `chest-${c.map}-${c.event}`,
                name: nameIn(c, i),
                locationId: place,
                locationName: placeName(place) ?? place,
                pinId: `chest-${c.map}-${c.event}`,
                collectedBy: opened,
                revealWhen: { any: [hasBeen(place, c.since), opened] },
                ...(c.opened.most < ALL_VALUES
                    ? { when: { not: atLeast(c.opened.mark, c.opened.most + 1) } }
                    : {}),
            };
        }),
    },
];

export const LIST_COUNTERS: readonly CatalogueCounter[] = [
    {
        id: SEED_COUNTER,
        label: 'Mana Seeds at rest',
        max: SEALS.length,
        revealWhen: NEAR_FIRST_SEED,
        opens: { checklist: 'mana-seeds' },
    },
    { id: CHEST_COUNTER, label: 'Chests opened', opens: { checklist: 'chests' } },
];
