import { channelOf, TILE_PX, tilePixels } from '../console/tiles.js';
import { ROM, ROOM_CODE } from './addresses.js';
import { BLOCK_PX, SCREEN_BLOCKS } from './blocks.js';
import type { Rom } from './rom.js';
import type { Level, Room } from './rooms.js';

/*
 * A room's own pixels, a block of 16 at a time: its blocks, and behind them either blocks of its
 * own or a picture that repeats. What the game moves behind is drawn where it lies as she stands in
 * the room's first corner.
 */

const CERES = 6;
const TILE_PIXELS = TILE_PX * TILE_PX;
const TILE_BYTES = 32;
const VRAM_BYTES = 0x10000;
/* the shared tiles come after the room's own, and so do the room's own blocks after the shared */
const SHARED_TILES_AT = 0x5000;
const SHARED_BLOCKS = 0x100;
const TILES_A_BLOCK = 4;
/* the words of the picture behind, where the chip has them */
const BEHIND_AT = 0x9000;
/* a picture behind is 32 tiles across, and as many down */
const BEHIND_TILES = 32;
const COLOURS = 128;
const PRIORITY = 0x2000;
const TURN_X = 0x4000;
const TURN_Y = 0x8000;
const BLOCK_NUMBER = 0x3ff;
const BLOCK_TURN_X = 0x400;
const BLOCK_TURN_Y = 0x800;

/** What a room's tile set gives: tiles, blocks (four tile words each) and colours. */
export interface TileSet {
    readonly vram: Uint8Array;
    readonly blocks: Uint16Array;
    /** a whole colour each, as a picture's four bytes read as one number */
    readonly colours: Uint32Array;
    /** the room is one big picture, which the game can turn: its tiles are of another kind */
    readonly isTurning: boolean;
}

function coloursOf(packed: Uint8Array): Uint32Array {
    return Uint32Array.from({ length: COLOURS }, (_, i) => {
        const colour = (packed[i * 2] ?? 0) | ((packed[i * 2 + 1] ?? 0) << 8);
        const [red, green, blue] = [0, 1, 2].map(n => channelOf(colour, n));
        return ((255 << 24) | ((blue ?? 0) << 16) | ((green ?? 0) << 8) | (red ?? 0)) >>> 0;
    });
}

const wordsOf = (bytes: Uint8Array): Uint16Array =>
    Uint16Array.from({ length: bytes.length / 2 }, (_, i) => {
        return (bytes[i * 2] ?? 0) | ((bytes[i * 2 + 1] ?? 0) << 8);
    });

export function readTileSet(rom: Rom, tileSet: number, area: number): TileSet {
    const at = ROM.rooms | rom.word(ROM.tileSets + tileSet * 2);
    const vram = new Uint8Array(VRAM_BYTES);
    vram.set(rom.unpack(ROM.sharedTiles), SHARED_TILES_AT);
    const own = rom.unpack(rom.long(at + 3));
    vram.set(own.subarray(0, VRAM_BYTES));
    const blocks = new Uint16Array(BLOCK_NUMBER * TILES_A_BLOCK + TILES_A_BLOCK);
    const ownBlocks = wordsOf(rom.unpack(rom.long(at)));
    /* the station has a set of its own, whole */
    if (area === CERES) blocks.set(ownBlocks.subarray(0, blocks.length));
    else {
        blocks.set(wordsOf(rom.unpack(ROM.sharedBlocks)));
        const after = SHARED_BLOCKS * TILES_A_BLOCK;
        blocks.set(ownBlocks.subarray(0, blocks.length - after), after);
    }
    return {
        vram,
        blocks,
        colours: coloursOf(rom.unpack(rom.long(at + 6))),
        isTurning: area === CERES && own.length === TURNING_BYTES,
    };
}

/* the ways a room's picture behind is loaded, by the first word of each step */
const STEP = { end: 0, toChip: 2, unpack: 4, clearFront: 6, toChipToo: 8, clear: 10, kraid: 12, byDoor: 14 };
const WRAM_BANK = 0x7e;
/* where the bank's lists can be: a room with none names nothing here */
const LISTS = 0x8000;
/* a picture that can turn: 128 tiles a side, each word a tile's number and a byte of the tiles */
const TURNING_BYTES = 0x8000;
const TURNING_TILES = 128;
/* what the game fills the picture behind with where a room has none: an empty tile */
const EMPTY = 0x338;

