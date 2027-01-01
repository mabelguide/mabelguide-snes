import {
    guard,
    type Condition,
    type MapLandmark,
    type RoomThing,
    type RoomThingKind,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Part } from './gazetteer.js';
import { spiritGave } from './givers.js';
import type { Maps, Thing } from './maps.js';
import { atLeast, from, within, type Stretch } from './marks.js';
import { SPIRITS } from './names.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { toWorld } from './places.js';
import { SHEET, type FlagOf } from './pieces.js';

/*
 * What one can use on a map, and what bars a way until one has the right thing: the crystal orbs, and the fields that
 * answer to a blow. `usables.test.ts` holds each to the cartridge, and that none is left out.
 */

const FIELD_PX = 16;
const EVENT = 0x7ff;
const GROUND_BYTES = 4;
const SOLID = 3;
const STRUCK = 0xf;

export const ORB = 85;
/** Which spirit's magic each orb answers to, by the event it sets off. */
export const ORBS: ReadonlyMap<number, string> = new Map([
    [0x239, 'Undine'],
    [0x25a, 'Sylphid'],
    [0x27e, 'Gnome'],
    [0x6cb, 'Salamando'],
    [0x6ce, 'Undine'],
    [0x2c8, 'Salamando'],
    [0x2c4, 'Lumina'],
    [0x570, 'Gnome'],
    [0x571, 'Undine'],
    [0x572, 'Sylphid'],
    [0x573, 'Salamando'],
    [0x574, 'Lumina'],
    [0x575, 'Shade'],
    [0x576, 'Luna'],
]);

/** What a blow sets off on a post that carries them over a gap, and on the figures in the wood. */
export const POST = 0x6f8;
export const FIGURES = 0x1ec;

const spiritAt = (name: string): number => SPIRITS.findIndex(one => one.name === name);
/* this one has nothing for the Sprite, and its orb answers to one spell of the Girl's alone */
const OF_LIGHT = 'Lumina';
function wantedBy(name: string): string {
    if (name === OF_LIGHT) return 'The Girl’s Lucent Beam.';
    const spells = need(SPIRITS[spiritAt(name)]?.sprite, `${name} has nothing for the Sprite`);
    return `One of the Sprite’s spells from ${name}: ${spells[0]}, ${spells[1]} or ${spells[2]}.`;
}
const orbKind = (spirit: string): string => `orb-${spirit.toLowerCase()}`;
const ANSWERED = { used: 'answered', unused: 'not answered yet' };

export const ROOM_THINGS: readonly RoomThingKind[] = [
    ...[...new Set(ORBS.values())].map(spirit => ({
        id: orbKind(spirit),
        name: 'Crystal orb',
        workedBy: wantedBy(spirit),
        does: 'Opens the way on.',
        states: ANSWERED,
        reference: 'way-orbs',
    })),
    {
        id: 'post',
        name: 'Post across a gap',
        workedBy: 'A blow with the Whip, from the other side.',
        does: 'Carries all three over the gap.',
        reference: 'way-posts',
    },
    {
        id: 'figures',
        name: 'Two horned figures',
        workedBy: 'A blow with the Axe.',
        does: 'Opens the way on.',
        states: { used: 'gone', unused: 'still there' },
        reference: 'way-figures',
    },
    {
        id: 'wall-switch',
        name: 'Switch in a wall',
        workedBy: 'A blow with any weapon.',
        does: 'Changes something in the room or opens a way.',
        reference: 'way-switches',
    },
];

interface Field {
    readonly x: number;
    readonly y: number;
}
/** Fields side by side that set off one event at a blow. */
export interface Struck {
    readonly event: number;
    readonly fields: readonly Field[];
    /** what the story has to bring first; none for one there from the start */
    readonly since?: Stretch;
}

/* the mark that brings a post with it, and from which value on; `usables.test.ts` holds it to every map */
export const COMES_LATER: ReadonlyMap<number, Stretch> = new Map([
    [370, from(0x38, 1)],
    [417, from(0xee, 1)],
    [243, from(0x47, 10)],
]);

const isBeside = (one: Field, other: Field): boolean =>
    Math.abs(one.x - other.x) <= 1 && Math.abs(one.y - other.y) <= 1;

/** What on a map answers to a blow, with the marks of the story as given. */
export function struckAt(maps: Maps, map: number, which: 0 | 1, flagOf: FlagOf): Struck[] {
    const layer = maps.layers(map, flagOf)[which];
    if (!layer) return [];
    const grounds = maps.grounds(map, which);
    const groups: { event: number; fields: Field[] }[] = [];
    for (let y = 0; y < layer.down; y++)
        for (let x = 0; x < layer.across; x++) {
            const block = (layer.fields[y * SHEET + x] ?? 0) * GROUND_BYTES;
            const [floor = 0, does = 0, more = 0] = [0, 2, 3].map(byte => grounds[block + byte]);
            if ((floor & 7) !== SOLID || does >> 4 !== STRUCK) continue;
            const event = (more << 4) | (does & 15);
            const near = groups.find(
                group => group.event === event && group.fields.some(one => isBeside(one, { x, y })),
            );
            if (near) near.fields.push({ x, y });
            else groups.push({ event, fields: [{ x, y }] });
        }
    return groups;
}

