import fs from 'node:fs';
import {
    createEvaluationContext,
    evaluate,
    isValidAssetOutput,
    resolveNamedConditions,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ROM as WHERE } from './addresses.js';
import { madeUpCartridge, PHONE } from './cartridge.fixtures.js';
import { FIGHTS } from './fights.js';
import { Gazetteer } from './gazetteer.js';
import { findOpener, lockOf, neverOpens, SHUT_AT_TIMES } from './locks.js';
import { IN_THE_WAY, OBSTACLES } from './obstacles.js';
import { pack } from './pack.js';
import { photographPins, photographsOf, PHOTOGRAPHS_LIST } from './photographs.js';
import { sideOf } from './present-spots.fixtures.js';
import { pinsOf } from './room-pins.js';
import { ROOM_THINGS, roomThings } from './room-things.js';
import { ordersOf } from './scripts.js';
import { everyScript } from './scripts.fixtures.js';
import { STEPS } from './steps.js';
import { stateWith } from './story.fixtures.js';
import { THING_NAMES } from './things.js';
import { titlePicture } from './title.js';

/* What opens a door, where his picture is taken, what he can use in a room, and the game's name. */

const ROM = process.env.EB_ROM;
const ALL_MS = 300_000;
/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const real = (): Gazetteer =>
    new Gazetteer(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));

/* orders of a script */
const MAKES_MARK = 0x04;
const IS_THING = 0x0b;
const TAKES_PICTURE = 0x1fd2;

describe('a door that waits for the story', () => {
    const door = (mark: number, isMade = true) => ({ opensWhen: { mark, isMade } });

    it('EB-92: says what opens it for as long as it is shut, and what it can’t say it doesn’t guess', () => {
        const { context, contextRevealWhen } = lockOf([door(452), door(452)]);
        expect(context).toBe('The monkey beside it lets you by for a Picnic lunch.');
        const shut = need(contextRevealWhen, 'always told');
        expect([evaluate(shut, stateWith([])), evaluate(shut, stateWith([452]))]).toEqual([
            'met',
            'unmet',
        ]);
        /* one that shuts by a mark is told once it is made */
        const night = need(lockOf([door(632, false)]).contextRevealWhen, 'always told');
        expect([evaluate(night, stateWith([])), evaluate(night, stateWith([632]))]).toEqual([
            'unmet',
            'met',
        ]);
        expect(lockOf([door(1000)])).toEqual({ context: SHUT_AT_TIMES });
        expect(lockOf([door(451), door(452)])).toEqual({ context: SHUT_AT_TIMES });
        expect(lockOf([door(452), { opensWhen: null }])).toEqual({});
    });

    it.runIf(ROM)('EB-92: one that waits for a mark nothing makes is no way', () => {
        const gazetteer = real();
        const made = new Set(
            [...everyScript(gazetteer.world.rom).values()].flatMap(({ orders }) =>
                orders.filter(o => o.order === MAKES_MARK).map(o => gazetteer.world.rom.word(o.at)),
            ),
        );
        const never = gazetteer.floors.flatMap(f => f.doors).filter(d => neverOpens(d.opensWhen));
        expect(never.length).toBeGreaterThan(5);
        expect(never.filter(d => d.opensWhen && made.has(d.opensWhen.mark))).toEqual([]);
    });

    it.runIf(ROM)('EB-92: is opened by what the cartridge’s own scripts ask for', () => {
        const gazetteer = real();
        const { rom } = gazetteer.world;
        const marks = gazetteer.floors
            .flatMap(({ doors }) => doors)
            .flatMap(({ opensWhen }) => (opensWhen?.isMade ? [opensWhen.mark] : []));
        const scripts = [...everyScript(rom).values()];
        let fought = 0;
        let asked = 0;
        for (const mark of new Set(marks)) {
            const says = findOpener({ mark, isMade: true });
            if (says === undefined) continue;
            if (/beaten/.test(says)) {
                fought++;
                expect(
                    FIGHTS.map(({ won }) => won),
                    says,
                ).toContain(mark);
            }
            if (!says.startsWith('The monkey beside it')) continue;
            asked++;
            const makes = scripts.filter(
                ({ orders }) =>
                    orders.some(o => o.order === MAKES_MARK && rom.word(o.at) === mark) &&
                    /* the testers' own list makes them all */
                    orders.filter(o => o.order === MAKES_MARK).length === 1,
            );
            const things = makes
                .flatMap(({ orders, leads }) => [
                    ...orders,
                    ...leads.flatMap(from => (scripts.length > 0 ? [...ordersOf(rom, from)] : [])),
                ])
                .filter(o => o.order === IS_THING)
                .map(o => THING_NAMES[rom.byte(o.at)] ?? '')
                .filter(name => name !== '' && name !== 'Null');
            const isSaid = (name: string): boolean =>
                says.toLowerCase().includes(name.toLowerCase().replace(/^large | dx$/g, ''));
            expect(things.length, says).toBeGreaterThan(0);
            expect(
                things.filter(name => !isSaid(name)),
                says,
            ).toEqual([]);
        }
        /* seven of the Sanctuaries have a door, and two others with somebody before them */
        expect([fought, asked]).toEqual([9, 12]);
    });
});

