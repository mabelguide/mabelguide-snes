import { extent, type AssetOutput } from '@mabelguide/sdk';
import { blankPicture, channelOf, tileDrawer, TILE_PX, type Picture } from '../console/tiles.js';
import { ENEMY, ENEMY_RECORD, ROM } from './addresses.js';
import { ENEMIES } from './enemy-list.js';
import type { Rom } from './rom.js';
import { beingsIn, type Room, type RoomState } from './rooms.js';
import { SLOTS, Stage, THEIR_TILES } from './stage.js';

/*
 * Each enemy as the game draws it, from the player's cartridge: a room it lives in is brought to
 * life (stage.ts), and it is drawn the first time there is something of it to see.
 */

/** The picture of each kind it could be drawn of, by the enemy's key. */
export const pictureId = (key: string): string => `enemy-${key}`;
const WANTED: ReadonlyMap<number, string> = new Map(
    ENEMIES.map(({ key, kinds: [kind] }) => [kind, key] as const),
);

/** What the game draws one by, as offsets into its record: `ENEMY` has the rest. */
const DRAWN = { more: 0x10, parts: 0x16, colours: 0x1e, tiles: 0x20, bank: 0x2e } as const;
/** a list of drawings, each with a place of its own, and not one drawing */
const IN_PARTS = 4;
const PART_BYTES = 8;
/* one of these is drawn into the picture behind, not over it */
const BEHIND = 0xfffe;
const TILE_BYTES = 5;
const MOST_TILES = 200;
const NEVER_A_LIST = 0x8000;

const COLOURS_A_ROW = 16;
const ROW_AT = 9;

const TURNS = 90;
/* less than this is a speck of it */
const FEWEST_PIXELS = 12;

export interface Tile {
    readonly x: number;
    readonly y: number;
    readonly word: number;
}

const signed = (value: number, bits: number): number => (value << (32 - bits)) >> (32 - bits);
const TURN_X = 0x4000;
const TURN_Y = 0x8000;
const NUMBER = 0x1ff;

/** The tiles of 8 by 8 of one drawing: each piece of it is one, or two by two. */
export function tilesOf(
    rom: Rom,
    at: number,
    moved: readonly [x: number, y: number, word: (w: number) => number],
): Tile[] {
    const [left, top, own] = moved;
    const count = rom.word(at);
    if (count > MOST_TILES) return [];
    return Array.from({ length: count }, (_, i) => at + 2 + i * TILE_BYTES).flatMap((piece): Tile[] => {
        const across = rom.word(piece);
        const word = own(rom.word(piece + 3));
        const isBig = (across & 0x8000) !== 0;
        return Array.from({ length: isBig ? 4 : 1 }, (_, n) => {
            const [column, row] = [n & 1, n >> 1];
            const tileColumn = isBig && word & TURN_X ? 1 - column : column;
            const tileRow = isBig && word & TURN_Y ? 1 - row : row;
            return {
                x: left + signed(across & 0x1ff, 9) + column * TILE_PX,
                y: top + signed(rom.byte(piece + 2), 8) + row * TILE_PX,
                word: (word & ~NUMBER) | (((word & NUMBER) + tileColumn + tileRow * 16) & NUMBER),
            };
        });
    });
}

/** Everything the game would draw of one of those in the room, as it is now. */
export function drawingOf(rom: Rom, stage: Stage, slot: number): Tile[] {
    const list = stage.word(slot, DRAWN.parts);
    if (list < NEVER_A_LIST) return [];
    const bank = (stage.word(slot, DRAWN.bank) & 0xff) << 16;
    const own = (word: number): number =>
        ((word + stage.word(slot, DRAWN.tiles)) | stage.word(slot, DRAWN.colours)) & 0xffff;
    if ((stage.word(slot, DRAWN.more) & IN_PARTS) === 0) return tilesOf(rom, bank | list, [0, 0, own]);
    return Array.from({ length: rom.byte(bank | list) }, (_, i) => (bank | list) + 2 + i * PART_BYTES).flatMap(
        part => {
            const drawing = bank | rom.word(part + 4);
            if (rom.word(drawing) === BEHIND) return [];
            return tilesOf(rom, drawing, [signed(rom.word(part), 16), signed(rom.word(part + 2), 16), own]);
        },
    );
}

/** Where the words are that the game draws of it into the picture behind the room. */
export function bodyOf(rom: Rom, stage: Stage, slot: number): number[] {
    const list = stage.word(slot, DRAWN.parts);
    if (list < NEVER_A_LIST || (stage.word(slot, DRAWN.more) & IN_PARTS) === 0) return [];
    const bank = (stage.word(slot, DRAWN.bank) & 0xff) << 16;
    return Array.from({ length: rom.byte(bank | list) }, (_, i) => (bank | list) + 2 + i * PART_BYTES)
        .map(part => bank | rom.word(part + 4))
        .filter(drawing => rom.word(drawing) === BEHIND)
        .map(drawing => drawing + 2);
}

/** Draws a living thing's tiles. Each has nine bits here, and its colours start one bit further on. */
export function spriteDrawer(stage: Stage, colours: Uint8Array, into: Picture) {
    const draw = tileDrawer({ vram: stage.vram, base: THEIR_TILES, colours }, into);
    return (word: number, x: number, y: number): void =>
        draw((word & (NUMBER | TURN_X | TURN_Y)) | (((word >> 9) & 7) << 10), x, y);
}

