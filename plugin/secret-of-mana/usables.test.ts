import fs from 'node:fs';
import {
    createEvaluationContext,
    evaluate,
    RoomThingSchema,
    type Condition,
    type MapLandmark,
} from '@mabelguide/sdk';
import { beforeAll, describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { leadsTo } from './events.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { Maps } from './maps.js';
import { pack } from './pack.js';
import { layerId, placeOutputs } from './place-map.js';
import { stateWith, type Marks } from './story.fixtures.js';
import { Events } from './ticked-by.fixtures.js';
import {
    COMES_LATER,
    FIGURES,
    LOCKED_WAYS,
    lockPins,
    ORB,
    ORBS,
    POST,
    ROOM_THINGS,
    roomThings,
    SEWERS,
    struckAt,
    struckOn,
    type Struck,
} from './usables.js';
import { entriesOf } from './way-back.js';
import { listOf, stretchesOf, walkedLayers } from './ways.js';

/* What there is to use in a room, and what bars a way. */

const ROM = process.env.SOM_ROM;
const EVENT = 0x7ff;
/* what an orb asks for, by the event it leads to: `quests.test.ts` holds each to its spells */
const FIRST_ASKED = 0x350;
const ASKED = ['Gnome', 'Undine', 'Sylphid', 'Salamando', 'Lumina', 'Shade', 'Luna', 'Dryad'];
const PARTS = GAZETTEER.flatMap(({ parts }) => parts);
const somewhere = need(PARTS[0], 'no maps');

const isMet = (condition: Condition | undefined, marks: Marks): boolean => {
    if (condition === undefined) return false;
    const state = stateWith(marks);
    return evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
};
/* a map with one thing on it, and no ground to strike */
const withThing = (thing: object): Maps =>
    ({ things: () => [thing], layers: () => [null, null] }) as unknown as Maps;

describe('what there is to use', () => {
    it('MANA-99: an orb says whose magic it wants only once they have some, and goes once it was answered', () => {
        const maps = withThing({
            kind: ORB,
            event: 0x6cb,
            flag: 0xe8,
            least: 0,
            most: 0,
            x: 3,
            y: 4,
        });
        const [pin] = lockPins(maps, somewhere, 0);
        expect(pin?.label).toBe('Crystal orb');
        expect(pin?.context).toMatch(/Salamando: Fireball, /);
        expect(isMet(pin?.contextRevealWhen, new Map())).toBe(false);
        /* his own mark: it stands higher once he gave it */
        expect(isMet(pin?.contextRevealWhen, new Map([[0xaa, 2]]))).toBe(true);
        expect([0, 1].map(value => isMet(pin?.collectedBy, new Map([[0xe8, value]])))).toEqual([
            false,
            true,
        ]);
    });

    it('MANA-99: an orb nobody is known to answer stops the build', () => {
        const thing = { kind: ORB, event: 0x123, flag: 0xe8, least: 0, most: 0, x: 3, y: 4 };
        expect(() => lockPins(withThing(thing), somewhere, 0)).toThrow(/wants nobody/);
    });

    it('MANA-100: each kind says what works it and opens its page of Ref', () => {
        const entries = (pack.catalogue.reference ?? []).flatMap(page =>
            page.entries.map(e => e.id),
        );
        for (const { id, reference, workedBy } of ROOM_THINGS) {
            expect(entries, id).toContain(reference);
            expect(workedBy, id).toMatch(/\.$/);
        }
    });
});

describe.runIf(ROM)('what there is to use, by the real cartridge', () => {
    let maps: Maps;
    let events: Events;
    let walked: ReadonlyMap<number, 0 | 1>;
    beforeAll(() => {
        maps = new Maps(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        events = new Events(maps);
        walked = walkedLayers(maps);
    });
    const layerOf = (map: number): 0 | 1 => walked.get(map) ?? 0;

    it('MANA-99: every crystal orb is marked, and asks for the spirit its card names', () => {
        const orbs = PARTS.flatMap(({ map }) =>
            maps
                .things(map)
                .filter(({ kind }) => kind === ORB)
                .map(thing => ({ map, event: thing.event & EVENT })),
        );
        expect(orbs.map(({ event }) => event).sort()).toEqual([...ORBS.keys()].sort());
        const asks = orbs.map(({ map, event }) => [
            event,
            ASKED.filter((_, i) => events.comesTo(map, FIRST_ASKED + i).includes(event)),
        ]);
        expect(Object.fromEntries(asks)).toEqual({
            ...Object.fromEntries([...ORBS].map(([event, name]) => [event, [name]])),
            /* it takes both, but what the other one sets off does nothing */
            [0x2c8]: ['Undine', 'Salamando'],
        });
    });

    it('MANA-99: what bars a way until one has the right thing is marked, and nothing else', () => {
        const pins = PARTS.flatMap(part => lockPins(maps, part, layerOf(part.map)));
        const labels = pins.map(({ label }) => label);
        expect(labels.filter(label => label === 'Crystal orb')).toHaveLength(ORBS.size);
        expect(labels.filter(label => label !== 'Crystal orb').sort()).toEqual([
            'Man who wants a number',
            'Two horned figures',
        ]);
    });

    it('MANA-99: the two ways that are locked say what opens them, and ask for no other mark than the key’s and the rope’s', () => {
        const ASKS = new Set([0x42]);
        const asked = (event: number): number[] => [
            ...new Set(events.ordersOf(event, ASKS).map(([, mark = 0]) => mark)),
        ];
        const OPENS = [
            { map: 116, to: 117, mark: 0x37, says: /tower’s key/ },
            { map: 287, to: 311, mark: 0xd7, says: /rope/ },
        ];
        expect(LOCKED_WAYS.map(({ map, to }) => [map, to])).toEqual(
            OPENS.map(({ map, to }) => [map, to]),
        );
        const entries = entriesOf(maps, walked);
        const pins = (map: number): MapLandmark[] => {
            const { place } = need(partOf(map), `${map}`);
            const found = need(
                GAZETTEER.find(({ id }) => id === place),
                place,
            );
            return placeOutputs({ maps, walked, entries }, found).flatMap(output =>
                output.kind === 'location'
                    ? (output.location.map?.layers ?? [])
                          .filter(({ id }) => id === layerId(map))
                          .flatMap(({ landmarks }) => landmarks)
                    : [],
            );
        };
        for (const { map, to, mark, says } of OPENS) {
            const locked = pins(map).filter(
                ({ context }) => context !== undefined && says.test(context),
            );
            expect(locked, `${map}`).toHaveLength(1);
            expect(locked[0]?.kind).toBe('exit');
            expect(locked[0]?.contextRevealWhen).toBeDefined();
            const leading = listOf(maps, map).filter(event =>
                leadsTo(maps.rom, event).includes(to),
            );
            expect(leading.length, `${map}`).toBeGreaterThan(0);
            for (const event of leading) expect(asked(event), `${event}`).toEqual([mark]);
        }
        expect(asked(SEWERS.event)).toContain(0x30);
    });

    it('MANA-100: a post the story brings later is told of from then on, and no map has another', () => {
        const fieldsOf = (all: readonly Struck[]): Set<string> =>
            new Set(
                all.flatMap(({ event, fields }) => fields.map(({ x, y }) => `${event} ${x} ${y}`)),
            );
        /* the way in there, which the game never draws with the rest untouched */
        const NOT_ALONE = '243 28';
        const found: string[] = [];
        for (const { map } of PARTS) {
            const which = layerOf(map);
            const first = fieldsOf(struckAt(maps, map, which, () => 0));
            const marks = new Set(maps.list(map).map(({ flag }) => flag));
            for (const mark of marks) {
                if (mark === 0 || `${map} ${mark}` === NOT_ALONE) continue;
                const later = stretchesOf(maps, map, mark).filter(({ least }) => {
                    const now = fieldsOf(
                        struckAt(maps, map, which, asked => (asked === mark ? least : 0)),
                    );
                    return [...now].some(field => !first.has(field));
                });
                const [since] = later;
                if (!since) continue;
                found.push(`${map} ${mark} ${since.least}`);
                /* and it stays */
                expect(later.at(-1)?.most, `${map} ${mark}`).toBe(15);
            }
        }
        expect(found.sort()).toEqual(
            [...COMES_LATER].map(([map, { mark, least }]) => `${map} ${mark} ${least}`).sort(),
        );
        for (const [map, since] of COMES_LATER) {
            const part = need(partOf(map), `${map}`);
            const later = roomThings(maps, part, layerOf(map)).filter(({ when }) => when);
            expect(
                later.map(({ kind }) => kind),
                `${map}`,
            ).toEqual(['post']);
            const [{ when } = {}] = later;
            expect(isMet(when, new Map([[since.mark, since.least - 1]]))).toBe(false);
            expect(isMet(when, new Map([[since.mark, since.least]]))).toBe(true);
        }
    });

    it('MANA-100: whatever answers to magic or to a blow is there to be used, in its room', () => {
        for (const part of PARTS) {
            const things = roomThings(maps, part, layerOf(part.map));
            for (const thing of things) expect(RoomThingSchema.parse(thing)).toEqual(thing);
            expect(new Set(things.map(({ id }) => id)).size).toBe(things.length);
            const struck = struckOn(maps, part.map, layerOf(part.map));
            const orbs = maps.things(part.map).filter(({ kind }) => kind === ORB);
            expect(things.length, `${part.map}`).toBe(struck.length + orbs.length);
            const kinds = new Set(things.map(({ kind }) => kind));
            expect(kinds.has('post')).toBe(struck.some(({ event }) => event === POST));
            expect(kinds.has('figures')).toBe(struck.some(({ event }) => event === FIGURES));
        }
    });
});
