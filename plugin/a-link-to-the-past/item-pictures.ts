import type { AssetOutput } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import {
    blankPicture,
    coloursAt,
    TILE_PX,
    tileDrawer,
    type Picture,
    type TileSet,
} from '../console/tiles.js';
import { RAM, ROM, ROUTINE } from './addresses.js';
import { ITEMS, PICTURE_LEVELS } from './items.js';
import { loadArea } from './overworld.js';

/* The things in Items, each as the game's own menu draws it: from the player's cartridge. */

const WORD_BYTES = 2;
/* a picture is two tiles by two */
const ACROSS = 2;
const LEVEL_BYTES = ACROSS * ACROSS * WORD_BYTES;
/* where the menus' tiles go in the picture chip's memory */
export const MENU_TILES_AT = 0xe000;
/* a heart with three of its four pieces: with fewer it reads as an empty one */
const HEART_LEVEL = 3;
const RGBA = 4;

/* The menu's page is black, and so is the square each picture is in: from the edges in, it goes. */
function cutOut({ width, height, pixels }: Picture): void {
    const isPage = (x: number, y: number) => {
        const at = (y * width + x) * RGBA;
        return pixels[at + 3] !== 0 && pixels.subarray(at, at + 3).every(c => c === 0);
    };
    const all = Array.from({ length: width * height }, (_, i) => [
        i % width,
        Math.floor(i / width),
    ]);
    const left = all.filter(
        ([x = 0, y = 0]) => x === 0 || y === 0 || x === width - 1 || y === height - 1,
    );
    for (let next = left.pop(); next; next = left.pop()) {
        const [x = 0, y = 0] = next;
        if (x < 0 || y < 0 || x >= width || y >= height || !isPage(x, y)) continue;
        pixels[(y * width + x) * RGBA + 3] = 0;
        left.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
}

const listOf: Readonly<Record<string, number>> = ROM.itemPictures;

function addressOf(id: string): number | undefined {
    const place = PICTURE_LEVELS.get(id);
    if (!place) return undefined;
    const list = need(listOf[place.of], `no list of pictures for ${id}`);
    return list + place.level * LEVEL_BYTES;
}

export function itemPictures(rom: Uint8Array): AssetOutput[] {
    /* any area: loading one is what puts the menus' colours in their place */
    const machine = loadArea(rom, 0);
    machine.run(ROUTINE.loadMenuTiles, { bank: 0 });
    const set: TileSet = {
        vram: machine.vram,
        base: MENU_TILES_AT,
        colours: coloursAt(machine, RAM.colours),
        depth: 2,
    };
    const draw = (id: string, address: number, columns: number, rows: number): AssetOutput => {
        const picture = blankPicture(columns * TILE_PX, rows * TILE_PX);
        const drawTile = tileDrawer(set, picture);
        for (let i = 0; i < columns * rows; i++) {
            const at = address + i * WORD_BYTES;
            const word = machine.read(at) | (machine.read(at + 1) << 8);
            drawTile(word, (i % columns) * TILE_PX, Math.floor(i / columns) * TILE_PX);
        }
        cutOut(picture);
        const encoding = { format: 'webp', lossless: true } as const;
        return { kind: 'image', id, purpose: 'icon', encoding, ...picture };
    };
    const { rupee, bomb, arrow, small_key: key } = ROM.signs;
    return [
        ...ITEMS.flatMap(({ id }) => {
            const address = addressOf(id);
            return address === undefined ? [] : [draw(id, address, ACROSS, ACROSS)];
        }),
        draw(
            'heart_piece',
            ROM.itemPictures.heart_piece + HEART_LEVEL * LEVEL_BYTES,
            ACROSS,
            ACROSS,
        ),
        draw('rupee', rupee, 1, 1),
        draw('bomb', bomb, ACROSS, 1),
        draw('arrow', arrow, ACROSS, 1),
        draw('small_key', key, 1, 1),
    ];
}
