import { expect, it } from 'vitest';
import { fakeCartridge } from './cartridge.fixtures.js';
import { itemPictures } from './item-pictures.js';
import { pack } from './pack.js';
import { Rom } from './rom.js';

const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);

/* the missiles are a block every room shares; the bombs bring tiles of their own */
function cartridge(): Uint8Array {
    const rom = fakeCartridge();
    const words = (address: number, ...list: number[]) => {
        rom.set(
            list.flatMap(w => [w & 0xff, w >> 8]),
            at(address),
        );
    };
    words(0x84eedb + 2, 0xe0be);
    words(0x84e0be, 0x887c, 0xe0df, 0x8a24, 0xe0d6, 0x86c1, 0xdf89, 0x0004, 0xa2eb);
    /* block 0x102: four of tile 1, which is all of colour 1, in the red colours */
    words(0x84a2eb, 0x0001, 0xb102, 0);
    words(0x84eee7 + 2, 0xe12d);
    words(0x84e12d, 0x8764, 0x8000);
    /* its four tiles: the second in the red colours, the rest in the first, which are green */
    rom.set([0, 2, 0, 0], at(0x84e131));
    const tile = (row: number) => Array.from({ length: 32 }, (_, i) => (i === row * 2 ? 0x81 : 0));
    rom.set([0, 1, 2, 3].flatMap(tile), at(0x898000));
    return rom;
}

const pictureOf = (id: string) => {
    const found = itemPictures(new Rom(cartridge())).find(p => 'id' in p && p.id === id);
    if (found?.kind !== 'image') throw new Error(`no picture ${id}`);
    const { width, height, pixels } = found;
    return Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_x, x) => {
            const [r = 0, g = 0, , a = 0] = pixels.subarray((y * width + x) * 4);
            return a === 0 ? '.' : r > g ? 'r' : 'g';
        }).join(''),
    );
};

it('SMETROID-25: a thing every room shares is that block, and one of its own is its own tiles', () => {
    expect(pictureOf('missile')).toEqual(new Array(16).fill('r'.repeat(16)));
    const empty = '.'.repeat(16);
    const bombs = pictureOf('bombs');
    /* row 0 of the first tile, row 1 of the second beside it, 2 and 3 of the two below */
    expect(bombs.slice(0, 3)).toEqual(['g......g........', '........r......r', empty]);
    expect(bombs.slice(8, 13)).toEqual([empty, empty, 'g......g........', '........g......g', empty]);
});

it('SMETROID-25: every picture Items names is built, once', () => {
    const built = itemPictures(new Rom(cartridge())).map(p => ('id' in p ? p.id : ''));
    const { items, counters } = pack.catalogue;
    const named = [...items, ...counters].flatMap(({ icon }) => icon ?? []);
    expect([...built].sort()).toEqual([...new Set(named)].sort());
});
