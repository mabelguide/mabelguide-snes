import fs from 'node:fs';
import {
    createEvaluationContext,
    evaluate,
    RoomThingSchema,
    type Condition,
} from '@mabelguide/sdk';
import { beforeAll, describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { GAZETTEER } from './gazetteer.js';
import { Maps } from './maps.js';
import { pack } from './pack.js';
import { stateWith, type Marks } from './story.fixtures.js';
import { Events } from './ticked-by.fixtures.js';
import {
    FIGURES,
    lockPins,
    ORB,
    ORBS,
    POST,
    ROOM_THINGS,
    roomThings,
    struckOn,
} from './usables.js';
import { walkedLayers } from './ways.js';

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
