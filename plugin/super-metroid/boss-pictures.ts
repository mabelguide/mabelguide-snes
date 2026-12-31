import type { Picture } from '../console/tiles.js';
import { channelOf, tileDrawer, TILE_PX } from '../console/tiles.js';
import { ENEMY, THROWN } from './addresses.js';
import {
    bodyOf,
    composed,
    coloursOf,
    drawEnemies,
    layerOf,
    spriteDrawer,
    tilesOf,
    type Layer,
    type Tile,
} from './enemy-pictures.js';
import type { Rom } from './rom.js';
import { readTileSet } from './room-tiles.js';
import { beingsIn, type Room } from './rooms.js';
import { SLOTS, Stage } from './stage.js';

/*
 * The bosses' pictures, from the player's cartridge. Five are drawn as every enemy is. Four are too
 * big for that: the game draws the body into the picture behind the room, from tiles the room
 * brings, and the limbs over it. The last is a head with a tail of things thrown after it.
 */

/** How a boss is drawn whose whole body is a moving thing, by the key of its page. */
const WHOLE: ReadonlyMap<number, string> = new Map([
    [0xdf3f, 'spore_spawn'],
    [0xe17f, 'ridley'],
    [0xeeff, 'bomb_torizo'],
    [0xef7f, 'golden_torizo'],
    [0xec3f, 'mother_brain'],
]);

interface Big {
    readonly key: string;
    readonly kind: number;
    /** where the middle of it is in the picture behind, in pixels */
    readonly middle: readonly [x: number, y: number];
    /** the parts of it that are kinds of their own, drawn over it or into the picture behind */
    readonly limbs: readonly number[];
    /** the picture's words, packed a screen at a time, where no drawing of its own has them */
    readonly packed?: readonly number[];
    /** its row of colours, where the fight brings it in and the room has another: named here */
    readonly colours?: number;
}

const BIG: readonly Big[] = [
    { key: 'kraid', kind: 0xe2bf, middle: [56, 152], limbs: [0xe2ff, 0xe3ff], packed: [0xb9fa38, 0xb9fe3e] },
    { key: 'phantoon', kind: 0xe4bf, middle: [40, 40], limbs: [0xe4ff, 0xe53f, 0xe57f], colours: 0xa7dc58 },
    { key: 'draygon', kind: 0xde3f, middle: [62, 64], limbs: [0xde7f, 0xdebf, 0xdeff] },
    { key: 'crocomire', kind: 0xddbf, middle: [51, 67], limbs: [] },
];
const BOTWOON = { key: 'botwoon', kind: 0xf293 };

const TURNS = 30;
/* the picture behind: 32 tiles across, its words from here on in work RAM */
const ACROSS = 32;
const WORDS_AT = 0x2000;
/* one screen of words: a packed part goes on past it with nothing */
const SCREEN_BYTES = 0x800;
const EMPTY = 0x338;
const TILE = 0x3ff;
const LAST = 0xffff;
const LAST_ROW = 7 * 16;
const COLOURS_A_ROW = 16;

const SLOT_LIST = Array.from({ length: SLOTS }, (_, slot) => slot);

/** The words of the picture behind: runs of them, each with where it goes. */
function wordsFrom(rom: Rom, lists: readonly number[]): Map<number, number> {
    const words = new Map<number, number>();
    for (const list of lists)
        for (let at = list; rom.word(at) !== LAST; ) {
            const to = (rom.word(at) - WORDS_AT) / 2;
            const count = rom.word(at + 2);
            at += 4;
            for (let i = 0; i < count; i++, at += 2) words.set(to + i, rom.word(at));
        }
    return words;
}

function wordsPacked(rom: Rom, parts: readonly number[]): Map<number, number> {
    const bytes = parts.flatMap(part => [...rom.unpack(part).subarray(0, SCREEN_BYTES)]);
    return new Map(
        Array.from({ length: bytes.length / 2 }, (_, i) => [
            i,
            (bytes[i * 2] ?? 0) | ((bytes[i * 2 + 1] ?? 0) << 8),
        ]),
    );
}

const placed = (words: ReadonlyMap<number, number>, [left, top]: Big['middle']): Tile[] =>
    [...words].flatMap(([at, word]) =>
        (word & TILE) === EMPTY
            ? []
            : [
                  {
                      x: (at % ACROSS) * TILE_PX - left,
                      y: Math.floor(at / ACROSS) * TILE_PX - top,
                      word,
                  },
              ],
    );

