import { Cartridge, hirom } from '../console/rom.js';
import { MAPS, ROM } from './addresses.js';
import { layersOf, listOf, type FlagOf, type Laid, type Layer } from './pieces.js';
import { BLOCKS_A_SET, blocksOf, coloursOf, TILES_A_BLOCK, tilesOf } from './tiles.js';

/* Every map of the cartridge: what its header says, and what it is drawn with. */

const HEADER_BYTES = 8;
const OBJECT_BYTES = 8;
const SCREEN_BYTES = 9;
const GROUND_BYTES = 4;
const HALF = BLOCKS_A_SET * TILES_A_BLOCK;
const FIGHTS = 0xff;
const MOVEMENT = 0x1f;
const MOVEMENT_BYTES = 4;
const BOTH_LAYERS = 3;

export interface Header {
    readonly tiles: number;
    readonly colours: number;
    readonly blocks: number;
    /** how many of the last blocks set something off, and whether arriving does */
    readonly eventBlocks: number;
    readonly hasArrivalEvent: boolean;
    readonly place: number;
    readonly look: number;
    readonly hasFights: boolean;
    readonly marks: number;
}

/** Somebody or something that stands on a map. */
export interface Thing {
    readonly flag: number;
    readonly least: number;
    readonly most: number;
    readonly x: number;
    readonly y: number;
    readonly looks: number;
    readonly kind: number;
    readonly event: number;
}

/** Which layers are seen, which are mixed with what is behind them, and the colour behind all. */
export interface Screen {
    readonly main: number;
    readonly sub: number;
    readonly mix: number;
    readonly backdrop: number;
}

export class Maps {
    readonly rom: Cartridge;
    private readonly blockSets = new Map<number, Uint16Array>();

    constructor(bytes: Uint8Array) {
        this.rom = new Cartridge(bytes, hirom);
    }

    private headerAt(map: number): number {
        return (ROM.headers & 0xff0000) | this.rom.word(ROM.headers + map * 2);
    }

    /** Whether a map's number stands for one: some stand for nothing. */
    has(map: number): boolean {
        return map < MAPS && this.list(map).length > 0;
    }

    header(map: number): Header {
        const at = (i: number): number => this.rom.byte(this.headerAt(map) + i);
        return {
            tiles: at(0),
            colours: at(1) & 0x7f,
            blocks: at(2),
            eventBlocks: at(3) & 3,
            hasArrivalEvent: (at(3) & 4) !== 0,
            marks: at(3),
            place: at(4),
            look: at(5) & 0x3f,
            hasFights: at(7) === FIGHTS,
        };
    }

    things(map: number): Thing[] {
        const start = this.headerAt(map) + HEADER_BYTES;
        const count = Math.floor((this.headerAt(map + 1) - start) / OBJECT_BYTES);
        return Array.from({ length: Math.max(0, count) }, (_, i) => {
            const at = start + i * OBJECT_BYTES;
            const limits = this.rom.byte(at + 1);
            return {
                flag: this.rom.byte(at),
                least: limits >> 4,
                most: limits & 15,
                x: this.rom.byte(at + 2) & 0x7f,
                y: this.rom.byte(at + 3) & 0x7f,
                looks: this.rom.byte(at + 4),
                kind: this.rom.byte(at + 5),
                event: this.rom.word(at + 6),
            };
        });
    }

    list(map: number): Laid[] {
        return listOf(this.rom, map);
    }

    layers(map: number, flagOf: FlagOf): [Layer | null, Layer | null] {
        return layersOf(this.rom, this.list(map), flagOf);
    }

    /**
     * A map's layers without one that only passes over it by itself: the shadows of clouds, fog.
     * That one lies nowhere in particular.
     */
    standing(map: number, flagOf: FlagOf): [Layer | null, Layer | null] {
        const [one, two] = this.layers(map, flagOf);
        const at = ROM.movements + (this.header(map).place & MOVEMENT) * MOVEMENT_BYTES;
        const isMixed = (this.screen(map).mix & BOTH_LAYERS) !== 0;
        const drifts = (i: number): boolean => isMixed && this.rom.byte(at + 1 + i) !== 0;
        return [drifts(0) ? null : one, drifts(1) ? null : two];
    }

    tiles(map: number): Uint8Array {
        return tilesOf(this.rom, this.header(map).tiles);
    }

    colours(map: number): Uint16Array {
        return coloursOf(this.rom, this.header(map).colours);
    }

    private isSecondHalf(map: number, layer: number): boolean {
        return (this.header(map).blocks & (layer === 0 ? 0x40 : 0x80)) !== 0;
    }

    /** The four tile words of each block of a layer. */
    blocks(map: number, layer: number): Uint16Array {
        const set = this.header(map).blocks & 0x3f;
        const words = this.blockSets.get(set) ?? blocksOf(this.rom, set);
        this.blockSets.set(set, words);
        const from = this.isSecondHalf(map, layer) ? HALF : 0;
        return words.subarray(from, from + HALF);
    }

    /** Four bytes for each block of a layer: what it is to walk on. */
    grounds(map: number, layer: number): Uint8Array {
        const half = this.isSecondHalf(map, layer) ? 1 : 0;
        const list =
            ROM.blockGrounds + ((this.header(map).blocks & 0x3f) * 2 + half) * BLOCKS_A_SET;
        const out = new Uint8Array(BLOCKS_A_SET * GROUND_BYTES);
        for (let i = 0; i < BLOCKS_A_SET; i++) {
            const kind = this.rom.byte(list + i);
            out.set(
                this.rom.part(ROM.grounds + kind * GROUND_BYTES, GROUND_BYTES),
                i * GROUND_BYTES,
            );
        }
        return out;
    }

    screen(map: number): Screen {
        const at = ROM.screens + this.header(map).look * SCREEN_BYTES;
        return {
            main: this.rom.byte(at + 1),
            sub: this.rom.byte(at + 2),
            mix: this.rom.byte(at + 3),
            backdrop: this.rom.word(at + 7),
        };
    }
}