/** Runs a room's list of steps that load the picture behind: its words, and tiles it may bring. */
function loadBehind(rom: Rom, list: number, vram: Uint8Array): void {
    const ram = new Uint8Array(0x10000);
    const toChip = (at: number): void => {
        const from = rom.long(at);
        const to = rom.word(at + 3) * 2;
        const bytes = rom.word(at + 5);
        const start = from & 0xffff;
        vram.set(
            from >> 16 === WRAM_BANK
                ? ram.subarray(start, start + bytes)
                : rom.part(from, bytes),
            to,
        );
    };
    const empty = (): void => {
        for (let i = BEHIND_AT; i < BEHIND_AT + BEHIND_TILES * BEHIND_TILES * 2; i += 2) {
            vram[i] = EMPTY & 0xff;
            vram[i + 1] = EMPTY >> 8;
        }
    };
    let hasDoors = false;
    empty();
    if (list < LISTS) return;
    for (let at = ROM.rooms | list; ; ) {
        const step = rom.word(at);
        at += 2;
        switch (step) {
            case STEP.end:
                return;
            case STEP.toChip:
            case STEP.toChipToo:
                toChip(at);
                at += 7;
                break;
            case STEP.unpack:
                ram.set(rom.unpack(rom.long(at)), rom.word(at + 3));
                at += 5;
                break;
            case STEP.byDoor:
                /* one picture for each door she may come by: the first, as any is right */
                if (!hasDoors) toChip(at + 2);
                hasDoors = true;
                at += 9;
                break;
            case STEP.clear:
            case STEP.kraid:
                empty();
                break;
            case STEP.clearFront:
                break;
            default:
                throw new Error(`a room loads what is behind it in a way not known: ${step}`);
        }
    }
}

const isOwn = (scroll: number): boolean => (scroll & 1) !== 0;

const isSky = (code: number, codes: readonly number[]): boolean => codes.includes(code);

/** Draws a room's blocks, each as 256 whole colours, one after the other from the top left. */
export class RoomTiles {
    private readonly tiles = new Map<number, Uint8Array>();
    private readonly made = new Map<string, Uint32Array>();
    private readonly across: number;
    private readonly vram: Uint8Array;
    /* the words behind, 32 a row: a repeat of one picture, or the sky's, a screen after the other */
    private readonly picture: Uint16Array | null;
    private readonly backdrop: number;

    constructor(
        rom: Rom,
        room: Room,
        private readonly level: Level,
        private readonly set: TileSet,
    ) {
        const { state } = room;
        this.across = room.width * SCREEN_BLOCKS;
        this.vram = set.vram.slice();
        this.backdrop = set.colours[0] ?? 0;
        const hasBlocks = level.behind !== null && !isOwn(state.behindX);
        if (hasBlocks) this.picture = null;
        else if (isSky(state.code, ROOM_CODE.skyOverLand))
            this.picture = skyOf(rom, ROM.skyOverLand, room.height);
        else if (isSky(state.code, ROOM_CODE.skyOverSea))
            this.picture = skyOf(rom, ROM.skyOverSea, room.height);
        else {
            loadBehind(rom, state.behind, this.vram);
            this.picture = wordsOf(
                this.vram.slice(BEHIND_AT, BEHIND_AT + BEHIND_TILES * BEHIND_TILES * 2),
            );
        }
    }

    /** The block `index` along the room, as it looks. */
    block(index: number): Uint32Array {
        if (this.set.isTurning) return this.turningBlock(index);
        const front = (this.level.blocks[index] ?? 0) & 0xfff;
        const behind = this.behindWords(index);
        const key = `${front},${behind.join()}`;
        const known = this.made.get(key);
        if (known) return known;
        const made = this.draw(this.blockWords(front), behind);
        this.made.set(key, made);
        return made;
    }

