import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import type { Picture } from '../console/tiles.js';
import { doorsNamed } from './blocks.js';
import { FIRST } from './cartridge.fixtures.js';
import { drawEnemies, pictureId, pictureOutput } from './enemy-pictures.js';
import { GEEMER, GREY_GEEMER, livingCartridge, type LivingCartridge } from './living.fixtures.js';
import { Rom } from './rom.js';
import { findRooms } from './rooms.js';

const drawn = ({ bytes }: LivingCartridge) => {
    const rom = new Rom(bytes);
    return drawEnemies(bytes, rom, findRooms(rom, doorsNamed));
};
/* a letter for each corner of its 8 by 8 tiles */
const look = (picture: Picture | undefined) => {
    const { width, height, pixels } = need(picture, 'no picture');
    return Array.from({ length: height / 8 }, (_, y) =>
        Array.from({ length: width / 8 }, (_x, x) => {
            const [r = 0, g = 0, b = 0, a = 0] = pixels.subarray((y * 8 * width + x * 8) * 4);
            return a === 0 ? '.' : r === 255 && g + b === 0 ? 'r' : '?';
        }).join(''),
    );
};

describe('the enemies’ pictures', () => {
    it('SMETROID-46: each is drawn from its own tiles, in its own colours, as the game puts it together', () => {
        const all = drawn(livingCartridge());
        expect([...all.keys()].sort()).toEqual(['geemer', 'geemer-grey']);
        expect(look(all.get('geemer'))).toEqual(['rr']);
        expect(look(all.get('geemer-grey'))).toEqual(['rr', 'rr']);
        const output = pictureOutput('geemer', need(all.get('geemer'), 'no picture'));
        expect(output).toMatchObject({ kind: 'image', purpose: 'actor', id: pictureId('geemer') });
    });

    it('SMETROID-46: one that is never seen in its rooms has none, and the rest have theirs', () => {
        const cart = livingCartridge();
        cart.acts([
            { kind: GEEMER, parts: 0 },
            { kind: GREY_GEEMER, parts: 0xb000 },
        ]);
        expect([...drawn(cart).keys()]).toEqual(['geemer-grey']);
    });

    it('SMETROID-46: one of several parts is its biggest', () => {
        const cart = livingCartridge();
        cart.lives(FIRST, GEEMER);
        cart.acts([
            { kind: GEEMER, parts: 0xb000 },
            { kind: GEEMER, parts: 0xb100, more: 4 },
        ]);
        expect(look(drawn(cart).get('geemer'))).toEqual(['rr', 'rr']);
    });

    it('SMETROID-46: one whose room gives it no colours has the room’s', () => {
        const cart = livingCartridge();
        cart.words(0xb4d000, 0xffff);
        expect(look(drawn(cart).get('geemer'))).not.toEqual(['rr']);
    });
});
