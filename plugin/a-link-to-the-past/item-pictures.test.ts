import { expect, it } from 'vitest';
import { ROM, ROUTINE } from './addresses.js';
import { fakeCartridge } from './cartridge.fixtures.js';
import { itemPictures } from './item-pictures.js';
import { pack } from './pack.js';

const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);
const pictureOf = (rom: Uint8Array, id: string) => {
    const found = itemPictures(rom).find(p => p.id === id);
    if (found?.kind !== 'image') throw new Error(`no picture ${id}`);
    const { width, height, pixels } = found;
    return {
        width,
        height,
        /* a letter for each pixel: nothing, black, or another colour */
        rows: Array.from({ length: height }, (_, y) =>
            Array.from({ length: width }, (_, x) => {
                const [r = 0, g = 0, b = 0, a = 0] = pixels.subarray((y * width + x) * 4);
                return a === 0 ? '.' : r + g + b === 0 ? '#' : 'o';
            }).join(''),
        ),
    };
};

/**
 * The menus' tiles are put in place by a routine of ours: tile 1 is a ring of colour 1 (red, as the
 * made-up loader leaves it) on a page of colour 2 (black), black inside it too.
 */
function cartridge(): Uint8Array {
    const rom = fakeCartridge();
    const ring = [0, 0x7e, 0x42, 0x42, 0x42, 0x42, 0x7e, 0];
    const words = ring.flatMap(bits => [bits, ~bits & 0xff]);
    const toChip = (port: number, value: number) => [0xa9, value, 0x8f, port & 0xff, 0x21, 0x00];
    const routine = [
        ...toChip(0x15, 0x80),
        ...toChip(0x16, 0x08),
        ...toChip(0x17, 0x70),
        ...words.flatMap((byte, i) => toChip(0x18 + (i & 1), byte)),
        0x6b,
    ];
    rom.set(routine, at(ROUTINE.loadMenuTiles));
    /* the bow with arrows, its second level: that tile in its top left quarter */
    rom.set([1, 0], at(ROM.itemPictures.bow + 2 * 8));
    rom.set([1, 0], at(ROM.signs.rupee));
    return rom;
}

it('ALTTP-15: a thing is its picture in the game’s list, cut out of the page it is on', () => {
    const ring = [
        '........',
        '.oooooo.',
        '.o####o.',
        '.o####o.',
        '.o####o.',
        '.o####o.',
        '.oooooo.',
    ];
    const { width, height, rows } = pictureOf(cartridge(), 'bow');
    expect([width, height]).toEqual([16, 16]);
    expect(rows.slice(0, 7).map(r => r.slice(0, 8))).toEqual(ring);
    /* the other three quarters are the page and nothing else */
    expect(rows.slice(8).join('')).toMatch(/^\.+$/);
    /* a sign of the top line is one tile */
    const rupee = pictureOf(cartridge(), 'rupee');
    expect([rupee.width, rupee.height]).toEqual([8, 8]);
    expect(rupee.rows.slice(0, 7)).toEqual(ring);
    /* its better kind is another picture */
    expect(pictureOf(cartridge(), 'silver_bow').rows).not.toEqual(rows);
});

it('ALTTP-15: every picture Items names is built, once', () => {
    const built = itemPictures(fakeCartridge()).map(p => ('id' in p ? p.id : ''));
    const { items, counters } = pack.catalogue;
    const named = [...items, ...counters].flatMap(({ icon }) => icon ?? []);
    expect([...built].sort()).toEqual([...new Set(named)].sort());
});