describe('what stands in the way', () => {
    it('EB-97: is told from the step that comes to it, and is open once that is behind him', () => {
        const steps = STEPS.map(({ id }) => id);
        for (const { first, last = first } of IN_THE_WAY)
            expect(steps.indexOf(last), first).toBeGreaterThanOrEqual(steps.indexOf(first));
        const ways = need(
            catalogue.reference.find(({ id }) => id === OBSTACLES.id),
            'no page',
        );
        const shown = (marks: readonly number[]): string[] => {
            const state = stateWith(marks);
            return ways.entries
                .filter(
                    e =>
                        e.revealWhen &&
                        evaluate(e.revealWhen, state, createEvaluationContext(catalogue, state)) ===
                            'met',
                )
                .map(({ id }) => id);
        };
        expect(shown([])).toEqual([]);
        expect(shown([652])).toContain('way-rabbits');
        expect(shown([652])).not.toContain('way-dark');
        const rabbits = need(
            ways.entries.find(({ id }) => id === 'way-rabbits'),
            'no rabbits',
        );
        const isOpen = (marks: readonly number[]): string => {
            const state = stateWith(marks);
            return evaluate(
                need(rabbits.done, 'never'),
                state,
                createEvaluationContext(catalogue, state),
            );
        };
        expect([isOpen([]), isOpen([652])]).toEqual(['unmet', 'met']);
        const held = {
            ...stateWith(),
            inventory: [`thing_${THING_NAMES.indexOf('Carrot key')}`],
        };
        expect(
            evaluate(need(rabbits.done, 'never'), held, createEvaluationContext(catalogue, held)),
        ).toBe('met');
    });

    it.runIf(ROM)(
        'EB-97: what a thing is used on to clear the way is told of, with that thing',
        () => {
            const gazetteer = real();
            const { rom } = gazetteer.world;
            const USED_ON = 13;
            const known = new Set(IN_THE_WAY.flatMap(({ things = [] }) => things));
            const clears = new Set<string>();
            for (const { id, thereWhen, present } of gazetteer.floors.flatMap(f => f.people)) {
                const script = rom.long(WHERE.people + id * 17 + USED_ON);
                /* who goes once a mark is made, and whose script for a thing makes that mark */
                if (
                    present ||
                    !thereWhen ||
                    thereWhen.isMade ||
                    script < 0xc50000 ||
                    script >= 0xf00000
                )
                    continue;
                const orders = [...ordersOf(rom, script)];
                if (!orders.some(o => o.order === MAKES_MARK && rom.word(o.at) === thereWhen.mark))
                    continue;
                const used = orders
                    .filter(o => o.order === IS_THING)
                    .map(o => THING_NAMES[rom.byte(o.at)] ?? '')
                    .find(name => name !== '' && name !== 'Null');
                if (used !== undefined) clears.add(used);
            }
            expect(clears.size).toBeGreaterThan(4);
            expect([...clears].filter(name => !known.has(name))).toEqual([]);
        },
    );
});

