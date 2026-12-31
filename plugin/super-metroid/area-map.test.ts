import {
    cellViewFor,
    cellWithheld,
    evaluate,
    parseMesh,
    type AssetOutput,
    type InputFile,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { OUTLINE } from './colours.js';
import { BOMB, CAVE, fakeCartridge, FAR_END, fileOf, FIRST, SOLID, STATION } from './cartridge.fixtures.js';
import { superMetroidExtractor } from './extractor.js';
import { PLACES } from './places.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const build = (id: string, file: InputFile = fileOf(fakeCartridge())): AssetOutput[] =>
    superMetroidExtractor().buildAsset(id, [file]);
const built = <K extends AssetOutput['kind']>(outputs: readonly AssetOutput[], kind: K) => {
    const found = outputs.find((o): o is Extract<AssetOutput, { kind: K }> => o.kind === kind);
    return need(found, `no ${kind}`);
};
const crateria = build('crateria');
const layer = need(built(crateria, 'location').location.map?.layers[0], 'no floor');
const cell = (room: number) => `r${room.toString(16)}`;
const pinsOf = (room: number) => `p${room.toString(16)}`;

/** the mesh as rectangles: the room, where it lies, and its part of the picture */
function pieces(outputs: readonly AssetOutput[]) {
    const mesh = parseMesh(built(outputs, 'mesh').data);
    const cells = need(mesh.triangleCells, 'no rooms named');
    const { vertices, indices } = mesh;
    const view = new DataView(vertices.buffer, vertices.byteOffset, vertices.byteLength);
    const corner = (n: number) => {
        const at = (indices ? need(indices[n], 'an index') : n) * 36;
        const f = (byte: number) => view.getFloat32(at + byte, true);
        return {
            world: [f(0), f(4), f(8)],
            uv: [f(12), f(16)],
            tile: [20, 22, 24, 26].map(byte => view.getUint16(at + byte, true)),
            colour: view.getUint32(at + 28, true),
        };
    };
    return Array.from({ length: mesh.opaqueCount / 6 }, (_, i) => ({
        cells: [cells[i * 2], cells[i * 2 + 1]],
        corners: Array.from({ length: 6 }, (__, n) => corner(i * 6 + n)),
    }));
}

describe('an area’s picture', () => {
    it('SMETROID-01: has every screen she can be in, where the game’s own map has it', () => {
        const at = pieces(crateria)
            .map(({ cells, corners }) => ({
                cell: cells[0],
                left: Math.min(...corners.map(c => c.world[0] ?? 0)) / 256,
                top: Math.min(...corners.map(c => -(c.world[2] ?? 0))) / 256,
                length: (corners[0]?.tile[2] ?? 0) / 256,
            }))
            .sort((a, b) => a.top - b.top || a.left - b.left);
        /* SMETROID-06: the lower right screen of the first room is nowhere to be */
        expect(at).toEqual([
            { cell: cell(CAVE), left: 9, top: 4, length: 1 },
            { cell: cell(FIRST), left: 10, top: 4, length: 2 },
            { cell: cell(FIRST), left: 10, top: 5, length: 1 },
        ]);
    });

    it('SMETROID-02: is a flat sheet, which the app draws in the game’s own pixels', () => {
        for (const { cells, corners } of pieces(crateria)) {
            expect(cells[0]).toBe(cells[1]);
            for (const { world, uv, tile, colour } of corners) {
                expect(world[1]).toBe(0);
                expect(colour).toBe(0xffffffff);
                expect(tile).toEqual(corners[0]?.tile);
                expect(uv.every(n => n === 0 || n === 1)).toBe(true);
            }
            const missing = [corners.slice(0, 3), corners.slice(3)].map(
                three => 6 - three.reduce((n, c) => n + (c.uv[0] ?? 0) + 2 * (c.uv[1] ?? 0), 0),
            );
            expect((missing[0] ?? 0) + (missing[1] ?? 0)).toBe(3);
        }
        expect(built(crateria, 'mesh')).toMatchObject({ id: 'crateria', atlas: 'crateria' });
        /* a picture of its own would be drawn in place of the sheet, smoothed */
        expect(crateria.filter(o => o.kind === 'image').map(o => o.purpose)).toEqual(['atlas']);
    });

    it('SMETROID-02: has each block in its own place and colours', () => {
        const picture = built(crateria, 'image');
        const strip = need(
            pieces(crateria).find(p => (p.corners[0]?.tile[2] ?? 0) === 512),
            'no strip of two screens',
        );
        const [left = 0, top = 0] = strip.corners[0]?.tile ?? [];
        const colourAt = (x: number, y: number) => {
            const at = ((top + y) * picture.width + left + x) * 4;
            return [...picture.pixels.subarray(at, at + 4)];
        };
        const [red, green] = [
            [255, 0, 0, 255],
            [0, 255, 0, 255],
        ];
        /* open at 4, 4; a wall at 0, 0; a bombable block at 5, 8, between open ones */
        expect(colourAt(4 * 16, 4 * 16)).toEqual(green);
        expect(colourAt(0, 0)).toEqual(red);
        expect([4 * 16 + 15, 5 * 16, 5 * 16 + 15, 6 * 16].map(x => colourAt(x, 8 * 16))).toEqual([
            green,
            red,
            red,
            green,
        ]);
        expect(colourAt(31 * 16, 4 * 16)).toEqual(red);
    });
});

describe('the outline', () => {
    const drawing = built(crateria, 'floorplan').drawing;
    const pathOf = (fill: string, nth = 0) =>
        drawing.layers.filter(l => l.fill === fill)[nth]?.paths.join('') ?? '';

    it('SMETROID-03: draws a slope as it slopes, turned as it is turned', () => {
        /* shape 0x12 rises a pixel a column; two units a block */
        const slopes = pathOf(OUTLINE.solid, 1);
        const [first, second] = slopes.split('Z');
        /* a triangle each, solid below its slope and then above it: four corners at most */
        expect(first).toMatch(/^M48 2[46]/);
        expect(second).toBe('M54 26L52 26L52 24L54 24');
        expect(slopes.match(/M/g)).toHaveLength(2);
    });

    it('SMETROID-03: marks spikes and doors, and tells nothing of what breaks', () => {
        expect(pathOf(OUTLINE.spikes)).toBe('M44 24h2v2h-2Z');
        expect(pathOf(OUTLINE.door)).toContain('M32 12h2v8h-2Z');
        expect(drawing.layers.map(l => l.fill)).toEqual([
            OUTLINE.solid,
            OUTLINE.air,
            OUTLINE.solid,
            OUTLINE.spikes,
            OUTLINE.door,
        ]);
        /* the same room with a plain wall for the block that breaks draws the same */
        const plain = fakeCartridge();
        let changed = 0;
        for (let i = 1; i < plain.length; i++)
            if (plain[i - 1] === 2 && plain[i] === ((BOMB << 4) | 1)) {
                plain[i] = (SOLID << 4) | 1;
                changed++;
            }
        expect(changed).toBe(1);
        expect(built(build('crateria', fileOf(plain)), 'floorplan').drawing).toEqual(drawing);
    });
});

describe('the pins', () => {
    const pins = layer.landmarks.filter(p => p.kind !== 'calibration');
    const pin = (label: string) =>
        need(
            pins.find(p => p.label === label),
            `no pin ${label}`,
        );
    const bit = (set: string, index: number, mask: number) => ({ bit: { set, index, mask } });
    /* a tick is of its own sign, in a room that is drawn */
    const ticked = (room: number, own: object) => ({ all: [layer.exploredWhen?.[cell(room)], own] });

    it('SMETROID-08: an item is where it lies, and ticks from its own bit', () => {
        expect(pin('Missiles')).toMatchObject({
            world: [10 * 256 + 4 * 16 + 8, 0, -(4 * 256 + 5 * 16 + 8)],
            category: 'ammo',
            collectedBy: ticked(FIRST, bit('itemsTaken', 0, 8)),
            cell: pinsOf(FIRST),
        });
        expect(pin('Morph Ball')).toMatchObject({
            category: 'items',
            collectedBy: ticked(FIRST, bit('itemsTaken', 1, 2)),
        });
        /* in a room as it was before Zebes awoke, and as it is after */
        expect(pins).toContainEqual(
            expect.objectContaining({ label: 'Energy Tank', cell: pinsOf(CAVE) }),
        );
        expect(pin('Super Missiles')).toMatchObject({ cell: pinsOf(CAVE) });
        /* once, though two states of the room have it */
        expect(pins.filter(p => p.label === 'Missiles')).toHaveLength(1);
    });

    it('SMETROID-14: an orb tells what it holds only on its card, once she has it', () => {
        const orb = pin('Chozo orb');
        /* neither its kind nor its picture does */
        expect(orb).toMatchObject({ category: 'items', holds: 'Holds: Charge Beam.' });
        expect(orb).not.toHaveProperty('holdsRevealWhen');
        const { holds, ...told } = orb;
        expect(holds).toContain('Charge');
        expect(JSON.stringify(told)).not.toContain('Charge');
    });

    it('SMETROID-15: an item in a block has a cell of its own, shut until she has it', () => {
        const hidden = pins.filter(p => p.cell?.startsWith('h'));
        expect(hidden).toEqual([
            expect.objectContaining({
                label: 'Energy Tank',
                category: 'tanks',
                cell: 'h511',
                collectedBy: ticked(FIRST, bit('itemsTaken', 63, 0x80)),
            }),
        ]);
        expect(layer.secretWhen?.h511).toEqual(ticked(FIRST, bit('itemsTaken', 63, 0x80)));
        /* the app draws, names and counts nothing in a shut cell but at Everything (its MAP-172) */
        const inRoom = need(new FakeGame({ room: FIRST, at: [10, 4] }).state(), 'no state');
        const drawn = (level: 'found' | 'left' | 'all') => {
            const view = cellViewFor(layer, inRoom, level);
            return pins.filter(p => !cellWithheld(view, p.cell)).map(p => p.cell);
        };
        expect(drawn('found')).not.toContain('h511');
        expect(drawn('left')).not.toContain('h511');
        expect(drawn('left')).toContain(pinsOf(FIRST));
        expect(drawn('all')).toContain('h511');
        const isShutWithItIn = (room: number, at: [number, number]) => {
            const bytes = { [0xd870 + 63]: 0x80 };
            const has = need(new FakeGame({ room, at, bytes }).state(), 'no state');
            return cellWithheld(cellViewFor(layer, has, 'left'), 'h511');
        };
        expect(isShutWithItIn(FIRST, [10, 4])).toBe(false);
        /* SMETROID-16: she has it, and its room isn't drawn */
        expect(isShutWithItIn(CAVE, [9, 4])).toBe(true);
    });

    it('SMETROID-09: a door says what opens it, in its colour, and goes once open for good', () => {
        expect(pin('Red door')).toMatchObject({
            world: [10 * 256 + 16 + 8, 0, -(4 * 256 + 6 * 16 + 32)],
            tint: 'red',
            hiddenWhen: bit('doorsOpened', 2, 2),
        });
        /* lying down, and with no bit; the one barred only in the flight at the end is not here */
        const grey = pins.filter(p => p.label === 'Grey door');
        expect(grey).toHaveLength(1);
        expect(grey[0]).toMatchObject({
            world: [10 * 256 + 12 * 16 + 32, 0, -(4 * 256 + 14 * 16 + 8)],
        });
        expect(grey[0]).toMatchObject({ tint: 'grey' });
        expect(grey[0]).not.toHaveProperty('hiddenWhen');
    });

    it('SMETROID-10: the stations are marked, and the map station ticks', () => {
        expect(pin('Map station').collectedBy).toEqual(
            ticked(FIRST, bit('mapStations', 0, 0xff)),
        );
        for (const label of ['Save station', 'Energy refill'])
            expect(pin(label)).not.toHaveProperty('collectedBy');
    });

    it('SMETROID-11: a way to another area opens its map; a door within the area is no pin', () => {
        expect(pins.filter(p => p.kind === 'exit')).toEqual([
            expect.objectContaining({ label: 'Lift', opensPlace: 'ceres', area: 'ceres' }),
        ]);
    });

    it('SMETROID-12: a boss is named in the room, and one who comes in from outside is in its middle', () => {
        expect(pin('Bomb Torizo')).toMatchObject({
            world: [10 * 256 + 100, 0, -(4 * 256 + 120)],
            collectedBy: ticked(FIRST, bit('bosses', 0, 4)),
        });
        expect(pin('Ridley').world).toEqual([9 * 256 + 128, 0, -(4 * 256 + 128)]);
    });

    it('SMETROID-12: how a boss is beaten is told once she has been in its room', () => {
        const [station] = built(build('ceres'), 'location').location.map?.layers ?? [];
        const boss = need(station?.landmarks.find(p => p.category === 'bosses'), 'no boss');
        expect(typeof boss.context).toBe('string');
        const isTold = (options: FakeGameOptions) =>
            evaluate(need(boss.contextRevealWhen, 'told at once'), need(new FakeGame(options).state(), 'no state'));
        expect(isTold({ area: 6, room: STATION, at: [2, 2] })).not.toBe('met');
        expect(isTold({ area: 6, room: FAR_END, at: [3, 2] })).toBe('met');
    });

    it('SMETROID-05: every room and pin waits until she has been in the room', () => {
        const explored = layer.exploredWhen ?? {};
        for (const room of [FIRST, CAVE])
            expect(layer.secretWhen?.[pinsOf(room)]).toEqual(explored[cell(room)]);
        /* a pin in a cell the layer doesn't know would show at once */
        for (const p of pins.filter(q => !q.goal)) {
            expect(Object.keys(layer.secretWhen ?? {})).toContain(p.cell);
            expect(Object.keys(explored)).toContain(p.cell);
            /* the room's condition is said once, not once a pin */
            expect(p.revealWhen).toEqual({ flag: 'been-in-0' });
        }
        expect([...layer.rooms].sort()).toEqual([FIRST, CAVE]);
    });
});

describe('a tick', () => {
    /* everything taken, beaten and given, as in the game's own demos */
    const all = Object.fromEntries(
        Array.from({ length: 0x100 }, (_, i) => [0xd820 + i, 0xff] as const),
    );
    const pins = layer.landmarks.filter(p => p.kind !== 'calibration' && !p.goal);
    /* the app draws a pin it holds found even in a cell it leaves out (its MAP-99) */
    const drawnIn = (room: number, at: [number, number], bytes: Record<number, number>) => {
        const state = need(new FakeGame({ room, at, bytes }).state(), 'no state');
        const view = cellViewFor(layer, state, 'left');
        const found = pins.filter(p => p.collectedBy && evaluate(p.collectedBy, state) === 'met');
        const drawn = pins.filter(p => found.includes(p) || !cellWithheld(view, p.cell));
        const roomsOf = (of: typeof pins) => new Set(of.map(p => p.id.split('-').at(-1)));
        return { found: roomsOf(found), drawn: roomsOf(drawn), labels: found.map(p => p.label) };
    };

    it('SMETROID-16: is on the Map only in a room that is drawn, whatever the save says', () => {
        const first = drawnIn(FIRST, [10, 4], all);
        expect(first.found).toEqual(new Set([cell(FIRST)]));
        expect(first.drawn).toEqual(new Set([cell(FIRST)]));
        expect(first.labels).toEqual(
            expect.arrayContaining(['Missiles', 'Chozo orb', 'Map station', 'Bomb Torizo']),
        );
        const cave = drawnIn(CAVE, [9, 4], all);
        expect(cave.drawn).toEqual(new Set([cell(CAVE)]));
        expect(cave.labels).toEqual(expect.arrayContaining(['Energy Tank', 'Ridley']));
    });
});

describe('the files taken', () => {
    const list = (file: InputFile) => superMetroidExtractor().listAssets([file], 'folder');

    it('SMETROID-07: another game, or another version, builds nothing and says why', () => {
        expect(list(fileOf(fakeCartridge())).assets.map(a => a.id)).toEqual([
            'item-pictures',
            'title',
            'lists',
            'enemies',
            'on-screen',
            ...PLACES.map(p => p.id),
        ]);
        for (const at of [0x7fc0, 0x7fde]) {
            const other = fakeCartridge();
            other[at] = 0x41;
            const { assets, notes } = list(fileOf(other));
            expect(assets).toEqual([]);
            expect(notes[0]).toContain('No Japan or US cartridge');
            expect(() => build('crateria', fileOf(other))).toThrow('no cartridge of Super Metroid');
        }
        expect(() => build('nowhere')).toThrow('no part called nowhere');
    });

    it('SMETROID-07: a file cut short stops the build, and draws no half of a map', () => {
        const short = fakeCartridge().slice(0, 0x208000);
        expect(() => build('crateria', fileOf(short))).toThrow();
    });
});