const paintedIn = ({ pixels }: Picture): number =>
    pixels.filter((value, i) => i % 4 === 3 && value !== 0).length;

/* the golden statue is another colour until it gets up: the two rows it fights in, at full health */
const GOLDEN = { kind: 0xef7f, firstRow: 1, rows: [0x8480f2, 0x8481f2] } as const;

/* one can start dark, and brighten as its fight begins: its own row is as its record has it */
export function coloursOf(rom: Rom, stage: Stage, slot: number): Uint8Array {
    const colours = stage.colours();
    const kind = stage.word(slot, 0);
    const putRow = (row: number, from: number): void => {
        for (let i = 0; i < COLOURS_A_ROW; i++)
            for (let c = 0; c < 3; c++)
                colours[(row * COLOURS_A_ROW + i) * 4 + c] = channelOf(rom.word(from + i * 2), c);
    };
    if (kind === GOLDEN.kind) {
        GOLDEN.rows.forEach((from, i) => putRow(GOLDEN.firstRow + i, from));
        return colours;
    }
    if (!stage.bringsColours(kind)) return colours;
    const record = ROM.enemies | kind;
    const from = (rom.byte(record + ENEMY_RECORD.bank) << 16) | rom.word(record + ENEMY_RECORD.colours);
    putRow((stage.word(slot, DRAWN.colours) >> ROW_AT) & 7, from);
    return colours;
}

/** Tiles that are drawn the same way. */
export interface Layer {
    readonly tiles: readonly Tile[];
    readonly drawer: (into: Picture) => (word: number, x: number, y: number) => void;
}

/** One picture, as big as what is in it, of layers and of tiles whose first is in front. */
export function composed(layers: readonly Layer[]): Picture | undefined {
    const all = layers.flatMap(({ tiles }) => tiles);
    if (all.length === 0) return undefined;
    const across = extent(all.map(t => t.x), 'its tiles');
    const down = extent(all.map(t => t.y), 'its tiles');
    const picture = blankPicture(across.max - across.min + TILE_PX, down.max - down.min + TILE_PX);
    for (const { tiles, drawer } of [...layers].reverse()) {
        const draw = drawer(picture);
        for (const { x, y, word } of [...tiles].reverse()) draw(word, x - across.min, y - down.min);
    }
    return paintedIn(picture) < FEWEST_PIXELS ? undefined : picture;
}

/** One of those in the room as a layer, as far from another of them as it stands. */
export function layerOf(rom: Rom, stage: Stage, slot: number, from = slot): Layer {
    const [left, top] = [ENEMY.x, ENEMY.y].map(at => stage.word(slot, at) - stage.word(from, at));
    return {
        tiles: drawingOf(rom, stage, slot).map(({ x, y, word }) => ({
            x: x + (left ?? 0),
            y: y + (top ?? 0),
            word,
        })),
        drawer: into => spriteDrawer(stage, coloursOf(rom, stage, slot), into),
    };
}

interface Scene {
    readonly room: Room;
    readonly state: RoomState;
    readonly kinds: ReadonlySet<number>;
}

/** Few rooms with everybody in them: each time the one with the most who are still to be drawn. */
function* scenes(rom: Rom, rooms: readonly Room[], left: ReadonlySet<number>): Generator<Scene> {
    const waiting = new Set<Scene>(
        rooms.flatMap(room =>
            room.states.map(state => ({ room, state, kinds: new Set(beingsIn(rom, state).map(b => b.id)) })),
        ),
    );
    for (;;) {
        let best: Scene | undefined;
        let most = 0;
        for (const scene of waiting) {
            const has = [...scene.kinds].filter(kind => left.has(kind)).length;
            if (has === 0) waiting.delete(scene);
            if (has > most) [best, most] = [scene, has];
        }
        if (!best) return;
        waiting.delete(best);
        yield best;
    }
}

function drawScene(rom: Rom, stage: Stage, left: Set<number>, found: Map<number, Picture>): void {
    const seen = new Set<number>();
    for (let slot = 0; slot < SLOTS; slot++) {
        const kind = stage.word(slot, 0);
        if (!left.has(kind)) continue;
        const picture = composed([layerOf(rom, stage, slot)]);
        if (!picture) continue;
        seen.add(kind);
        /* some are of several parts, each one of the 32: the most to see is the body */
        const other = found.get(kind);
        if (!other || paintedIn(picture) > paintedIn(other)) found.set(kind, picture);
    }
    for (const kind of seen) left.delete(kind);
}

/** The picture of each enemy, by its key. One that is never seen in its rooms has none. */
export function drawEnemies(
    cartridge: Uint8Array,
    rom: Rom,
    rooms: readonly Room[],
    wanted: ReadonlyMap<number, string> = WANTED,
): Map<string, Picture> {
    const left = new Set(wanted.keys());
    const found = new Map<number, Picture>();
    for (const { room, state, kinds } of scenes(rom, rooms, left)) {
        const stage = new Stage(cartridge, rom, room, state);
        for (let turn = 0; turn < TURNS && [...kinds].some(kind => left.has(kind)); turn++) {
            stage.turn();
            drawScene(rom, stage, left, found);
        }
    }
    return new Map([...found].map(([kind, picture]) => [wanted.get(kind) ?? '', picture]));
}

export const pictureOutput = (key: string, picture: Picture): AssetOutput => ({
    kind: 'image',
    id: pictureId(key),
    purpose: 'actor',
    encoding: { format: 'webp', lossless: true },
    ...picture,
});