/** The room it is fought in, as it is while it lives there. */
const lairOf = (rom: Rom, rooms: readonly Room[], kind: number) =>
    rooms
        .flatMap(room => room.states.map(state => ({ room, state })))
        .find(({ state }) => beingsIn(rom, state).some(b => b.id === kind));

function drawBig(
    cartridge: Uint8Array,
    rom: Rom,
    rooms: readonly Room[],
    { kind, middle, limbs, packed, colours: named }: Big,
): Picture | undefined {
    const lair = lairOf(rom, rooms, kind);
    if (!lair) return undefined;
    const { room, state } = lair;
    const stage = new Stage(cartridge, rom, room, state);
    for (let turn = 0; turn < TURNS; turn++) stage.turn();
    const kindOf = (slot: number) => stage.word(slot, ENEMY.kind);
    const body = SLOT_LIST.find(slot => kindOf(slot) === kind);
    if (body === undefined) return undefined;
    const its = SLOT_LIST.filter(slot => slot === body || limbs.includes(kindOf(slot)));
    const words = packed
        ? wordsPacked(rom, packed)
        : wordsFrom(rom, its.flatMap(slot => bodyOf(rom, stage, slot)));
    const set = readTileSet(rom, state.tileSet, room.area);
    const colours = new Uint8Array(set.colours.slice().buffer);
    if (named !== undefined) {
        const from = (named & 0xff0000) | rom.word(named);
        for (let i = 0; i < COLOURS_A_ROW; i++)
            for (let c = 0; c < 3; c++)
                colours[(LAST_ROW + i) * 4 + c] = channelOf(rom.word(from + i * 2), c);
    }
    return composed([
        ...its.map(slot => layerOf(rom, stage, slot, body)),
        {
            tiles: placed(words, middle),
            drawer: into => tileDrawer({ vram: set.vram, base: 0, colours }, into),
        },
    ]);
}

/* the parts of the tail, and how long it is given to come out of its hole whole */
const TAIL = 13;
const LONGEST_WAIT = 1200;
/* it comes out head down: this much later it is stretched out, with its head up */
const STRETCHED_AFTER = 440;

function tailOf(rom: Rom, stage: Stage, head: number): Layer[] {
    const [x, y] = [stage.word(head, ENEMY.x), stage.word(head, ENEMY.y)];
    return Array.from({ length: THROWN.most }, (_, i) => THROWN.most - 1 - i).flatMap(index => {
        const drawing = stage.thrown(index, THROWN.drawing);
        if (stage.thrown(index, THROWN.kind) !== THROWN.botwoonsTail || drawing <= THROWN.noDrawing)
            return [];
        const look = stage.thrown(index, THROWN.look);
        const own = (word: number) => ((look & 0xff00) | ((look & 0xff) + word)) & 0xffff;
        const left = stage.thrown(index, THROWN.x) - x;
        const top = stage.thrown(index, THROWN.y) - y;
        const tiles = tilesOf(rom, THROWN.drawings | drawing, [left, top, own]);
        return [{ tiles, drawer: into => spriteDrawer(stage, coloursOf(rom, stage, head), into) }];
    });
}

function drawBotwoon(cartridge: Uint8Array, rom: Rom, rooms: readonly Room[]): Picture | undefined {
    const lair = lairOf(rom, rooms, BOTWOON.kind);
    if (!lair) return undefined;
    const stage = new Stage(cartridge, rom, lair.room, lair.state);
    let whole = -1;
    for (let turn = 0; turn < LONGEST_WAIT; turn++) {
        stage.turn();
        stage.fly();
        const head = SLOT_LIST.find(slot => stage.word(slot, ENEMY.kind) === BOTWOON.kind);
        if (head === undefined) return undefined;
        const tail = tailOf(rom, stage, head);
        if (whole < 0 && tail.length === TAIL) whole = turn;
        if (whole >= 0 && turn >= whole + STRETCHED_AFTER && tail.length === TAIL)
            return composed([layerOf(rom, stage, head), ...tail]);
    }
    return undefined;
}

/** The picture of each boss, by its key. One who is in no room here has none. */
export function drawBosses(
    cartridge: Uint8Array,
    rom: Rom,
    rooms: readonly Room[],
): Map<string, Picture> {
    const drawn = [
        ...BIG.map(big => [big.key, drawBig(cartridge, rom, rooms, big)] as const),
        [BOTWOON.key, drawBotwoon(cartridge, rom, rooms)] as const,
    ];
    return new Map([
        ...drawEnemies(cartridge, rom, rooms, WHOLE),
        ...drawn.flatMap(([key, picture]) => (picture ? [[key, picture] as const] : [])),
    ]);
}