    private turningBlock(index: number): Uint32Array {
        const left = (index % this.across) * BLOCK_PX;
        const top = Math.floor(index / this.across) * BLOCK_PX;
        return Uint32Array.from({ length: BLOCK_PX * BLOCK_PX }, (_, i) => {
            const [x, y] = [left + (i % BLOCK_PX), top + Math.floor(i / BLOCK_PX)];
            const tile = this.vram[((y >> 3) * TURNING_TILES + (x >> 3)) * 2] ?? 0;
            const colour = this.vram[(tile * TILE_PIXELS + (y & 7) * TILE_PX + (x & 7)) * 2 + 1];
            return this.set.colours[colour ?? 0] ?? this.backdrop;
        });
    }

    /* the four tile words of a block, turned as the block is */
    private blockWords(block: number): number[] {
        const at = (block & BLOCK_NUMBER) * TILES_A_BLOCK;
        const turn =
            ((block & BLOCK_TURN_X) !== 0 ? 1 : 0) | ((block & BLOCK_TURN_Y) !== 0 ? 2 : 0);
        const flip = ((turn & 1) !== 0 ? TURN_X : 0) | ((turn & 2) !== 0 ? TURN_Y : 0);
        return [0, 1, 2, 3].map(i => (this.set.blocks[at + (i ^ turn)] ?? 0) ^ flip);
    }

    private behindWords(index: number): number[] {
        if (!this.picture) return this.blockWords((this.level.behind?.[index] ?? 0) & 0xfff);
        const x = (index % this.across) * 2;
        const y = Math.floor(index / this.across) * 2;
        const rows = this.picture.length / BEHIND_TILES;
        const word = (dx: number, dy: number) =>
            this.picture?.[((y + dy) % rows) * BEHIND_TILES + ((x + dx) % BEHIND_TILES)] ?? 0;
        return [word(0, 0), word(1, 0), word(0, 1), word(1, 1)];
    }

    /* the number of each of a tile's 64 colours, of the 128: 0 is nothing */
    private tile(word: number): Uint8Array {
        const key = word & ~PRIORITY;
        const known = this.tiles.get(key);
        if (known) return known;
        const out = new Uint8Array(TILE_PIXELS);
        const pixels = tilePixels(this.vram, (word & 0x3ff) * TILE_BYTES, 4);
        const colours = ((word >> 10) & 7) << 4;
        const turnX = (word & TURN_X) !== 0 ? 7 : 0;
        const turnY = (word & TURN_Y) !== 0 ? 7 : 0;
        for (let i = 0; i < TILE_PIXELS; i++) {
            const colour = pixels[((i >> 3) ^ turnY) * TILE_PX + ((i & 7) ^ turnX)] ?? 0;
            out[i] = colour === 0 ? 0 : colours | colour;
        }
        this.tiles.set(key, out);
        return out;
    }

    private draw(front: readonly number[], behind: readonly number[]): Uint32Array {
        const out = new Uint32Array(BLOCK_PX * BLOCK_PX);
        const { colours } = this.set;
        for (let part = 0; part < TILES_A_BLOCK; part++) {
            const [near, far] = [front[part] ?? 0, behind[part] ?? 0];
            const [nearTile, farTile] = [this.tile(near), this.tile(far)];
            /* what is behind shows over a tile in front only where it alone is marked to */
            const farFirst = (far & PRIORITY) !== 0 && (near & PRIORITY) === 0;
            const [first, second] = farFirst ? [farTile, nearTile] : [nearTile, farTile];
            const left = (part & 1) * TILE_PX + (part >> 1) * TILE_PX * BLOCK_PX;
            for (let i = 0; i < TILE_PIXELS; i++) {
                const colour = first[i] || second[i] || 0;
                out[left + (i >> 3) * BLOCK_PX + (i & 7)] =
                    colour === 0 ? this.backdrop : (colours[colour] ?? 0);
            }
        }
        return out;
    }
}

/* the open sky: a picture of 32 tiles a side for each screen of the room's height */
function skyOf(rom: Rom, parts: number, screens: number): Uint16Array {
    const tiles = BEHIND_TILES * BEHIND_TILES;
    const out = new Uint16Array(tiles * screens);
    for (let screen = 0; screen < screens; screen++) {
        const at = ROM.skyBank | rom.word(parts + screen * 2);
        for (let i = 0; i < tiles; i++) out[screen * tiles + i] = rom.word(at + i * 2);
    }
    return out;
}
