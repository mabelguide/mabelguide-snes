import fs from 'node:fs';
import { isValidAssetOutput, type MapLayer } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf } from './cartridge.fixtures.js';
import { doorAt, DOORS } from './events.js';
import { secretOfManaExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { fieldsOf } from './ground.js';
import { Maps } from './maps.js';
import { pack } from './pack.js';
import { MOVES_WAYS, stretchesOf, walkedLayers, waysOf } from './ways.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SOM_ROM;
/* some 370 maps are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
const NO_LIST = 243;
const UNTOUCHED = (): number => 0;

describe.runIf(ROM)('the real cartridge', () => {
    it('MANA-05: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('MANA-07: the ground read is the ground walked: the doors come out on it', () => {
        const maps = new Maps(read());
        const walked = walkedLayers(maps);
        const solid: string[] = [];
        let count = 0;
        for (let i = 1; i < DOORS; i++) {
            const { map, x, y, layer } = doorAt(maps.rom, i);
            if (!partOf(map)) continue;
            expect(layer, `door ${i}`).toBe(walked.get(map));
            const ground = need(maps.layers(map, UNTOUCHED)[layer], `map ${map}`);
            if (x >= ground.across || y >= ground.down) continue;
            count++;
            const field = fieldsOf(maps, map, layer, ground)[y * ground.across + x];
            if (field?.kind === 'wall') solid.push(`${i}: ${map} ${x},${y}`);
        }
        /* a few come out where a piece of the story's is laid later */
        expect(count).toBeGreaterThan(600);
        expect(solid.length / count, solid.join('; ')).toBeLessThan(0.04);
    });

    it(
        'MANA-14: the maps whose ways the story moves are the ones listed, by those marks',
        () => {
            const maps = new Maps(read());
            const walked = walkedLayers(maps);
            const found = new Map<number, number[]>();
            for (const { map } of GAZETTEER.flatMap(p => p.parts)) {
                /* its list is of another kind: no mark of the story's is in it */
                if (map === NO_LIST) continue;
                const seen = (mark: number, value: number): string =>
                    waysOf(maps, map, walked.get(map) ?? 0, f => (f === mark ? value : 0))
                        .map(way => [way.to.join(), way.x, way.y].join(' '))
                        .sort()
                        .join('; ');
                const first = seen(-1, 0);
                const marks = new Set(maps.list(map).map(l => l.flag));
                const moving = [...marks].filter(mark =>
                    stretchesOf(maps, map, mark).some(({ least }) => seen(mark, least) !== first),
                );
                if (moving.length > 0)
                    found.set(
                        map,
                        moving.sort((a, b) => a - b),
                    );
            }
            expect(found).toEqual(MOVES_WAYS);
        },
        ALL_MS,
    );

    it(
        'MANA-01, MANA-10, MANA-13: every place is built, and each way out leads to one that is',
        () => {
            const file = fileOf(read());
            const extractor = secretOfManaExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            const floors = new Map<string, readonly MapLayer[]>();
            for (const { id } of assets)
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), id).toBe(true);
                    if (output.kind === 'location')
                        floors.set(id, output.location.map?.layers ?? []);
                }
            const all = [...floors.values()].flat();
            expect(all).toHaveLength(GAZETTEER.flatMap(p => p.parts).length + 1);
            const pins = all.flatMap(l => l.landmarks.filter(p => p.kind === 'exit'));
            expect(pins.length).toBeGreaterThan(900);
            expect(pins.flatMap(p => p.opensPlace ?? []).filter(id => !floors.has(id))).toEqual([]);
            /* one goes on without a name only where the story picks between two places */
            expect(pins.filter(p => p.label === 'A way on').length).toBeLessThan(3);
            /* and says only that it leads back where a room is entered from several */
            const back = (id: string) =>
                (floors.get(id) ?? []).flatMap(l =>
                    l.landmarks.filter(p => p.label === 'Back the way you came'),
                );
            expect(back('potos')).toEqual([]);
            expect(
                all.flatMap(l => l.landmarks).filter(p => p.label === 'Back the way you came')
                    .length,
            ).toBeLessThan(30);
            const world = need(floors.get('world')?.[0], 'no world');
            expect(world.landmarks.filter(p => p.kind === 'exit').length).toBe(30);

            /* MANA-53: every mark a step or a mission speaks of is on the map it names */
            const { walkthrough, missions } = pack.catalogue;
            const spoken = [
                ...(walkthrough?.chapters ?? [])
                    .flatMap(c => c.steps)
                    .map(s => [s.locationId, s.pinId] as const),
                ...missions.flatMap(m => (m.pins ?? []).map(p => [p.locationId, p.pinId] as const)),
            ];
            const lost = spoken.filter(([place, pin]) => {
                const there = need(floors.get(place ?? ''), `no place ${place}`);
                return pin !== undefined && !there.some(l => l.landmarks.some(p => p.id === pin));
            });
            expect(lost).toEqual([]);
            const of = (category: string) =>
                all.flatMap(l => l.landmarks.filter(p => p.category === category));
            expect([of('chests'), of('orbs'), of('people')].map(p => p.length)).toEqual([
                12, 21, 3,
            ]);
            expect(new Set(of('seeds').map(p => p.id)).size).toBe(8);
            /* nothing in a chest is without its name */
            expect(of('chests').filter(p => !p.holds || p.holds.includes('Thing'))).toEqual([]);
        },
        ALL_MS,
    );
});
