import type { MapLandmark } from '@mabelguide/sdk';
import { expect, it } from 'vitest';
import { stepPinsIn } from './step-pins.js';

const pin = (id: string, x: number): MapLandmark => ({
    id,
    label: 'Chozo orb',
    kind: 'poi',
    world: [x, 0, 0],
});
const room = (id: number, x: number, y: number) => ({ id, x, y });

it('SMETROID-36: a step points where its pin is, or at its spot in a room', () => {
    const found = stepPinsIn('crateria', [room(0x91f8, 23, 0)], [pin('item7-r9804', 7)]);
    expect(found.map(p => p.id)).toEqual(['step-bombs', 'step-home']);
    const [bombs, home] = found;
    expect(bombs?.world).toEqual([7, 0, 0]);
    expect(bombs?.goal).toEqual({ locationId: 'crateria', pinId: 'step-bombs' });
    /* it is the step's, not the item's: that one's name and cell would tell, or hide it */
    expect(bombs?.label).toBe('Take the Bombs');
    expect(bombs).not.toHaveProperty('cell');
    /* 23 screens of 256 pixels, and 1152 more */
    expect(home?.world).toEqual([7040, 0, -1144]);
});
