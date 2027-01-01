import fs from 'node:fs';
import { need } from '../console/need.js';
import { describe, expect, it } from 'vitest';
import { fileOf } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { kindOf } from './map.js';
import { PALACES } from './palaces.js';
import { WORLDS } from './places.js';
import { BOSSES, LAST_BOSS } from './bosses.js';
import { HEART_PIECE_ROWS, HEART_PIECES } from './heart-pieces.js';
import { Machine } from '../console/machine.js';
import { MISSIONS } from './missions.js';
import { thingsIn, thingsOf } from './overworld.js';
import { loadRoom } from './palace-rooms.js';
import { FakeGame } from './running.fixtures.js';
import { beingsOf } from './palace-things.js';
import { REFERENCE } from './manual.js';
import { ROM as TABLES } from './addresses.js';
import { SPOTS, spotPin, spotPlace } from './spots.js';
import { worldDoorsOf } from './world-doors.js';
import { evaluate, type MapLandmark } from '@mabelguide/sdk';
import { stepPin, STEPS } from './walkthrough.js';
import { areasOf, blankWorld, drawArea, loadArea } from './overworld.js';
import { DARK, WORLD_PX } from './overworld-size.js';

/* Both worlds from your own US cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.ALTTP_ROM;
/* 80 areas are loaded and drawn: no time budget is under test */
const WORLDS_MS = 300_000;

