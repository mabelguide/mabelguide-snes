import { describe, expect, it } from 'vitest';
import { doorsNamed } from './blocks.js';
import { fakeCartridge, fileOf } from './cartridge.fixtures.js';
import { superMetroidExtractor } from './extractor.js';
import { ABILITIES, BEAMS, SUITS } from './items.js';
import { namesItem } from './lists.fixtures.js';
import { REFERENCE } from './manual.js';
import { display, firstRoomOf, ON_SCREEN, ON_SCREEN_ICON, SCREEN, TANK_ENERGY } from './on-screen.js';
import { Rom } from './rom.js';
import { findRooms } from './rooms.js';

const energyRule = () =>
    REFERENCE.find(r => r.id === 'how-to-play')?.entries.find(e => e.id === 'energy')?.summary;

const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);

/** The made-up cartridge with a display: empty rows of tile 15, each digit and picture its own tile. */
function cartridge(): Uint8Array {
    const bytes = fakeCartridge();
    const words = (address: number, list: readonly number[]) => {
        bytes.set(
            list.flatMap(w => [w & 0xff, w >> 8]),
            at(address),
        );
    };
    words(0x80988b, new Array<number>(128).fill(0x2c0f));
    words(0x809dbf, [9, 0, 1, 2, 3, 4, 5, 6, 7, 8].map(tile => 0x2c00 | tile));
    words(0x8099a3, [0x344b, 0x3449, 0x744b, 0x344c, 0x344a, 0x744c]);
    words(0x8099af, [0x3434, 0x7434, 0x3435, 0x7435]);
    words(0x8099b7, [0x3436, 0x7436, 0x3437, 0x7437]);
    /* the area's map: every square its own number, from the room's column on */
    bytes.set([0x00, 0x90, 0xb5], at(0x82964a));
    words(0xb59000, Array.from({ length: 0x400 }, (_, i) => 0x0c00 | i));
    /* the empty tile has a line of colour 1 along its top */
    bytes.set([0xff], at(0x9ab200) + 0x0f * 16);
    return bytes;
}

describe('the page of what is on the screen', () => {
    it('SMETROID-49: a tank is worth what the text says, on this page and in How to play', () => {
        const rom = new Rom(cartridge());
        const all = display(rom, firstRoomOf(findRooms(rom, doorsNamed)));
        const lit = all.filter(word => word === 0x2831).length;
        const digits = Array.from({ length: 10 }, (_, i) => rom.word(0x809dbf + i * 2));
        const left = Number(all.slice(3 * 32 + 6, 3 * 32 + 8).map(w => digits.indexOf(w)).join(''));
        /* the game was seen to draw this very row for 250 energy */
        expect(lit * TANK_ENERGY + left).toBe(250);
        const tanks = ON_SCREEN.callouts.find(c => c.label === 'Tanks');
        for (const text of [tanks?.text, energyRule()])
            expect(text?.match(/\d+/g)).toEqual([String(TANK_ENERGY)]);
    });

    it('SMETROID-49: the display is laid out as the game does, with something in each part', () => {
        const rom = new Rom(cartridge());
        const all = display(rom, firstRoomOf(findRooms(rom, doorsNamed)));
        const row = (n: number, from: number, to: number) => all.slice(n * 32 + from, n * 32 + to);
        const [empty, unwalked] = [0x2c0f, 0x2c1f];
        expect(all).toHaveLength(128);
        expect(row(0, 0, 32)).toEqual(new Array(32).fill(empty));
        /* two tanks with energy, two without, and 50 on the one she is on */
        expect(row(2, 0, 8)).toEqual([empty, 0x2831, 0x2831, 0x3430, 0x3430, empty, empty, empty]);
        expect(row(3, 6, 8)).toEqual([0x2c04, 0x2c09]);
        /* the missiles are picked, in the colours the game gives that; the others keep their own */
        expect(row(1, 10, 19)).toEqual([0x304b, 0x3049, 0x704b, empty, 0x3434, 0x7434, empty, 0x3436, 0x7436]);
        expect(row(2, 10, 19)).toEqual([0x304c, 0x304a, 0x704c, empty, 0x3435, 0x7435, empty, 0x3437, 0x7437]);
        expect(row(3, 10, 19)).toEqual([
            0x2c09, 0x2c02, 0x2c09, empty, 0x2c00, 0x2c09, empty, 0x2c09, 0x2c04,
        ]);
        /* her square is column 10, row 9 of the map; west of the room and below isn't walked */
        const square = (x: number, y: number) => 0x2800 | (y * 32 + x);
        expect(row(1, 26, 31)).toEqual([unwalked, unwalked, square(10, 8), square(11, 8), square(12, 8)]);
        expect(row(2, 26, 31)).toEqual([
            unwalked,
            unwalked,
            square(10, 9) | 0x1c00,
            square(11, 9),
            square(12, 9),
        ]);
        expect(row(3, 26, 31)).toEqual(new Array(5).fill(unwalked));
    });

    it('SMETROID-49: the picture is the game’s screen, the display opaque over the top of it', () => {
        const outputs = superMetroidExtractor().buildAsset('on-screen', [fileOf(cartridge())]);
        const [picture] = outputs;
        if (picture?.kind !== 'image') throw new Error('no picture');
        expect(outputs).toHaveLength(1);
        expect(picture).toMatchObject({ id: ON_SCREEN_ICON, ...SCREEN });
        const pixel = (x: number, y: number) => [...picture.pixels.subarray((y * 256 + x) * 4, (y * 256 + x) * 4 + 4)];
        /* a tile's line, and black where it has none */
        expect(pixel(0, 0)).not.toEqual([0, 0, 0, 255]);
        expect(pixel(0, 1)).toEqual([0, 0, 0, 255]);
        for (let i = 3; i < picture.pixels.length; i += 4) if (picture.pixels[i] !== 255) throw new Error(`see-through at ${i}`);
    });

    it('SMETROID-49: names no suit, beam or ability, and each number stands clear of the others', () => {
        const things = [...SUITS, ...ABILITIES, ...BEAMS].map(i => i.label);
        const words = JSON.stringify(ON_SCREEN);
        expect(things.filter(label => namesItem(words, label))).toEqual([]);
        const places = ON_SCREEN.callouts.flatMap(c => (c.at ? [[c.at[0] * 256, c.at[1] * 224] as const] : []));
        expect(places).toHaveLength(6);
        /* a number is some 22 of the game's pixels across on a phone */
        for (const [i, a] of places.entries())
            for (const b of places.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(24);
        /* what they point at: the tanks and the energy, the three kinds of shot, the little map. An iPad's
         * number is some 27 across */
        const drawn = [[80, 8, 104, 32], [112, 8, 128, 32], [136, 8, 152, 32], [208, 8, 248, 32]];
        const past = (v: number, from = 0, to = 0) => Math.max(from - v, 0, v - to);
        for (const [x, y] of places)
            for (const [left, top, right, bottom] of [...drawn, [48, 24, 64, 32], [8, 16, 40, 24]])
                expect(Math.hypot(past(x, left, right), past(y, top, bottom))).toBeGreaterThan(13.5);
    });
});
