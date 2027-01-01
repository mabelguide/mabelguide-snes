import { Machine } from '../console/machine.js';
import { coloursAt, TILE_PX, tileDrawer, type Picture } from '../console/tiles.js';
import { RAM, ROM, ROUTINE, SAVE } from './addresses.js';
import { ROOM_PX } from './palaces.js';

/*
 * A room under a roof, as the cartridge's own loader makes it: run on the player's cartridge, with
 * nothing in it opened or moved yet.
 */

export const TILES_ACROSS = ROOM_PX / TILE_PX;
const TILES = TILES_ACROSS * TILES_ACROSS;

const HEALTH_AT_START = 24;
/* past the start, whose rooms have its own guards and darkness */
const STORY_STARTED = 2;
const PLAYING_INDOORS = 6;
const ANIMATED_BYTES = 0x400;
const ANIMATED_IN_VRAM = 0x7600;
const TILES_IN_VRAM = 0x4000;
/* the lower layer isn't drawn; it lies over the other */
const LAYERS = { upperOnly: 0, lowerOver: 3 } as const;
const PRIORITY = 0x2000;
const OPAQUE = [0, 0, 0, 255];

/** The console with a room loaded, come into by one of the ways into its dungeon. */
export function loadRoom(rom: Uint8Array, room: number, entrance: number): Machine {
    const machine = new Machine(rom);
    const { wram } = machine;
    const setWord = (offset: number, value: number) => wram.set([value & 0xff, value >> 8], offset);
    wram[RAM.save + SAVE.healthMax] = HEALTH_AT_START;
    wram[RAM.save + SAVE.health] = HEALTH_AT_START;
    wram[RAM.save + SAVE.progress] = STORY_STARTED;
    wram[RAM.module] = PLAYING_INDOORS;
    wram[RAM.indoors] = 1;
    wram[RAM.entrance] = entrance;
    machine.run(ROUTINE.enter);
    setWord(RAM.room, room);
    setWord(RAM.roomLoaded, room);
    wram[RAM.submodule] = 0;
    machine.run(ROUTINE.loadRoom, { bank: 0 });
    return machine;
}

/** The room's tiles and colours, put where its layers look for them. */
export function dress(machine: Machine): void {
    const { wram, vram } = machine;
    const sheets = machine.read(ROM.roomSheets + (wram[RAM.tileSet] ?? 0));
    machine.run(ROUTINE.loadRoomSheets, { y: sheets, bank: 0 });
    machine.run(ROUTINE.loadTiles, { bank: 0 });
    machine.run(ROUTINE.loadRoomColours, { bank: 2 });
    vram.set(
        wram.subarray(RAM.animatedTiles, RAM.animatedTiles + ANIMATED_BYTES),
        ANIMATED_IN_VRAM,
    );
}

/** Whether a tile of the room is in a quarter of it that is shown. */
export const isShown = (quarters: readonly boolean[], tile: number): boolean => {
    const half = TILES_ACROSS / 2;
    const [column, row] = [tile % TILES_ACROSS, Math.floor(tile / TILES_ACROSS)];
    return quarters[(row < half ? 0 : 2) + (column < half ? 0 : 1)] ?? false;
};

/** Draws a loaded room's quarters with its top left corner at `left`, `top` of the picture. */
export function drawRoom(
    machine: Machine,
    quarters: readonly boolean[],
    into: { picture: Picture; left: number; top: number },
): void {
    dress(machine);
    const { picture, left, top } = into;
    const colours = coloursAt(machine, RAM.colours);
    const draw = tileDrawer({ vram: machine.vram, base: TILES_IN_VRAM, colours }, picture);
    const shown = Array.from({ length: TILES }, (_, i) => i).filter(i => isShown(quarters, i));
    const at = (tile: number): [x: number, y: number] => [
        left + (tile % TILES_ACROSS) * TILE_PX,
        top + Math.floor(tile / TILES_ACROSS) * TILE_PX,
    ];
    for (const tile of shown) {
        const [x, y] = at(tile);
        for (let i = 0; i < TILE_PX * TILE_PX; i++)
            picture.pixels.set(
                OPAQUE,
                ((y + (i >> 3)) * picture.width + x + (i % TILE_PX)) * OPAQUE.length,
            );
    }
    const drawLayer = (layer: number) => {
        for (const priority of [0, PRIORITY])
            for (const tile of shown) {
                const word = machine.word(layer + tile * 2);
                if ((word & PRIORITY) !== priority) continue;
                const [x, y] = at(tile);
                draw(word, x, y);
            }
    };
    const order = machine.wram[RAM.layers];
    if (order !== LAYERS.upperOnly && order !== LAYERS.lowerOver) drawLayer(RAM.lowerLayer);
    drawLayer(RAM.upperLayer);
    if (order === LAYERS.lowerOver) drawLayer(RAM.lowerLayer);
}

/** How each tile of a loaded room behaves: the game's own number for it, 64 to a row. */
export function behaviourOf(machine: Machine): Uint8Array {
    machine.run(ROUTINE.behaviourOfTiles, { bank: 0 });
    machine.run(ROUTINE.behaviourOfTileSet, { bank: 0 });
    machine.run(ROUTINE.behaviourOfRoom, { bank: 0 });
    return machine.wram.slice(RAM.behaviour, RAM.behaviour + TILES);
}
