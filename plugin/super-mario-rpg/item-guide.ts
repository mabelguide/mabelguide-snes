import { guardNotNull, type Catalogue, type CollectibleSet, type Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { CHESTS, type ChestRow } from './chest-numbers.js';
import { CHESTS_SET } from './game-id.js';
import { VAULT_PASSED } from './foe-places.js';
import { happened, type Mark } from './marks.js';
import { floorWith } from './places.js';
import { hadOnce, soldBy, type Sold } from './shops.js';
import { overStep, sidePin, SIDES, type Side } from './side-quests.js';
import { HIDDEN_FOUND } from './source.js';
import type { Step } from './steps.js';
import { KINDS, thingId, THINGS } from './things.js';

/*
 * Where another of a thing is to be had. A line that names no place is there from the start; a shop, a chest or
 * a side quest is a row, which waits until he has been there, and is the thing's mark on the Map.
 */

type Entry = NonNullable<Catalogue['itemGuide']>[number];

/* the step that has led him all through each place with a chest told of here */
const THROUGH: Readonly<Record<string, Step['id']>> = {
    'mushroom-kingdom': 'step-siege',
    'bandits-way': 'step-thief',
    'rose-town': 'step-cart',
    'forest-maze': 'step-maze',
    'booster-pass': 'step-door',
    'booster-tower': 'step-tower',
    marrymore: 'step-chapel',
    sea: 'step-password',
    'sunken-ship': 'step-captain',
    'lands-end': 'step-pipe',
    'monstro-town': 'step-landlady',
    'bean-valley': 'step-beanstalk',
    'nimbus-land': 'step-throne',
    'nimbus-castle': 'step-throne',
    'bowsers-keep-inside': 'step-roof',
    'weapon-world': 'step-clerk',
};

/* the same for those he can walk past, by a mark set in the place itself */
const PASSED: Readonly<Record<string, Mark>> = { 'pipe-vault': VAULT_PASSED, 'yoster-isle': VAULT_PASSED };

function throughOf(placeId: string): Condition {
    const mark = PASSED[placeId];
    return mark ? happened(mark) : overStep(need(THROUGH[placeId], `no step leads through ${placeId}`));
}

interface Chest {
    readonly pin: string;
    readonly isHidden: boolean;
    readonly thing: number | null;
    readonly place: string;
    readonly placeId: string;
    readonly room: string;
    readonly opened: Condition;
    /** he has been all through its place */
    readonly been: Condition;
}

function chestOf([pin, isHidden, set, index, mask, thing]: ChestRow): Chest {
    const { place, floor } = need(floorWith(Number(pin.split('-')[1])), `${pin} is in no place`);
    const bit: Condition = { bit: { set, index, mask } };
    return {
        pin,
        isHidden,
        thing,
        place: place.name,
        placeId: place.id,
        room: floor.name,
        opened: set === CHESTS_SET ? { not: bit } : bit,
        been: throughOf(place.id),
    };
}
const ALL_CHESTS: readonly Chest[] = CHESTS.map(chestOf);

/** Things a side quest gives, by its id. */
export const FROM_SIDES: ReadonlyArray<readonly [thing: number, side: string]> = [
    [85, 'guest-room'],
    [115, 'princess-room'],
    [115, 'family-house'],
    [115, 'inn-toad'],
    [115, 'wallet'],
    [115, 'goombas'],
    [151, 'song-1'],
    [152, 'song-2'],
    [150, 'song-3'],
    [6, 'cricket-pie'],
    [116, 'goombas'],
    [109, 'races'],
    [141, 'portraits'],
    [174, 'ball-game'],
    [81, 'thirty-jumps'],
    [69, 'hundred-jumps'],
    [89, 'three-flags'],
    [124, 'thwomp'],
    [33, 'gardener'],
    [70, 'gardener'],
    [90, 'dojo'],
    [87, 'chest-sewers'],
    [75, 'chest-ship'],
    [94, 'sealed-door'],
];

/** Those an enemy may leave, by the cartridge. */
/* prettier-ignore */
export const ON_FOES: readonly number[] = [
    96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 108, 110, 111, 112, 113, 114, 115, 116, 117, 121, 127, 131,
    144, 153, 154,
];

const NOWHERE = 'No shop sells it, and no enemy leaves it.';
const STORY = 'The story gives it to you.';
const ALONE = 'In a chest, and there is only one.';
const FLAG = 'Hidden for a game that somebody plays with you.';
const POOR = 'A poor prize where others win better.';
/* what no shop, seller, chest told of here, enemy or side quest gives */
const OTHERWISE: ReadonlyMap<number, string> = new Map([
    [5, 'Left behind after one of the first fights.'],
    [11, 'Behind a locked door, for whoever finds the key.'],
    ...[12, 29, 30, 31, 32].map((thing): [number, string] => [thing, ALONE]),
    ...[49, 118, 128, 143, 164, 165].map((thing): [number, string] => [thing, NOWHERE]),
    ...[134, 135, 142].map((thing): [number, string] => [thing, STORY]),
    ...[155, 156, 157].map((thing): [number, string] => [thing, POOR]),
    ...[161, 162, 163].map((thing): [number, string] => [thing, FLAG]),
    [78, 'The prize of a game, for whoever wins it.'],
    [91, 'A gift, late in the story.'],
    [92, 'For a very fast climb.'],
    [93, 'Found once, late in the story.'],
    [106, 'For Yoshi Cookies you give away.'],
    [129, 'Found on the way, early on.'],
    [130, 'A shopkeeper trades it for a rare coin.'],
    [132, 'A guard gives it to you, late in the story.'],
    [136, 'One chest may hold it.'],
    [140, 'Picked up where the floor is like a chessboard.'],
    [147, 'A Beetle Box with something in it.'],
    [158, 'Left behind after a big fight.'],
    [159, 'Somebody gives it to you to be let go.'],
    [166, 'In a chest that hangs out of reach at first.'],
    [176, 'Won at a game of chance.'],
]);

const sideWith = (id: string): Side => need(SIDES.find(side => side.id === id), `no side quest ${id}`);

/* what such a quest is about, and not its prize: whoever asks for it says where to look */
const FOR_SIDES: ReadonlyArray<readonly [thing: number, side: string]> = [161, 162, 163].map(
    thing => [thing, 'three-flags'] as const,
);

function bySides(thing: number, all = FROM_SIDES): Sold[] {
    return all.filter(([its]) => its === thing).map(([, id]) => {
        const side = sideWith(id);
        const { place } = need(floorWith(side.room), `${id} is in no place`);
        return {
            place: place.name,
            says: `Side quest: ${side.title}`,
            when: {
                all: [
                    overStep(side.from),
                    { not: happened(side.done) },
                    ...(side.lostWith ? [{ not: overStep(side.lostWith) }] : []),
                ],
            },
            pin: { pinId: sidePin(side), locationId: place.id },
        };
    });
}

function inChests(thing: number): Sold[] {
    return ALL_CHESTS.filter(chest => chest.thing === thing).map(
        ({ place, placeId, pin, isHidden, been, opened }) => ({
            place,
            says: isHidden ? 'A hidden chest you haven’t found' : 'A chest you left closed',
            when: { all: [been, { not: opened }] },
            pin: { pinId: pin, locationId: placeId },
        }),
    );
}

/** "In shops, in chests and from enemies.": no place, so it can be read from the start. */
export function whereOf(thing: number): string {
    const ways = [
        ...(soldBy(thing).length > 0 ? ['in shops'] : []),
        ...(inChests(thing).length > 0 ? ['in chests'] : []),
        ...(ON_FOES.includes(thing) ? ['from enemies'] : []),
        ...(bySides(thing).length > 0 ? ['from side quests'] : []),
    ];
    if (ways.length === 0) {
        const other = OTHERWISE.get(thing);
        guardNotNull(other, `nothing says where ${thing} is from`);
        return other;
    }
    const all = [ways.slice(0, -1).join(', '), ...ways.slice(-1)].filter(Boolean).join(' and ');
    return `${all.charAt(0).toUpperCase()}${all.slice(1)}.`;
}

/* one row for all that is said alike of a place */
function rowsOf(had: readonly Sold[]): NonNullable<Entry['rows']> {
    const keyOf = ({ place, says }: Sold): string => `${place}|${says}`;
    return [...new Set(had.map(keyOf))].map(key => {
        const same = had.filter(one => keyOf(one) === key);
        const [first, ...more] = same;
        guardNotNull(first, 'a row of nothing');
        return {
            label: first.place,
            detail: first.says,
            revealWhen: more.length === 0 ? first.when : { any: same.map(({ when }) => when) },
        };
    });
}

function entryOf([thing, title]: readonly [number, string]): Entry {
    const had = [
        /* "Show on map" opens the first that holds: what is there once comes before what is always sold */
        ...inChests(thing),
        ...hadOnce(thing),
        ...bySides(thing),
        ...bySides(thing, FOR_SIDES),
        ...soldBy(thing),
    ];
    return {
        id: `where-${thing}`,
        title,
        item: thingId(thing),
        where: whereOf(thing),
        ...(had.length > 0
            ? { rows: rowsOf(had), pins: had.map(({ when, pin }) => ({ when, ...pin })) }
            : {}),
    };
}

export const ITEM_GUIDE: readonly Entry[] = KINDS.flatMap(({ id }) => THINGS[id].map(entryOf));

const HIDDEN = ALL_CHESTS.filter(({ isHidden }) => isHidden);
const HIDDEN_IN_ALL = 39;
/** "Under the Seven Stumps (2)", for the second of a room. */
function nameIn({ room, placeId }: Chest, at: number): string {
    const isSame = (other: Chest): boolean => other.room === room && other.placeId === placeId;
    if (HIDDEN.filter(isSame).length === 1) return room;
    return `${room} (${HIDDEN.slice(0, at + 1).filter(isSame).length})`;
}
/** The hidden chests by room, each told of once he has been all through its place. The game counts more than are
 *  known by room; its count, in Items, opens the list. */
export const HIDDEN_LIST: CollectibleSet = {
    id: 'hidden-chests',
    title: `Hidden chests: ${HIDDEN.length} of the ${HIDDEN_IN_ALL}`,
    noun: 'hidden chest',
    counter: HIDDEN_FOUND,
    entries: HIDDEN.map((chest, i) => ({
        id: chest.pin,
        name: nameIn(chest, i),
        locationId: chest.placeId,
        locationName: chest.place,
        pinId: chest.pin,
        collectedBy: chest.opened,
        revealWhen: { any: [chest.been, chest.opened] },
    })),
};
