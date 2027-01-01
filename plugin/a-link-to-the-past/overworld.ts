import { Machine } from '../console/machine.js';
import { blankPicture, coloursAt, TILE_PX, tileDrawer, type Picture } from '../console/tiles.js';
import { RAM, ROM, ROUTINE, SAVE } from './addresses.js';
import { DARK, SCREEN_PX, SCREENS_ACROSS, WORLD_PX } from './overworld-size.js';

/*
 * The two worlds, area by area, as the cartridge's own loader makes them: it is run on the player's
 * cartridge (console/), and what it leaves in memory is drawn. Nothing of a world is known here but
 * that it is 8 screens by 8.
 */

const SCREENS = SCREENS_ACROSS * SCREENS_ACROSS;

const BLOCK_PX = 16;
/** blocks to a row of the loader's own map, whatever the area's size */
const BLOCKS_A_ROW = 64;
/* both worlds as they stand once the story is under way: no rain, and no guards at the start */
const STORY_STARTED = 3;
const MOON_PEARL = 0x17;
const HEALTH_AT_START = 24;
/* the module that loads an area */
const LOADING_AREA = 8;
/* which of the screen chip's tile sheets an area starts from; the mountain's are its own */
const SHEETS = 0x5a;
const MOUNTAIN_SHEETS = 0x58;
const MOUNTAIN_AREAS: ReadonlySet<number> = new Set([3, 5, 7]);
/* the sheets of the moving tiles, the people and the hero's own */
const SHEET_SLOTS = [
    [0xab4, 0],
    [0xab5, 3],
    [0xab8, 7],
] as const;
const ANIMATED_BYTES = 0x400;
const ANIMATED_IN_VRAM = 0x7800;
export const TILES_IN_VRAM = 0x4000;
export const HEART_PIECE = 0xeb;
const LIST_END = 0xff;

export interface Area {
    readonly index: number;
    /** its top left corner in its world, in the game's pixels */
    readonly left: number;
    readonly top: number;
    /** its width and height: one screen, or two */
    readonly sizePx: number;
}

const read16 = (machine: Machine, address: number): number =>
    machine.read(address) | (machine.read(address + 1) << 8);

/** A world's areas: the first screen of each. */
export function areasOf(rom: Uint8Array, world: 0 | typeof DARK): Area[] {
    const machine = new Machine(rom);
    const claimed = new Set<number>();
    const areas: Area[] = [];
    for (let screen = 0; screen < SCREENS; screen++) {
        if (claimed.has(screen)) continue;
        const isSmall = machine.read(ROM.isSmallArea + world + screen) !== 0;
        if (!isSmall)
            for (const by of [1, SCREENS_ACROSS, SCREENS_ACROSS + 1]) claimed.add(screen + by);
        areas.push({
            index: world + screen,
            left: (screen % SCREENS_ACROSS) * SCREEN_PX,
            top: Math.floor(screen / SCREENS_ACROSS) * SCREEN_PX,
            sizePx: isSmall ? SCREEN_PX : SCREEN_PX * 2,
        });
    }
    return areas;
}

function setAll(machine: Machine, values: ReadonlyArray<readonly [number, number]>): void {
    for (const [offset, value] of values) machine.wram[offset] = value;
}

/** The console with one area loaded by the cartridge itself. */
export function loadArea(rom: Uint8Array, index: number): Machine {
    const machine = new Machine(rom);
    setAll(machine, [
        [RAM.save + SAVE.healthMax, HEALTH_AT_START],
        [RAM.save + SAVE.health, HEALTH_AT_START],
        [RAM.save + SAVE.progress, STORY_STARTED],
        [RAM.save + SAVE.items + MOON_PEARL, 1],
        [RAM.save + SAVE.dark, index & DARK],
        [RAM.module, LOADING_AREA],
        ...SHEET_SLOTS,
        [RAM.area, index],
        [RAM.areaShown, index],
    ]);
    const sheets = MOUNTAIN_AREAS.has(index & (DARK - 1)) ? MOUNTAIN_SHEETS : SHEETS;
    machine.run(ROUTINE.beingsOfAreas);
    machine.run(ROUTINE.loadArea);
    machine.run(ROUTINE.loadSheets, { y: sheets, bank: 0 });
    machine.run(ROUTINE.loadTiles, { bank: 0 });
    machine.run(ROUTINE.loadColours);
    machine.wram[0] = machine.wram[RAM.beingColours + index] ?? 0;
    machine.run(ROUTINE.areaColours, { a: machine.read(ROM.areaColourSet + index) });
    machine.run(ROUTINE.backColours);
    machine.run(ROUTINE.finishColours);
    machine.run(ROUTINE.openGround);
    machine.run(ROUTINE.drawArea, { bank: 2 });
    machine.vram.set(
        machine.wram.subarray(RAM.animatedTiles, RAM.animatedTiles + ANIMATED_BYTES),
        ANIMATED_IN_VRAM,
    );
    return machine;
}

