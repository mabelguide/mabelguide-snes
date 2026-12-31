import fs from 'node:fs';
import { parseMesh, type MapLandmark } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf } from './cartridge.fixtures.js';
import { superMetroidExtractor } from './extractor.js';
import { JU_BUILD } from './game-id.js';
import { BOSSES } from './addresses.js';
import { BEAM_ENTRIES, WORN_ENTRIES } from './item-notes.js';
import { ITEMS as ITEMS_LIST } from './items.js';
import { PLACES } from './places.js';
import { POWER_BOMBS_AT, stepPin, STEPS, SUPER_MISSILES_AT } from './walkthrough.js';

/* Every area from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SUPER_METROID_ROM;
/* 261 rooms are drawn: no time budget is under test */
const AREAS_MS = 300_000;
/* the most rectangles the app draws as a flat sheet (MAP-598) */
const MOST_PIECES = 400;
/* the game's own ending gives a percentage: one for each item */
const ITEMS = 100;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0x7fc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0x7fdb;
const CHECKSUM_AT = 0x7fde;

describe.runIf(ROM)('the real cartridge', () => {
    it('SMETROID-26: is called what the core calls it, by its own header', () => {
        const file = fs.readFileSync(need(ROM, 'no cartridge'));
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(JU_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it(
        'SMETROID-01, SMETROID-02, SMETROID-08, SMETROID-16, SMETROID-36, SMETROID-38, SMETROID-40: every area is drawn as a sheet, with each item pinned once',
        () => {
            const file = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
            const extractor = superMetroidExtractor();
            const pinned: { place: string; pin: MapLandmark }[] = [];
            for (const { id } of PLACES) {
                const outputs = extractor.buildAsset(id, [file]);
                for (const output of outputs) {
                    if (output.kind === 'mesh')
                        expect(parseMesh(output.data).opaqueCount / 6).toBeLessThan(MOST_PIECES);
                    if (output.kind !== 'location') continue;
                    const [layer] = output.location.map?.layers ?? [];
                    pinned.push(...(layer?.landmarks ?? []).map(pin => ({ place: id, pin })));
                    for (const { id: pin, collectedBy } of layer?.landmarks ?? [])
                        if (collectedBy)
                            expect(collectedBy, pin).toMatchObject({
                                all: [layer?.exploredWhen?.[need(pin.split('-').at(-1), pin)], {}],
                            });
                }
            }
            const pins = pinned.map(p => p.pin);
            const items = pins.filter(p => ['items', 'tanks', 'ammo'].includes(p.category ?? ''));
            expect(items).toHaveLength(ITEMS);
            expect(new Set(items.map(p => JSON.stringify(p.collectedBy))).size).toBe(ITEMS);
            /* a step with no place in the cartridge would point nowhere */
            expect(pins.flatMap(p => (p.goal ? [p.id] : [])).sort()).toEqual(
                STEPS.map(s => stepPin(s.id)).sort(),
            );
            const bitsOf = (label: string) =>
                items
                    .filter(p => p.label === label || p.holds === `Holds: ${label}.`)
                    .map(p => Number(/^item(\d+)-/.exec(p.id)?.[1]))
                    .sort((a, b) => a - b);
            expect(bitsOf('Super Missiles')).toEqual(SUPER_MISSILES_AT);
            expect(bitsOf('Power Bombs')).toEqual(POWER_BOMBS_AT);
            /* what each suit, beam and other thing opens on the Map is where that very thing lies */
            const gear = [...WORN_ENTRIES, ...BEAM_ENTRIES];
            expect(gear).toHaveLength(ITEMS_LIST.length);
            for (const { title, pinId, locationId } of gear) {
                const it = pinned.find(p => p.pin.id === pinId);
                expect([title, it?.place]).toEqual([title, locationId]);
                expect([it?.pin.label, it?.pin.holds]).toEqual(
                    it?.pin.holds ? ['Chozo orb', `Holds: ${title}.`] : [title, undefined],
                );
            }
            /* how each boss is beaten is told once she has been in its room, and not before */
            const bosses = pins.filter(p => p.category === 'bosses');
            expect(bosses).toHaveLength(BOSSES.length);
            for (const { label, context, contextRevealWhen, collectedBy } of bosses) {
                expect([label, typeof context]).toEqual([label, 'string']);
                expect(collectedBy, label).toMatchObject({ all: [contextRevealWhen, {}] });
            }
            /* both ways between two areas are marked, or neither */
            const areas = new Set(pins.filter(p => p.kind === 'exit').map(p => p.opensPlace));
            expect([...areas].sort()).toEqual(
                PLACES.map(p => p.id).filter(id => id !== 'ceres').sort(),
            );
        },
        AREAS_MS,
    );
});
