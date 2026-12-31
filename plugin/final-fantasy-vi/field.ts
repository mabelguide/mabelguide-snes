import { guard } from '@mabelguide/sdk';
import { MAP_BYTES, MAPS, ROM } from './addresses.js';
import type { Rom } from './rom.js';
import type { Sheet } from './rooms.js';

/* What the cartridge says of a map: the parts it is drawn from, its size, and how its three layers
 * lie on each other. */

export const TILE_PX = 16;
/** how many tiles a layer may use, so how long each list of them is */
export const KINDS = 256;

/** One layer: its tiles, a byte each, and how wide and high it is before it starts again. */
export interface Layer {
    readonly tiles: Uint8Array;
    readonly across: number;
    readonly down: number;
    /** how far it is moved against the first layer, in tiles */
    readonly shift: readonly [x: number, y: number];
    /** how many sixteenths of the first layer's way it goes when the first moves */
    readonly follows: readonly [x: number, y: number];
    /** it goes on moving by itself: clouds, mist */
    readonly isMoving: boolean;
}

/** How the layers are laid on each other, in the picture chip's own bits. */
export interface Blending {
    /** which layers are added to what is behind them, and whether by halves or taken away */
    readonly how: number;
    /** the layers one sees, and the layers behind that are only added */
    readonly seen: number;
    readonly added: number;
}

export interface FieldMap {
    readonly number: number;
    /** how much of it the game ever shows, in tiles: a layer is often filled in past that */
    readonly across: number;
    readonly down: number;
    /** which of the cartridge's layers its first one is */
    readonly sheet: number;
    /** its name among the names of places; 0 for none */
    readonly name: number;
    readonly layers: readonly [Layer, Layer, Layer];
    /** the third layer lies over the others */
    readonly isThirdOver: boolean;
    readonly blending: Blending;
    readonly palette: number;
    readonly tileKinds: number;
    readonly tileSets: readonly [number, number];
    readonly graphics: readonly [number, number, number, number];
    readonly thirdGraphics: number;
    /** the sets of tiles that move; 0 for none in the third layer */
    readonly moving: number;
    readonly thirdMoving: number;
}

const SMALLEST_LAYER = 16;
const SCROLL_BYTES = 8;
const FIRST_FOLLOW = 4;

const sizeOf = (code: number): number => SMALLEST_LAYER << (code & 3);

/** How much of a map the game shows, in tiles, from the bytes of its record. */
export function sizeInRecord(byte: (i: number) => number): { across: number; down: number } {
    const [across, down] = [sizeOf(byte(23) >> 6), sizeOf(byte(23) >> 4)];
    /* the last tile the game's view stops at; 0 where a map has no edge and starts again */
    const [lastAcross, lastDown] = [byte(30), byte(31)];
    return {
        across: lastAcross === 0 ? across : Math.min(lastAcross + 1, across),
        down: lastDown === 0 ? down : Math.min(lastDown + 1, down),
    };
}

/** Reads a map's own record. Its layers are unpacked: read it once. */
export function readField(rom: Rom, number: number): FieldMap {
    guard(number >= 0 && number < MAPS, () => `no map ${number}`);
    const at = ROM.maps + number * MAP_BYTES;
    const byte = (i: number): number => rom.byte(at + i);
    /* the numbers of its parts are packed end to end, whatever the bytes */
    const bits = (from: number, count: number): number => {
        let value = 0;
        for (let i = 0; i < count; i++)
            value |= ((byte((from + i) >> 3) >> ((from + i) & 7)) & 1) << i;
        return value;
    };
    const scrolling = ROM.scrolling + byte(22) * SCROLL_BYTES;
    const follow = (i: number): number => rom.byte(scrolling + FIRST_FOLLOW + i);
    const layer = (part: number, sizes: number, nth: 0 | 1 | 2): Layer => {
        const across = sizeOf(sizes >> 2);
        const down = sizeOf(sizes);
        /* part 0 is an empty layer */
        const tiles = part === 0 ? new Uint8Array(0) : rom.unpack(rom.at(ROM.layers, part));
        const more = nth === 0 ? null : (nth - 1) * 2;
        return {
            tiles,
            across,
            down,
            shift: more === null ? [0, 0] : [byte(18 + more), byte(19 + more)],
            follows: more === null ? [16, 16] : [follow(more), follow(more + 1)],
            isMoving:
                more !== null &&
                (rom.byte(scrolling + more) !== 0 || rom.byte(scrolling + more + 1) !== 0),
        };
    };
    const first = layer(bits(104, 10), byte(23) >> 4, 0);
    const blending = ROM.blending + byte(32) * 3;
    return {
        number,
        sheet: bits(104, 10),
        name: byte(0),
        ...sizeInRecord(byte),
        layers: [
            first,
            layer(bits(114, 10), byte(23) & 15, 1),
            layer(bits(124, 10), byte(24) >> 4, 2),
        ],
        isThirdOver: (byte(2) & 0x80) !== 0,
        blending: {
            how: rom.byte(blending),
            /* the first layer is always seen */
            seen: rom.byte(blending + 1) | 1,
            added: rom.byte(blending + 2),
        },
        palette: byte(25),
        tileKinds: byte(4),
        graphics: [bits(56, 7), bits(63, 7), bits(70, 7), bits(77, 7)],
        thirdGraphics: bits(84, 6),
        tileSets: [bits(90, 7), bits(97, 7)],
        moving: byte(27) & 31,
        thirdMoving: byte(27) >> 5,
    };
}

/** The tile of a layer at a place, which may be past its edge: it starts again there. */
export const tileAt = ({ tiles, across, down }: Layer, x: number, y: number): number =>
    tiles[(y & (down - 1)) * across + (x & (across - 1))] ?? 0;

/** How a map's tiles behave, two bytes to each of the 256. */
export const readTileKinds = (rom: Rom, list: number): Uint8Array =>
    rom.unpack(rom.at(ROM.tileKinds, list));

/** A map as its rooms are found on it. */
export function sheetOf(rom: Rom, { across, down, tileKinds, layers }: FieldMap): Sheet {
    const kinds = readTileKinds(rom, tileKinds);
    return {
        tileKinds,
        across,
        down,
        tile: (x, y) => tileAt(layers[0], x, y),
        kind: tile => [kinds[tile] ?? 0, kinds[tile + KINDS] ?? 0],
    };
}