/** the part of a tilemap word that says which tile it is */
export const TILE_NUMBER = 0x1ff;

/** Calls `at` with each tile of a loaded area: its tilemap word, and where it is in the world. */
export function eachTile(
    machine: Machine,
    area: Area,
    at: (word: number, x: number, y: number) => void,
): void {
    const blocks = area.sizePx / BLOCK_PX;
    for (let i = 0; i < blocks * blocks; i++) {
        const [column, row] = [i % blocks, Math.floor(i / blocks)];
        const block = machine.word(RAM.areaMap + (row * BLOCKS_A_ROW + column) * 2);
        for (let quarter = 0; quarter < 4; quarter++)
            at(
                read16(machine, ROM.map16 + block * 8 + quarter * 2),
                area.left + column * BLOCK_PX + (quarter & 1) * TILE_PX,
                area.top + row * BLOCK_PX + (quarter >> 1) * TILE_PX,
            );
    }
}

export const GROUND_ACROSS = WORLD_PX / TILE_PX;

export interface World {
    readonly picture: Picture;
    /** how each 8 by 8 tile of the world behaves: the game's own number for it */
    readonly ground: Uint8Array;
}

export const blankWorld = (): World => ({
    picture: blankPicture(WORLD_PX, WORLD_PX),
    ground: new Uint8Array(GROUND_ACROSS * GROUND_ACROSS),
});

/** Draws a loaded area into its world. */
export function drawArea(machine: Machine, area: Area, { picture, ground }: World): void {
    const colours = coloursAt(machine, RAM.colours);
    const back = colours.subarray(0, 4);
    for (let y = area.top; y < area.top + area.sizePx; y++)
        for (let x = area.left; x < area.left + area.sizePx; x++)
            picture.pixels.set(back, (y * picture.width + x) * 4);
    const draw = tileDrawer({ vram: machine.vram, base: TILES_IN_VRAM, colours }, picture);
    eachTile(machine, area, (word, x, y) => {
        draw(word, x, y);
        ground[(y / TILE_PX) * GROUND_ACROSS + x / TILE_PX] = machine.read(
            ROM.ground + (word & TILE_NUMBER),
        );
    });
}

export interface HeartPiece {
    readonly area: number;
    readonly x: number;
    readonly y: number;
}

interface Thing {
    readonly kind: number;
    readonly x: number;
    readonly y: number;
}

/** What one of the cartridge's lists stands in an area, from the area's corner. */
export function thingsOf(machine: Machine, table: number, area: number): Thing[] {
    const things = [];
    let at = (table & 0xff0000) | read16(machine, table + area * 2);
    for (; machine.read(at) !== LIST_END; at += 3)
        things.push({
            kind: machine.read(at + 2),
            /* a thing's place is its top left, in blocks */
            x: (machine.read(at + 1) + 0.5) * BLOCK_PX,
            y: (machine.read(at) + 0.5) * BLOCK_PX,
        });
    return things;
}

/** Everything the cartridge's lists stand in an area, at every stage of the story. */
export const thingsIn = (machine: Machine, { index, left, top }: Area): Thing[] =>
    ROM.areaThings.flatMap(table =>
        thingsOf(machine, table, index).map(({ kind, x, y }) => ({
            kind,
            x: left + x,
            y: top + y,
        })),
    );

/** The heart pieces lying in the open in these areas, once each. */
export function heartPiecesOf(rom: Uint8Array, areas: readonly Area[]): HeartPiece[] {
    const machine = new Machine(rom);
    const found = new Map<string, HeartPiece>();
    for (const area of areas)
        for (const { kind, x, y } of thingsIn(machine, area))
            if (kind === HEART_PIECE)
                found.set(`${area.index}:${x}:${y}`, { area: area.index, x, y });
    return [...found.values()];
}
