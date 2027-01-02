import { createEvaluationContext, evaluate, findCounterChecklist, type CollectibleEntry } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { CAVE, fakeCartridge, fileOf, FIRST, STATION } from './cartridge.fixtures.js';
import { superMetroidExtractor } from './extractor.js';
import { FOUND_LISTS, KINDS, LISTS_ASSET } from './kinds.js';
import { rowsIn } from './lists.fixtures.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const { rooms: _, ...lists } = rowsIn(superMetroidExtractor().buildAsset(LISTS_ASSET, [fileOf(fakeCartridge())]));
const stateOf = (options: FakeGameOptions) => need(new FakeGame(options).state(), 'no state');
const isMet = (when: CollectibleEntry['when'], options: FakeGameOptions) => {
    const state = stateOf(options);
    return when !== undefined && evaluate(when, state, createEvaluationContext(pack.catalogue, state)) === 'met';
};
const taken = (bit: number) => ({ bytes: { [0xd870 + (bit >> 3)]: 1 << (bit & 7) } });
const elsewhere = { room: CAVE, at: [9, 4] } as const;

describe('the lists of what there are many of', () => {
    it('SMETROID-41: there is one for each kind, opened by how many she has found', () => {
        expect(KINDS.map(k => [k.label, k.bits.length])).toEqual([
            ['Energy Tank', 14],
            ['Reserve Tank', 4],
            ['Missiles', 46],
            ['Super Missiles', 10],
            ['Power Bombs', 10],
        ]);
        for (const { id, counter } of KINDS)
            expect(findCounterChecklist(pack.catalogue, counter)?.id).toBe(id);
        for (const { title } of FOUND_LISTS) expect(title).toMatch(/Hidden ones aren’t counted/);
    });

    it('SMETROID-41: how many she has found is the save’s own marks, and a kind she has none of isn’t said', () => {
        /* two of missiles, one of them hidden; the Bombs, which are no such kind; one super missile */
        const { counters } = stateOf({ bytes: { [0xd870]: 0b1000_1100, [0xd871]: 0b0100_0000 } });
        expect(counters).toMatchObject({ missilesFound: 2, superMissilesFound: 1 });
        for (const id of ['energyTanksFound', 'reserveTanksFound', 'powerBombsFound'])
            expect(counters).not.toHaveProperty(id);
    });

    it('SMETROID-41: a row opens the pin, waits for the room, and ticks by the save', () => {
        const [first, ...rest] = lists['missile-packs'] ?? [];
        expect(rest).toEqual([]);
        expect(first).toMatchObject({ name: 'Missiles 1', locationId: 'crateria', pinId: `item3-r${FIRST.toString(16)}` });
        expect(first).not.toHaveProperty('when');
        expect(isMet(first?.revealWhen, elsewhere)).toBe(false);
        expect(isMet(first?.revealWhen, { room: FIRST, at: [10, 4] })).toBe(true);
        expect(isMet(first?.collectedBy, elsewhere)).toBe(false);
        /* being in the room is not having it, and having it is not being in the room */
        expect(isMet(first?.collectedBy, { room: FIRST, at: [10, 4] })).toBe(false);
        expect(isMet(first?.collectedBy, { ...elsewhere, ...taken(3) })).toBe(true);
    });

    it('SMETROID-41: one in an orb waits until she has it, in the room too, and says then where it was', () => {
        const [orb, ...rest] = lists['reserve-tanks'] ?? [];
        expect(rest).toEqual([]);
        expect(orb).toMatchObject({ name: 'Reserve Tank 1', locationId: 'ceres', where: 'It was in a Chozo orb.' });
        const inRoom = { area: 6, room: STATION, at: [2, 2] } as const;
        expect(isMet(orb?.revealWhen, inRoom)).toBe(false);
        expect(isMet(orb?.revealWhen, { ...inRoom, ...taken(22) })).toBe(true);
    });

    it('SMETROID-41: every row opens its own pin, and only a hidden one waits in a cell of its own', () => {
        const rows = Object.values(lists).flat();
        expect(rows.length).toBeGreaterThan(4);
        for (const { id, pinId, locationId, when } of rows) {
            const location = superMetroidExtractor()
                .buildAsset(locationId ?? '', [fileOf(fakeCartridge())])
                .find(o => o.kind === 'location');
            const pins = location?.kind === 'location' ? (location.location.map?.layers[0]?.landmarks ?? []) : [];
            const pin = need(pins.find(p => p.id === pinId), `no pin for ${id}`);
            expect([id, pin.cell?.startsWith('h')]).toEqual([id, when !== undefined]);
        }
    });

    it('SMETROID-15: a hidden one is in no list, and leaves no gap, before she has it', () => {
        const tanks = lists['energy-tanks'] ?? [];
        const hidden = tanks.filter(row => row.when !== undefined);
        expect(hidden.map(row => row.id)).toEqual(['item511']);
        expect(isMet(hidden[0]?.when, { room: FIRST, at: [10, 4] })).toBe(false);
        expect(isMet(hidden[0]?.when, taken(511))).toBe(true);
        expect(hidden[0]?.name).toBe('Energy Tank');
        expect(tanks.filter(row => row.when === undefined).map(row => row.name)).toEqual(['Energy Tank 1']);
    });
});
