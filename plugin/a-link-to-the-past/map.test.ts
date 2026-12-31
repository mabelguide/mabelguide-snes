import {
    createEvaluationContext,
    evaluate,
    LocalManifestSchema,
    type Condition,
    type GameState,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BIG_AREA, fakeCartridge, fileOf, HEART, HEART_AREA, WALL } from './cartridge.fixtures.js';
import { OUTLINE } from './colours.js';
import { linkToThePastExtractor } from './extractor.js';
import { kindOf } from './map.js';
import { areasOf } from './overworld.js';
import { SCREEN_PX, WORLD_PX } from './overworld-size.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';

const rom = fakeCartridge();
const inputs = [fileOf(rom)];
const built = (id: string) => {
    const outputs = linkToThePastExtractor().buildAsset(id, inputs);
    const find = <K extends (typeof outputs)[number]['kind']>(kind: K) => {
        const found = outputs.find(o => o.kind === kind);
        if (found?.kind !== kind) throw new Error(`no ${kind}`);
        return found as Extract<(typeof outputs)[number], { kind: K }>;
    };
    return { plan: find('floorplan'), place: find('location').location, picture: find('image') };
};
const light = built('light-world');
const dark = built('dark-world');
const layerOf = ({ place }: typeof light) => need(place.map?.layers[0], 'the place has no floor');

const holds = (condition: Condition, state: GameState) =>
    evaluate(condition, state, createEvaluationContext(pack.catalogue, state));

describe('the two worlds', () => {
    it('ALTTP-01: draws each area where it is in its world, a pixel to a pixel', () => {
        const { width, height, pixels } = light.picture;
        expect([width, height]).toEqual([WORLD_PX, WORLD_PX]);
        const colourAt = (x: number, y: number) => {
            const i = (y * width + x) * 4;
            return [...pixels.subarray(i, i + 4)];
        };
        const RED = [255, 0, 0, 255];
        for (const { left, top } of areasOf(rom, 0)) {
            expect(colourAt(left, top)).toEqual(RED);
            expect(colourAt(left + 7, top)).toEqual(RED);
            expect(colourAt(left + 8, top)).toEqual([0, 0, 0, 255]);
            expect(colourAt(left, top + 1)).toEqual([0, 0, 0, 255]);
        }
        expect(dark.picture.pixels.length).toBe(pixels.length);
    });

    it('ALTTP-01: takes an area of four screens as one', () => {
        const areas = areasOf(rom, 0);
        expect(areas).toHaveLength(64 - 3);
        expect(areas.find(a => a.index === BIG_AREA)).toEqual({
            index: BIG_AREA,
            left: SCREEN_PX,
            top: SCREEN_PX,
            sizePx: SCREEN_PX * 2,
        });
    });

    it('ALTTP-02: outlines what each tile is to the player', () => {
        expect(kindOf(WALL)).toBe('solid');
        expect([0x00, 0x08, 0x09, 0x20, 0x28, 0x50, 0x48].map(kindOf)).toEqual([
            'ground',
            'water',
            'shallow',
            'hole',
            'ledge',
            'lift',
            'ground',
        ]);
        const walls = light.plan.drawing.layers.find(l => l.fill === OUTLINE.solid);
        /* the wall is one tile, two units a side, in each area's corner */
        expect(walls?.paths[0]).toContain('M0 0h2v2h-2Z');
        expect(walls?.paths[0]).toContain('M128 0h2v2h-2Z');
        expect(walls?.paths[0]?.match(/M/g)).toHaveLength(areasOf(rom, 0).length);
    });

    it('ALTTP-03: puts Link on the picture where he stands in his world', () => {
        const { affine } = layerOf(light);
        const { position } = need(new FakeGame({ x: 1000, y: 2000 }).state(), 'no state');
        const { x, z } = need(position, 'no position');
        const [a, b, c, d, e, f] = affine;
        const { width } = light.plan.drawing;
        const onPicture = [a * x + b * z + c, d * x + e * z + f].map(n => (n * WORLD_PX) / width);
        /* his feet, in the picture's own pixels */
        expect(onPicture).toEqual([1008, 2016]);
    });

    it('ALTTP-04: pins a heart piece where it lies, and ticks it once the save has it', () => {
        const pins = layerOf(light).landmarks.filter(l => l.category === 'heart_pieces');
        expect(pins).toHaveLength(1);
        const pin = need(pins[0], 'no pin');
        expect(pin.world).toEqual([
            HEART_AREA * SCREEN_PX + HEART.column * 16 + 8,
            0,
            -(HEART.row * 16 + 8),
        ]);
        const taken = (areas: Record<number, number>) => {
            const state = need(new FakeGame({ areas }).state(), 'no state');
            return holds(need(pin.collectedBy, 'no condition'), state);
        };
        expect(taken({})).toBe('unmet');
        /* another bit of its area, and the same bit of another */
        expect(taken({ [HEART_AREA]: 0x20, 4: 0x40 })).toBe('unmet');
        expect(taken({ [HEART_AREA]: 0x40 })).toBe('met');
    });

    it('ALTTP-22: names the dark world only once it is reached, and never in what a build makes', () => {
        const { assets } = linkToThePastExtractor().listAssets(inputs, 'folder');
        expect(assets.map(a => a.label).join()).not.toMatch(/dark|light/i);
        expect(light.place.reachedWhen).toBeUndefined();
        const reached = (game: FakeGame) =>
            holds(need(dark.place.reachedWhen, 'no condition'), need(game.state(), 'no state'));
        expect(reached(new FakeGame())).toBe('unmet');
        expect(reached(new FakeGame({ save: { 0x3ca: 0x40 } }))).toBe('met');
        expect(reached(new FakeGame({ save: { 0x3c5: 3 } }))).toBe('met');
    });

    it('makes places the app takes', () => {
        const locations = { 'light-world': light.place, 'dark-world': dark.place };
        expect(LocalManifestSchema.safeParse({ schemaVersion: 1, locations }).success).toBe(true);
    });
});

it('ALTTP-06: builds nothing from another cartridge, and says so', () => {
    const other = fakeCartridge();
    other[0x7fde] = 0;
    const list = linkToThePastExtractor().listAssets(
        [fileOf(other), fileOf(new Uint8Array(9))],
        'folder',
    );
    expect(list.assets).toEqual([]);
    expect(list.notes.join()).toMatch('No US cartridge');
    expect(() => linkToThePastExtractor().buildAsset('light-world', [fileOf(other)])).toThrow(
        'no US cartridge',
    );
    expect(() => linkToThePastExtractor().buildAsset('nowhere', inputs)).toThrow('nowhere');
});
