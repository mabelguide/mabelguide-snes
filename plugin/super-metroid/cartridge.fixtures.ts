import type { InputFile } from '@mabelguide/sdk';

/*
 * A cartridge, made up: the first room and the station's, and one more through a door, each of plain
 * blocks. Addresses are written out, not the plugin's own, so a slip in its table shows.
 */

const FILE_BYTES = 0x300000;
const BANK_BYTES = 0x8000;
const SCREEN = 16;
const PACKED_AT = 0xc08000;

const AIR = 0x0;
const SLOPE = 0x1;
export const SOLID = 0x8;
const DOOR = 0x9;
const SPIKE = 0xa;
export const BOMB = 0xf;

/** Two screens by two, the lower right never got into; the door at the left end leads to CAVE. */
export const FIRST = 0x91f8;
/** One screen, its door back to FIRST. */
export const CAVE = 0x9879;
export const STATION = 0xdf45;
/** The station's last room, with who waits in it. */
export const FAR_END = 0xe0b5;

export class FakeCartridge {
    readonly bytes = new Uint8Array(FILE_BYTES);
    private free = PACKED_AT;

    private put(address: number, bytes: readonly number[]): void {
        this.bytes.set(bytes, ((address >> 16) & 0x7f) * BANK_BYTES + (address & 0x7fff));
    }

    words(address: number, ...words: number[]): void {
        this.put(
            address,
            words.flatMap(w => [w & 0xff, w >> 8]),
        );
    }

    private long(address: number, value: number): void {
        this.put(address, [value & 0xff, (value >> 8) & 0xff, value >> 16]);
    }

    /** Packs bytes as they are, in runs of a thousand. */
    packAt(address: number, bytes: readonly number[]): void {
        const out: number[] = [];
        for (let i = 0; i < bytes.length; i += 1000) {
            const run = bytes.slice(i, i + 1000);
            out.push(0xe0 | ((run.length - 1) >> 8), (run.length - 1) & 0xff, ...run);
        }
        this.put(address, [...out, 0xff]);
    }

    pack(bytes: readonly number[]): number {
        /* each in a bank of its own */
        const at = this.free;
        this.free += 0x10000;
        this.packAt(at, bytes);
        return at;
    }

    /** One tile set: tile 1 is all of colour 1, and block `n` is four of tile 1 in colours `n`. */
    tiles(): void {
        const tiles = new Array<number>(64).fill(0);
        for (let row = 0; row < 8; row++) tiles[32 + row * 2] = 0xff;
        const block = (n: number) => new Array<number[]>(4).fill([1, n << 2]).flat();
        const own = [0, 1, 2, 3].flatMap(block);
        const colours = Array.from({ length: 128 }, (_, i) => (i === 0 ? 0 : i >> 4 === 2 ? 0x1f : 0x3e0));
        this.words(0x8fe7a7, 0xe900);
        this.long(0x8fe900, this.pack(own));
        this.long(0x8fe903, this.pack(tiles));
        this.long(0x8fe906, this.pack(colours.flatMap(c => [c & 0xff, c >> 8])));
        this.packAt(0xb98000, [0]);
        this.packAt(0xb9a09d, [0]);
    }

    /** A room of `width` by `height` screens: `at` says how each block behaves, and its byte. */
    room(options: {
        id: number;
        area: number;
        at: readonly [number, number];
        size: readonly [number, number];
        block: (x: number, y: number) => readonly [behaves: number, more?: number];
        doors: ReadonlyArray<readonly [to: number, flags?: number]>;
        placed?: ReadonlyArray<readonly [id: number, x: number, y: number, value: number]>;
        beings?: ReadonlyArray<readonly [id: number, x: number, y: number]>;
        /** what is placed in it once Zebes is awake; `placed` is then what it had before */
        placedAwake?: ReadonlyArray<readonly [id: number, x: number, y: number, value: number]>;
        /** what is placed in it in the flight at the end */
        placedLast?: ReadonlyArray<readonly [id: number, x: number, y: number, value: number]>;
    }): void {
        const { id, area, at, size, block, doors, placed = [], beings = [], placedAwake, placedLast } = options;
        const lists = 0x8fc000 | (id & 0xfff);
        const across = size[0] * SCREEN;
        const blocks = Array.from({ length: across * size[1] * SCREEN }, (_, i) =>
            block(i % across, Math.floor(i / across)),
        );
        const level = [
            (blocks.length * 2) & 0xff,
            (blocks.length * 2) >> 8,
            /* what stands in the way is block 0x102, the rest 0x101 */
            ...blocks.flatMap(([b]) => [b === AIR ? 1 : 2, (b << 4) | 1]),
            ...blocks.map(([, more = 0]) => more),
        ];
        const listAt = (offset: number, all: typeof placed): number => {
            all.forEach(([kind, x, y, value], i) => {
                this.words(lists + offset + i * 6, kind, x | (y << 8), value);
            });
            return (lists + offset) & 0xffff;
        };
        const packed = this.pack(level);
        const state = (address: number, things: number): void => {
            this.long(address, packed);
            /* who is in it, and the one list of kinds every room here has */
            this.words(address + 8, id, 0xd000);
            this.words(address + 12, 0x0101);
            this.words(address + 20, things);
        };
        this.put(0x8f0000 | id, [0, area, ...at, ...size, 0, 0, 0]);
        this.words((0x8f0000 | id) + 9, lists & 0xffff);
        doors.forEach(([to, flags = 0], i) => {
            this.words(lists + i * 2, 0x8000 | ((id & 0xfff) + i * 12));
            this.words(0x838000 | ((id & 0xfff) + i * 12), to, flags);
        });
        let head = (0x8f0000 | id) + 11;
        if (placedLast) {
            this.words(head, 0xe612);
            this.put(head + 2, [0x0e]);
            this.words(head + 3, (lists + 0x80) & 0xffff);
            state(lists + 0x80, listAt(0x200, placedLast));
            head += 5;
        }
        if (placedAwake) {
            this.words(head, 0xe612);
            this.put(head + 2, [0x00]);
            this.words(head + 3, (lists + 0x60) & 0xffff);
            state(lists + 0x60, listAt(0x300, placedAwake));
            head += 5;
        }
        this.words(head, 0xe5e6);
        state(head + 2, listAt(0x100, placed));
        beings.forEach((being, i) => this.words((0xa10000 | id) + i * 16, ...being));
        this.words((0xa10000 | id) + beings.length * 16, 0xffff);
    }
}

