import { createEvaluationContext, evaluate, type Condition } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fakeCartridge, fileOf, MERCHANT } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { ITEMS } from './items.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';
import { metWhen, SPOTS, spotOf, spotPin } from './spots.js';

const BLOCK_PX = 16;
const isMet = (condition: Condition | undefined, options: FakeGameOptions) => {
    const state = need(new FakeGame(options).state(), 'no state');
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(condition, 'no condition'), state, context) === 'met';
};

describe('people, shops and finds', () => {
    it('ALTTP-72: one is marked where the cartridge stands it, with what it is for', () => {
        const input = [fileOf(fakeCartridge())];
        const light = linkToThePastExtractor()
            .buildAsset('light-world', input)
            .flatMap(o => (o.kind === 'location' ? [o.location] : []))[0];
        const pins = light?.map?.layers[0]?.landmarks ?? [];
        const pin = need(
            pins.find(p => p.id === spotPin('merchant')),
            'no merchant',
        );
        const { area, column, row } = MERCHANT;
        expect(pin.world).toEqual([
            (area % 8) * 512 + column * BLOCK_PX + BLOCK_PX / 2,
            0,
            -(Math.floor(area / 8) * 512 + row * BLOCK_PX + BLOCK_PX / 2),
        ]);
        expect(pin).toMatchObject({ category: 'people', context: spotOf('merchant').text });
        /* and is named as spots.ts says: the next test has when that is */
        expect(pin.revealWhen).toEqual(metWhen(spotOf('merchant')));
        /* nobody the cartridge doesn't have is marked */
        expect(pins.filter(p => p.id.startsWith('spot_')).map(p => p.id)).toEqual([pin.id]);
    });

    it('ALTTP-73: none is named before he has met it', () => {
        for (const spot of SPOTS) expect(isMet(metWhen(spot), {}), spot.id).toBe(false);
    });

    it('ALTTP-73: one under a roof is named once he has been in its part of the room', () => {
        const indoors = SPOTS.flatMap(s => ('door' in s.at ? [{ spot: s, at: s.at }] : []));
        expect(indoors.length).toBeGreaterThan(30);
        for (const { spot, at } of indoors) {
            const seen = 8 >> at.quarter;
            expect(isMet(metWhen(spot), { rooms: { [at.room]: seen } }), spot.id).toBe(true);
            expect(isMet(metWhen(spot), { rooms: { [at.room]: 0xf & ~seen } }), spot.id).toBe(false);
        }
    });

    it('ALTTP-73: one in the open is named while he is near it, and for good by what it gave', () => {
        const near = (id: string, area: number) => isMet(metWhen(spotOf(id)), { area });
        expect(near('merchant', 0x18)).toBe(true);
        expect(near('merchant', 0x19)).toBe(false);
        expect(near('zora-king', 0x81)).toBe(true);
        /* the edge of the map is not yet where he is */
        expect(near('zora-king', 0x0f)).toBe(false);
        /* two corners are one area: the game's number for the way there says which */
        const came = (id: string, room: number) => isMet(metWhen(spotOf(id)), { area: 0x80, room });
        expect([came('sword-grove', 0x180), came('camper', 0x180)]).toEqual([true, false]);
        expect([came('sword-grove', 0x181), came('camper', 0x181)]).toEqual([false, true]);
        /* on the maps that place keeps the room he left */
        expect(isMet(metWhen(spotOf('camper')), { area: 0x2d, room: 0x181 })).toBe(false);
        expect(isMet(metWhen(spotOf('merchant')), { save: { 0x3c9: 2 } })).toBe(true);
        expect(isMet(metWhen(spotOf('merchant')), { save: { 0x3c9: 1 } })).toBe(false);
        expect(isMet(metWhen(spotOf('mushroom')), { save: { 0x344: 2 } })).toBe(true);
        /* the room he is in has the number of an area: he isn't out there */
        expect(isMet(metWhen(spotOf('merchant')), { area: 0x18, indoors: true })).toBe(false);
    });

    it('ALTTP-74: a find is ticked by what it gave', () => {
        expect(isMet(spotOf('mushroom').over, {})).toBe(false);
        expect(isMet(spotOf('mushroom').over, { save: { 0x344: 1 } })).toBe(true);
        expect(isMet(spotOf('ether-tablet').over, { save: { 0x348: 1 } })).toBe(true);
        expect(isMet(spotOf('bombos-tablet').over, { save: { 0x347: 1 } })).toBe(true);
        expect(isMet(spotOf('ring-of-stones').over, { save: { 0x349: 1 } })).toBe(true);
        expect(isMet(spotOf('locked-chest').over, { save: { 0x3c9: 0x10 } })).toBe(true);
        expect(isMet(spotOf('sword-grove').over, { save: { 0x359: 1 } })).toBe(false);
        expect(isMet(spotOf('sword-grove').over, { save: { 0x359: 2 } })).toBe(true);
    });

    it('ALTTP-74: someone with a gift is ticked by the gift, and not by a door of the same room', () => {
        for (const [id, room] of [['giver-light', 0x123], ['giver-dark', 0x11e]] as const) {
            expect(isMet(spotOf(id).over, { rooms: { [room]: 0x4000 | 0xff } }), id).toBe(false);
            expect(isMet(spotOf(id).over, { rooms: { [room]: 0x0400 } }), id).toBe(true);
        }
    });

    it('ALTTP-74: the mushroom stays found once the witch has it', () => {
        expect(isMet(spotOf('mushroom').over, { rooms: { 0x109: 0x80 } })).toBe(true);
        expect(isMet(spotOf('mushroom').over, { rooms: { 0x109: 0x0f } })).toBe(false);
    });

    it('ALTTP-73: what one says names nothing he may still have to find', () => {
        const names = ITEMS.map(item => item.label);
        /* the shop sells it, and says so; a fairy and a mushroom lie before him */
        const sold = ['Red potion', 'Bee', 'Fairy', 'Mushroom'];
        for (const { id, label, text } of SPOTS)
            expect(
                names.filter(name => !sold.includes(name) && `${label} ${text}`.includes(name)),
                id,
            ).toEqual([]);
    });
});