describe('the photographs', () => {
    it('EB-93: each ticks by its own mark, and no two rows of a town read the same', () => {
        const { entries = [] } = PHOTOGRAPHS_LIST;
        expect(entries).toHaveLength(32);
        expect(new Set(entries.map(e => `${e.locationName}: ${e.name}`)).size).toBe(32);
        const ticked = entries.filter(
            ({ collectedBy }) => collectedBy && evaluate(collectedBy, stateWith([699])) === 'met',
        );
        expect(ticked.map(({ id }) => id)).toEqual(['photograph-2']);
    });

    it.runIf(ROM)(
        'EB-93: each is taken where the cartridge has it, and makes the mark it ticks by',
        () => {
            const gazetteer = real();
            const { rom } = gazetteer.world;
            const made = new Map(
                [...everyScript(rom).values()].flatMap(({ orders }) => {
                    const taken = orders.find(o => o.order === TAKES_PICTURE);
                    const mark = orders.find(o => o.order === MAKES_MARK);
                    return taken && mark
                        ? [[rom.byte(taken.at) - 1, rom.word(mark.at)] as const]
                        : [];
                }),
            );
            for (const { i, mark, x, y } of photographsOf(gazetteer)) {
                const entry = need(PHOTOGRAPHS_LIST.entries?.[i], `no row ${i}`);
                const floor = need(gazetteer.at(x, y), `${i} lies nowhere`);
                expect([floor.area, floor.place], entry.id).toEqual([
                    entry.locationName,
                    entry.locationId,
                ]);
                expect(made.get(i), entry.id).toBe(mark);
                const lies = floor.part === null ? sideOf(floor, { x, y }) : floor.part;
                expect(entry.name.toLowerCase(), entry.id).toContain(lies.toLowerCase());
                const [pin, ...more] = photographPins(gazetteer, floor).filter(
                    p => p.id === entry.pinId,
                );
                expect(more).toEqual([]);
                expect(pin?.collectedBy).toEqual(entry.collectedBy);
            }
        },
    );
});

describe('what he can use in a room', () => {
    it('EB-95: is told once for each square of the floor within reach, and a present says whether it is open', () => {
        const gazetteer = new Gazetteer(madeUpCartridge());
        const things = gazetteer.floors.flatMap(floor =>
            roomThings(gazetteer, floor).map(thing => ({ thing, floor })),
        );
        expect(things.length).toBeGreaterThan(0);
        const kinds = ROOM_THINGS.map(({ id }) => id);
        for (const { thing, floor } of things) {
            expect(kinds).toContain(thing.kind);
            expect(floor.room.sectors).toContain(thing.room);
        }
        expect(things.some(({ thing }) => thing.id.startsWith(`${PHONE}-`))).toBe(true);
        for (const { thing } of things)
            expect(thing.usedWhen !== undefined).toBe(thing.kind === 'present');
        expect(new Set(things.map(({ thing }) => thing.id)).size).toBe(things.length);
    });
});

describe('the game’s name', () => {
    it.runIf(ROM)(
        'EB-96: the game’s name is drawn from its title screen, without who made it',
        () => {
            const picture = titlePicture(real().world.rom);
            expect(isValidAssetOutput(picture)).toBe(true);
            if (picture.kind !== 'image') throw new Error('no picture');
            const { width, height, pixels } = picture;
            expect(width).toBeGreaterThan(height * 2);
            const isDrawn = (x: number, y: number): boolean =>
                pixels[(y * width + x) * 4 + 3] === 255;
            const rows = Array.from({ length: height }, (_, y) => y);
            /* it is whole: nothing is cut at a side, and the middle letter stands out above and below */
            expect(rows.some(y => isDrawn(0, y) && isDrawn(width - 1, y))).toBe(true);
            expect([isDrawn(4, 4), isDrawn(width / 2, 4), isDrawn(width / 2, height - 5)]).toEqual([
                false,
                true,
                true,
            ]);
            expect(new Set(new Uint32Array(pixels.slice().buffer)).size).toBeGreaterThan(20);
        },
    );
});

it.runIf(ROM)('EB-92: a door of the night is shut in the night alone', { timeout: ALL_MS }, () => {
    const gazetteer = real();
    const onett = need(
        gazetteer.floors.find(({ name }) => name === 'Onett'),
        'no first town',
    );
    const night = pinsOf(gazetteer, onett).filter(({ context }) =>
        context?.startsWith('Shut for the night'),
    );
    expect(night.length).toBeGreaterThan(10);
});