describe.runIf(ROM)('the real cartridge', () => {
    const file = () => fileOf(fs.readFileSync(need(ROM, 'no cartridge')), 'game.sfc');

    it.each([0, DARK] as const)(
        'ALTTP-01, ALTTP-02: every area of world %i is loaded, and is a place to walk in',
        world => {
            const input = file();
            const rom = input.read(input.size % 1024, input.size);
            const areas = areasOf(rom, world);
            const covered = areas.reduce((n, a) => n + a.sizePx ** 2, 0);
            expect(covered).toBe(WORLD_PX ** 2);
            for (const area of areas) {
                const drawn = blankWorld();
                drawArea(loadArea(rom, area.index), area, drawn);
                const colours = new Set<number>();
                const kinds = new Set<string>();
                for (let i = 0; i < drawn.ground.length; i += 1) {
                    const [x, y] = [(i % 512) * 8, Math.floor(i / 512) * 8];
                    const inside =
                        x >= area.left &&
                        x < area.left + area.sizePx &&
                        y >= area.top &&
                        y < area.top + area.sizePx;
                    if (!inside) continue;
                    kinds.add(kindOf(drawn.ground[i] ?? 0));
                    const at = (y * WORLD_PX + x) * 4;
                    const [r = 0, g = 0, b = 0] = drawn.picture.pixels.subarray(at, at + 3);
                    colours.add((r << 16) | (g << 8) | b);
                }
                expect(colours.size, `area ${area.index}`).toBeGreaterThan(4);
                expect([...kinds], `area ${area.index}`).toEqual(
                    expect.arrayContaining(['ground', 'solid']),
                );
            }
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-04: each world has heart pieces to pin',
        () => {
            const extractor = linkToThePastExtractor();
            const input = file();
            for (const id of ['light-world', 'dark-world']) {
                const place = extractor.buildAsset(id, [input]).find(o => o.kind === 'location');
                const pins = place?.location.map?.layers[0]?.landmarks ?? [];
                expect(pins.filter(p => p.kind === 'poi').length).toBeGreaterThan(0);
            }
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-52: every step with a place has one pin there, on every floor that shows it',
        () => {
            const input = [file()];
            const extractor = linkToThePastExtractor();
            for (const { id: place } of [...WORLDS, ...PALACES]) {
                const built = extractor.buildAsset(place, input).find(o => o.kind === 'location');
                const layers = built?.location.map?.layers ?? [];
                for (const step of STEPS.filter(s => s.place === place && s.spot)) {
                    const goals = layers.map(
                        l => l.landmarks.filter(p => p.id === stepPin(step.id)).length,
                    );
                    expect(Math.max(...goals), step.id).toBe(1);
                    const names = layers.filter((_, i) => goals[i] === 1).map(l => l.name);
                    expect(new Set(names).size, step.id).toBe(1);
                }
            }
        },
        WORLDS_MS,
    );

    /* every pin of every map, by its place and its id */
    const everyPin = () => {
        const input = [file()];
        const extractor = linkToThePastExtractor();
        return new Map(
            [...WORLDS, ...PALACES].flatMap(({ id }) => {
                const built = extractor.buildAsset(id, input).find(o => o.kind === 'location');
                const pins = built?.location.map?.layers.flatMap(l => l.landmarks) ?? [];
                return pins.map(pin => [`${id} ${pin.id}`, pin] as const);
            }),
        );
    };

    it(
        'ALTTP-62, ALTTP-70, ALTTP-72, ALTTP-75: whatever opens the Map opens it on a mark that is there',
        () => {
            const pins = everyPin();
            const has = (place = '', pin = '') => pins.has(`${place} ${pin}`);
            const missing = [
                ...SPOTS.filter(s => !has(spotPlace(s), spotPin(s.id))).map(s => s.id),
                ...HEART_PIECE_ROWS.filter(r => !has(r.locationId, r.pinId)).map(r => r.id),
                ...REFERENCE.flatMap(r => r.entries)
                    .filter(e => e.pinId && !has(e.locationId, e.pinId))
                    .map(e => e.id),
                ...MISSIONS.filter(m => m.pins?.some(p => !has(p.locationId, p.pinId))).map(m => m.id),
            ];
            expect(missing).toEqual([]);
            /* and the mark ticks when its row does: a way in with one piece behind it has the same bit */
            const alone = HEART_PIECE_ROWS.map(r => [r, pins.get(`${r.locationId} ${r.pinId}`)] as const).filter(
                ([, pin]) => pin?.category === 'heart_pieces' || pin?.label === 'Inside: a heart piece',
            );
            expect(alone.length).toBeGreaterThan(14);
            for (const [row, pin] of alone)
                expect(JSON.stringify(pin?.collectedBy), row.id).toContain(JSON.stringify(row.collectedBy));
            /* every heart piece the cartridge has a mark for is in the list */
            const listed = new Set(HEART_PIECE_ROWS.map(r => `${r.locationId} ${r.pinId}`));
            const marked = [...pins].filter(
                ([, p]) => p.category === 'heart_pieces' || (p.category === 'indoors' && /heart piece/.test(p.label)),
            );
            expect(marked.map(([key]) => key).filter(key => !listed.has(key))).toEqual([]);
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-84: a step’s mark over a boss says how that boss is beaten, for every one of them',
        () => {
            const pins = [...everyPin()];
            const isBoss = (key: string) => / boss-/.test(key);
            const silent: string[] = [];
            let covered = 0;
            for (const [key, { label, world }] of pins.filter(([k]) => isBoss(k))) {
                const [place = ''] = key.split(' ');
                const over = pins.filter(
                    ([k, p]) => k.startsWith(`${place} step-`) && String(p.world) === String(world),
                );
                covered += over.length;
                const how = BOSSES.find(b => b.name === label)?.how;
                silent.push(...over.filter(([, p]) => p.context !== how).map(([k]) => k));
            }
            expect(silent).toEqual([]);
            /* the twelve masters, the wizard among them, and the last fight */
            expect(covered).toBe(STEPS.filter(s => s.spot && 'boss' in s.spot).length + 1);
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-78: each heart piece lies in the part of the world its name says',
        () => {
            const pins = everyPin();
            /* the corners of each part, west, north, east and south, in screens of the world's 8 by 8 */
            const PARTS = {
                den: [0, 0, 2, 2],
                well: [0, 3, 1, 4],
                hideout: [0, 3, 2, 5],
                race: [0, 5, 1, 6],
                dam: [3, 7, 4, 8],
                rocks: [3, 2, 3.5, 3],
                'desert-cave': [0, 6, 2, 8],
                'desert-ledge': [0, 7, 0.25, 7.5],
                waterfall: [7, 1, 8, 2],
                'twin-rock-cave': [3, 0, 5, 1],
                'twin-rock': [3, 0, 5, 1],
                tree: [2, 0, 3, 1],
                lake: [5, 6, 7, 8],
                'cliff-cave': [2, 6, 3, 7],
                graveyard: [4, 2, 5, 2.5],
                ridge: [1, 6, 2, 6.5],
                peak: [5, 0, 7, 2],
                balcony: [5, 0, 7, 2],
                pyramid: [3.75, 3, 5, 5],
                bumper: [2, 1, 3, 2],
                stakes: [2, 4, 3, 5],
                swamp: [0, 6, 0.5, 7],
                digging: [0, 5, 1, 6],
                chests: [0, 3, 2, 5],
            } as const;
            const parts = new Map<string, readonly number[]>(Object.entries(PARTS));
            const astray = HEART_PIECE_ROWS.flatMap(({ id, locationId, pinId }) => {
                const [x, , z] = need(pins.get(`${locationId} ${pinId}`), id).world;
                const [column, row] = [x / 512, -z / 512];
                const [west = 0, north = 0, east = 0, south = 0] = need(parts.get(id), id);
                const isThere = column >= west && column < east && row >= north && row < south;
                return isThere ? [] : [`${id} at ${column}, ${row}`];
            });
            expect(astray).toEqual([]);
        },
        WORLDS_MS,
    );

    it('ALTTP-04: the piece by the Zoras’ waterfall, which is on neither map, is marked where the way there leaves', () => {
        const input = file();
        const rom = input.read(input.size % 1024, input.size);
        const place = linkToThePastExtractor()
            .buildAsset('light-world', [input])
            .find(o => o.kind === 'location');
        const pins = place?.location.map?.layers[0]?.landmarks ?? [];
        const far = pins.find(p => p.id === 'heart_piece_129');
        expect(far?.world).toEqual(pins.find(p => p.id === stepPin('flippers'))?.world);
        expect(far?.collectedBy).toEqual({ bit: { set: 'areas', index: 0x81, mask: 0x40 } });
        /* none of the areas a world is made of has it, which is why it was missed */
        const machine = new Machine(rom);
        expect(areasOf(rom, 0).some(a => a.index === 0x81)).toBe(false);
        const [table] = TABLES.areaThings;
        expect(thingsOf(machine, need(table, 'no table'), 0x81).some(t => t.kind === 0xeb)).toBe(true);
    });

    it('ALTTP-73: each being stands where the pack says, in that quarter of that room', () => {
        const input = file();
        const rom = input.read(input.size % 1024, input.size);
        const machine = new Machine(rom);
        const areas = [...areasOf(rom, 0), ...areasOf(rom, DARK)];
        for (const { id, at } of SPOTS) {
            if ('tile' in at) continue;
            if ('area' in at) {
                const area = need(
                    areas.find(a => a.index === at.area),
                    id,
                );
                expect(thingsIn(machine, area).map(t => t.kind), id).toContain(at.kind);
                continue;
            }
            const quarters = beingsOf(machine, at.room, new Set([at.kind])).map(
                b => (b.y >= 256 ? 2 : 0) + (b.x >= 256 ? 1 : 0),
            );
            expect(quarters, id).toContain(at.quarter);
        }
    });

    /* what the save has of a room as he comes in by a way from the open: the game's own sum over its view */
    const PARTS_SEEN = [8, 4, 2, 1, 12, 12, 3, 3, 10, 5, 10, 5, 15, 15, 15, 15];
    const VIEW = { wideX: 0xa6, wideY: 0xa7, right: 0xa9, low: 0xaa };
    const seenFrom = (rom: Uint8Array, room: number, entrance: number): number => {
        const { wram } = loadRoom(rom, room, entrance);
        const at = (offset: number) => wram[offset] ?? 0;
        const view = (at(VIEW.wideY) << 2) + (at(VIEW.wideX) << 1) + at(VIEW.low) + at(VIEW.right);
        return need(PARTS_SEEN[view], 'no such view');
    };
    const everyDoor = (rom: Uint8Array) =>
        WORLDS.flatMap(({ id, world }) =>
            worldDoorsOf(new Machine(rom), areasOf(rom, world)).map(door => ({ id, door })),
        );
    const isRight = (x: number) => x % 512 >= 256;
    /* the well in Kakariko: a hole into it and a way out of it, both of one cave */
    const ONE_CAVE = new Set([0x2f]);
    /* a wall to bomb first, and three the save can't tell from the cave beside them */
    const NOT_ON_ENTRY = new Set(['graveyard', 'cliff-cave', 'balcony', 'chests']);

    it('ALTTP-73: a door leads to the half of its room whose being it is marked with', () => {
        const input = file();
        const rom = input.read(input.size % 1024, input.size);
        const doors = everyDoor(rom);
        const astray = SPOTS.flatMap(({ id, at }) => {
            if (!('door' in at)) return [];
            const ways = doors.filter(d => d.door.into.room === at.room).map(d => d.door);
            const own = ways.filter(d => d.entrance === at.door).map(d => isRight(d.into.x));
            /* a room that is two houses has a way into each half */
            const isTwo = new Set(ways.map(d => isRight(d.into.x))).size > 1;
            return isTwo && !own.includes(at.quarter % 2 === 1) ? [id] : [];
        });
        expect(astray).toEqual([]);
    });

    it('ALTTP-71: a heart piece is named by its own way in, and not by the cave beside it', () => {
        const input = file();
        const rom = input.read(input.size % 1024, input.size);
        const doors = everyDoor(rom);
        let looked = 0;
        for (const [i, { id, kept, pin, world }] of HEART_PIECES.entries()) {
            if (!('room' in kept)) continue;
            const ways = doors.filter(d => d.door.into.room === kept.room);
            const ownPlace = world === 'light' ? 'light-world' : 'dark-world';
            const own = ways.find(d => d.id === ownPlace && pin === `indoors_${d.door.entrance}`);
            if (!own) continue;
            const isNamedBy = (entrance: number) => {
                const rooms = { [kept.room]: seenFrom(rom, kept.room, entrance) };
                const state = need(new FakeGame({ rooms }).state(), 'no state');
                return evaluate(need(HEART_PIECE_ROWS[i]?.revealWhen, id), state) === 'met';
            };
            expect(isNamedBy(own.door.entrance), `${id} by its own`).toBe(!NOT_ON_ENTRY.has(id));
            if (ONE_CAVE.has(kept.room)) continue;
            const beside = ways.filter(d => isRight(d.door.into.x) !== isRight(own.door.into.x));
            for (const { door } of beside) {
                expect(isNamedBy(door.entrance), `${id} by ${door.entrance}`).toBe(false);
                looked++;
            }
        }
        expect(looked).toBeGreaterThan(6);
    });

    it('ALTTP-73: the ways to the corners off the maps have the numbers that tell two of them apart', () => {
        const input = file();
        const rom = input.read(input.size % 1024, input.size);
        /* the game's list: the tile each path is made of, and then its area, its heading and its number */
        const words = (...list: number[]) => list.flatMap(word => [word & 0xff, word >> 8]);
        const tiles = words(0x105, 0x1e4, 0xad, 0xb9);
        const at = rom.findIndex((_, i) => tiles.every((byte, n) => rom[i + n] === byte));
        const list = [...rom.subarray(at, at + 40)].join();
        expect(list).toContain(words(0x180, 0x181, 0x182, 0x189).join());
    });

    it(
        'ALTTP-80: each fight has one mark, in the room the pack says',
        () => {
            const pins = everyPin();
            const fights = [...pins].filter(([, p]) => p.category === 'bosses');
            expect(fights.map(([, p]) => p.label).sort()).toEqual(BOSSES.map(b => b.name).sort());
            for (const [key, pin] of fights) {
                const boss = need(
                    BOSSES.find(b => b.name === pin.label),
                    key,
                );
                if (boss.name !== LAST_BOSS) expect(key).toMatch(new RegExp(`boss-${boss.room}$`));
            }
        },
        WORLDS_MS,
    );

    it(
        'ALTTP-43: four in five of the ways in from the open are marked, by what is behind them',
        () => {
            const input = file();
            const rom = input.read(input.size % 1024, input.size);
            const pins = everyPin();
            const [marked, all] = [new Set<string>(), new Set<string>()];
            for (const { id, world } of WORLDS)
                for (const { x, y } of worldDoorsOf(new Machine(rom), areasOf(rom, world))) {
                    const spot = `${id} ${x},${y}`;
                    all.add(spot);
                    const isHere = ([key, { goal, world: at }]: [string, MapLandmark]) =>
                        !goal && key.startsWith(`${id} `) && at[0] === x && at[2] === -y;
                    if ([...pins].some(isHere)) marked.add(spot);
                }
            expect(all.size).toBeGreaterThan(130);
            expect(marked.size / all.size).toBeGreaterThan(0.8);
        },
        WORLDS_MS,
    );
});