/** All of it: what is there when the story first gets there, and then what comes later. */
export function struckOn(maps: Maps, map: number, which: 0 | 1): Struck[] {
    const first = struckAt(maps, map, which, () => 0);
    const since = COMES_LATER.get(map);
    if (!since) return first;
    const later = struckAt(maps, map, which, mark => (mark === since.mark ? since.least : 0));
    const isNew = ({ event, fields }: Struck): boolean =>
        !first.some(
            one =>
                one.event === event &&
                one.fields.some(field => fields.some(({ x, y }) => x === field.x && y === field.y)),
        );
    return [...first, ...later.filter(isNew).map(struck => ({ ...struck, since }))];
}

const middleOf = (fields: readonly Field[]): MapLandmark['world'] => {
    const mean = (axis: 'x' | 'y'): number =>
        fields.reduce((sum, field) => sum + field[axis], 0) / fields.length + 0.5;
    return toWorld(mean('x') * FIELD_PX, mean('y') * FIELD_PX);
};
const spotOf = ({ x, y }: Thing): MapLandmark['world'] => middleOf([{ x, y }]);

const orbsOn = (things: readonly Thing[]): { thing: Thing; event: number; spirit: string }[] =>
    things
        .filter(({ kind }) => kind === ORB)
        .map(thing => {
            const event = thing.event & EVENT;
            return { thing, event, spirit: need(ORBS.get(event), `orb ${event} wants nobody`) };
        });
/* each goes once its mark is past the values it stands at */
const answered = ({ flag, most }: Thing): Condition => atLeast(flag, most + 1);
const FIGURES_GONE = atLeast(0x04, 3);

/** What there is to use on a map, for the chat. */
export function roomThings(maps: Maps, { map }: Part, which: 0 | 1): RoomThing[] {
    const kindOf = (event: number): string => {
        if (event === POST) return 'post';
        return event === FIGURES ? 'figures' : 'wall-switch';
    };
    return [
        ...orbsOn(maps.things(map)).map(({ thing, event, spirit }): RoomThing => ({
            id: `orb-${map}-${event}`,
            kind: orbKind(spirit),
            room: map,
            world: spotOf(thing),
            usedWhen: answered(thing),
            revealWhen: spiritGave(spiritAt(spirit)),
        })),
        ...struckOn(maps, map, which).map(({ event, fields, since }, i): RoomThing => ({
            id: `struck-${map}-${i + 1}`,
            kind: kindOf(event),
            room: map,
            world: middleOf(fields),
            ...(since ? { when: within(since) } : {}),
            ...(event === FIGURES ? { usedWhen: FIGURES_GONE } : {}),
        })),
    ];
}

/* he lets nobody into the sewers without the number: the step that gives it to him has its spot there too */
export const SEWERS = { map: 114, event: 0x3a3 } as const;

/** What keeps a way shut until they have the right thing. */
export function lockPins(maps: Maps, { map }: Part, which: 0 | 1): MapLandmark[] {
    const things = maps.things(map);
    const lock = { kind: 'poi', category: PIN_CATEGORIES.locks } as const;
    const orbs = orbsOn(things).map(({ thing, event, spirit }): MapLandmark => {
        guard(thing.most < 15, () => `the orb on map ${map} never goes`);
        return {
            ...lock,
            id: `orb-${map}-${event}`,
            label: 'Crystal orb',
            world: spotOf(thing),
            context: wantedBy(spirit),
            contextRevealWhen: spiritGave(spiritAt(spirit)),
            collectedBy: answered(thing),
            ...(thing.least > 0 ? { hiddenWhen: { not: atLeast(thing.flag, thing.least) } } : {}),
        };
    });
    const figures = struckOn(maps, map, which)
        .filter(({ event }) => event === FIGURES)
        .map(({ fields }): MapLandmark => ({
            ...lock,
            id: `figures-${map}`,
            label: 'Two horned figures',
            world: middleOf(fields),
            context: 'A blow with the Axe clears the way.',
            collectedBy: FIGURES_GONE,
        }));
    const keeper = things.find(({ event }) => (event & EVENT) === SEWERS.event);
    if (map !== SEWERS.map || keeper === undefined) return [...orbs, ...figures];
    return [
        ...orbs,
        ...figures,
        {
            ...lock,
            id: `keeper-${map}`,
            /* the app holds back a label that names a place nobody has been to, as The Sewers */
            label: 'Man who wants a number',
            world: spotOf(keeper),
            context: 'He lets nobody below without it. A woman in one of the houses knows it.',
            contextRevealWhen: atLeast(0x30, 1),
            /* they come out of the sewers in Northtown */
            collectedBy: atLeast(0x32, 1),
        },
    ];
}

/** The two ways out that open to a thing, by the map they are on and the one they lead to: what their card says. */
export const LOCKED_WAYS: readonly {
    readonly map: number;
    readonly to: number;
    readonly context: string;
    readonly told: Condition;
}[] = [
    {
        map: 116,
        to: 117,
        context: 'It opens with the tower’s key, which somebody in Southtown finds.',
        told: atLeast(0x30, 3),
    },
    {
        map: 287,
        to: 311,
        context: 'Nobody goes down without a rope. It is in a chest in Gaia’s Navel.',
        told: atLeast(0x1a, 8),
    },
];