/* a floor and a ceiling, a wall all round but for a door at the left */
const inside = (x: number, y: number, width: number, height: number): boolean =>
    x > 0 && x < width - 1 && y > 1 && y < height - 2;

export function fakeCartridge(): Uint8Array {
    const cart = new FakeCartridge();
    cart.tiles();
    cart.bytes.set(
        Array.from('Super Metroid'.padEnd(21), c => c.charCodeAt(0)),
        0x7fc0,
    );
    cart.bytes.set([0xdf, 0xf8], 0x7fde);
    /* the first area's map station shows the first screen of FIRST, and nothing of CAVE */
    cart.words(0x829717, 0x9727);
    cart.bytes.set([0x20], 0x1173c);
    cart.room({
        id: FIRST,
        area: 0,
        at: [10, 4],
        size: [2, 2],
        block: (x, y) => {
            if (x === 0 && y >= 6 && y < 10) return [DOOR, 0];
            if (x === 20 && y === 0) return [DOOR, 1];
            if (x === 5 && y === 8) return [BOMB];
            if (x === 6 && y === 12) return [SPIKE];
            /* a slope up to the right, and the same turned over */
            if (x === 8 && y === 12) return [SLOPE, 0x12];
            if (x === 10 && y === 12) return [SLOPE, 0xd2];
            /* the lower left screen is got into, the lower right one isn't */
            if (x === 3 && y >= 14 && y < 18) return [AIR];
            if (y >= 16) return [inside(x, y - 16, 16, 16) ? AIR : SOLID];
            if (x === 20 && y === 1) return [AIR];
            return [inside(x, y, 32, 16) ? AIR : SOLID];
        },
        doors: [[CAVE], [STATION, 0x80]],
        placed: [
            [0xeedb, 4, 5, 3],
            [0xef23, 6, 5, 9],
            [0xef2b + 5 * 4, 8, 5, 10],
            [0xef7f, 10, 5, 0x1ff],
            [0xc88a, 1, 6, 17],
            [0xc842 + 18, 12, 14, 0x9000],
            [0xb76f, 14, 12, 1],
            [0xb6d3, 16, 12, 0x8000],
            [0xb6df, 18, 12, 0x8000],
            [0xd000, 18, 12, 0x8000],
        ],
        placedLast: [
            [0xeedb, 4, 5, 3],
            [0xc842, 0, 6, 40],
        ],
        beings: [
            [0x9999, 1, 1],
            [0xeeff, 100, 120],
        ],
    });
    cart.room({
        id: CAVE,
        area: 0,
        at: [9, 4],
        size: [1, 1],
        block: (x, y) => {
            if (x === 15 && y >= 6 && y < 10) return [DOOR, 0];
            return [inside(x, y, 16, 16) ? AIR : SOLID];
        },
        doors: [[FIRST]],
        placed: [[0xeed7, 4, 5, 20]],
        placedAwake: [[0xeedf, 8, 5, 21]],
        beings: [[0xe17f, 48, 0xfff0]],
    });
    cart.room({
        id: STATION,
        area: 6,
        at: [2, 2],
        size: [1, 1],
        block: (x, y) => {
            if (x === 0 && y >= 6 && y < 10) return [DOOR, 0];
            return [inside(x, y, 16, 16) ? AIR : SOLID];
        },
        doors: [[FAR_END]],
        /* a reserve tank, in an orb */
        placed: [[0xef2b + 20 * 4, 5, 5, 22]],
    });
    cart.room({
        id: FAR_END,
        area: 6,
        at: [3, 2],
        size: [1, 1],
        block: (x, y) => [inside(x, y, 16, 16) ? AIR : SOLID],
        doors: [],
        beings: [[0xe13f, 128, 100]],
    });
    return cart.bytes;
}

export const fileOf = (bytes: Uint8Array, name = 'game.sfc'): InputFile => ({
    name,
    size: bytes.length,
    read: (offset, length) => bytes.slice(offset, offset + length),
});
