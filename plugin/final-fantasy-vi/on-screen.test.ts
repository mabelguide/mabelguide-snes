import { describe, expect, it } from 'vitest';
import { ROM } from './addresses.js';
import { onScreenPicture } from './on-screen-picture.js';
import { ON_SCREEN, SCREEN } from './on-screen.js';
import { Rom } from './rom.js';

/* the app's round number, in the game's pixels, where the picture is drawn smallest */
const NUMBER_PX = 12;

const at = (address: number): number => address & 0x3fffff;
const SOLID = new Uint8Array(16).fill(0xff);

/** A cartridge whose letters are whole squares, and its bars too, on windows of one blue. */
function cartridge(shape = SOLID): Rom {
    const bytes = new Uint8Array(0x300000);
    for (let code = 0x80; code < 0x100; code++) bytes.set(shape, at(ROM.letters) + code * 16);
    bytes.set([0x00, 0x7c], at(ROM.windowColours));
    /* five letters and what fills the rest of a name */
    bytes.set([0x86, 0xae, 0x9a, 0xab, 0x9d, 0xff, 0xff, 0xff, 0xff, 0xff], at(ROM.foeNames));
    for (const who of [32, 33])
        bytes.set([0x95, 0x88, 0x82, 0x8a, 0x92, 0xff], at(ROM.peopleNames) + who * 6);
    return new Rom(bytes);
}

type Ink = 'white' | 'yellow' | 'ground';
function picture(): (x: number, y: number) => Ink {
    const out = onScreenPicture(cartridge());
    if (out.kind !== 'image') throw new Error('not a picture');
    const { pixels, width, height } = out;
    const times = width / SCREEN.width;
    expect([times, height]).toEqual([2, SCREEN.height * 2]);
    return (x, y) => {
        const [r = 0, , b = 0] = pixels.subarray((y * width + x) * times * 4);
        if (r < 128) return 'ground';
        return b < 128 ? 'yellow' : 'white';
    };
}
const across = (ink: (x: number, y: number) => Ink, y: number, want: Ink): number[] =>
    Array.from({ length: SCREEN.width }, (_, x) => x).filter(x => ink(x, y) === want);

describe('the page of what is on the screen', () => {
    it('FFVI-68: has whom he fights, and for each of the party a name, HP and a bar', () => {
        const ink = picture();
        const squares = (line: number, want: Ink) => across(ink, 11 + 12 * line + 3, want).length / 8;
        /* the first line: an enemy of five letters and two digits; in yellow six and the bar’s six */
        expect([squares(0, 'white'), squares(0, 'yellow')]).toEqual([7, 12]);
        /* the next two: five letters, two digits, the bar, and nobody’s turn */
        for (const line of [1, 2])
            expect([squares(line, 'white'), squares(line, 'yellow')]).toEqual([13, 0]);
    });

    it('FFVI-68: a bar is dark blue behind once it is full, and grey while it fills, as the game’s', () => {
        /* the bars of this cartridge are all of what isn’t filled */
        const rom = cartridge(Uint8Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? 0xff : 0)));
        const out = onScreenPicture(rom);
        if (out.kind !== 'image') throw new Error('not a picture');
        const colourAt = (x: number, y: number) =>
            [...out.pixels.subarray((y * 2 * out.width + x * 2) * 4)].slice(0, 3);
        expect([0, 1, 2].map(line => colourAt(220, 14 + 12 * line))).toEqual([
            [0, 0, 132],
            [132, 132, 132],
            [132, 132, 132],
        ]);
    });

    it('FFVI-68: each number stands beside what it tells of, and on none of it', () => {
        const ink = picture();
        const pointing = ON_SCREEN.callouts.flatMap(({ label, at: place }) =>
            place ? [{ label, x: place[0] * SCREEN.width, y: place[1] * SCREEN.height }] : [],
        );
        expect(pointing.map(p => p.label)).toEqual(['Who you fight', 'Your party', 'HP', 'The bar']);
        for (const { label, x, y } of pointing) {
            for (let dy = -NUMBER_PX; dy <= NUMBER_PX; dy++)
                for (let dx = -NUMBER_PX; dx <= NUMBER_PX; dx++) {
                    const isIn = Math.hypot(dx, dy) <= NUMBER_PX && y + dy < SCREEN.height;
                    if (isIn) expect(ink(x + dx, y + dy), label).toBe('ground');
                }
            const near = [...Array(41).keys()].flatMap(dx =>
                [...Array(41).keys()].map(dy => [x - 20 + dx, y - 20 + dy] as const),
            );
            expect(
                near.some(([a, b]) => a < SCREEN.width && b < SCREEN.height && ink(a, b) !== 'ground'),
                label,
            ).toBe(true);
        }
    });
});
