import type { AssetOutput, Manual } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { blankPicture, TILE_PX, tileDrawer } from '../console/tiles.js';
import { ROM } from './addresses.js';
import { BLOCK_PX, SCREEN_BLOCKS } from './blocks.js';
import { readTileSet, RoomTiles } from './room-tiles.js';
import type { Rom } from './rom.js';
import { readLevel, type Room } from './rooms.js';

/*
 * What the game draws over play, for Ref's On screen page: a corner of the first room, with the
 * display over it as the game lays it out, from the player's cartridge. What she carries there is
 * made up: enough to show each part. No thing she can find is named, for the page is always shown.
 */

export const ON_SCREEN_ICON = 'on-screen';
export const SCREEN = { width: 256, height: 224 } as const;

const ROW_TILES = 32;
/* the top row, which never changes, and the three the game writes to */
const ROWS = 4;
const TILES_BYTES = 0x1000;
/* what stands in the open there: the screen of the landing site with ground and sky */
const CORNER = { x: 0, y: 4 } as const;

/* tile words: a tank with energy in it and one without */
const FULL_TANK = 0x2831;
const EMPTY_TANK = 0x3430;
/** what a tank holds: `cartridge.test.ts` reads it from the thing that gives one */
export const TANK_ENERGY = 100;
const TANKS = { have: 4, full: 2 } as const;
/* the colours of the one that is picked, in place of its own */
const COLOURS = 0x1c00;
const PICKED = 0x1000;
const BLACK = 0xff000000;

/* the small map: five squares by three, hers in the middle, cut from the area's own map */
const MAP = { column: 26, across: 5, down: 3, toMiddle: { x: 2, y: 1 } } as const;
const MAP_ROW = 0x20;
/* the area's map is two halves of this many words side by side */
const MAP_HALF = 0x400;
const NOT_WALKED = 0x2c1f;
const WALKED = 0x2800;
const HERS = 0x1c00;
const TILE_AND_TURNS = 0xc3ff;

type Section = Extract<Manual['sections'][number], { kind: 'onScreen' }>;
interface Part {
    readonly label: string;
    readonly text: string;
    /** where its number goes, in the game's pixels; none when the picture doesn't show it */
    readonly px?: readonly [x: number, y: number];
}

const PARTS: readonly Part[] = [
    { label: 'Tanks', px: [66, 7], text: `Each square is ${TANK_ENERGY} energy more. A dark one is empty.` },
    { label: 'Energy', px: [48, 46], text: 'What is left of the tank you are on. At nothing, with no square lit, you die. It beeps from 30 down.' },
    { label: 'Missiles', px: [84, 46], text: 'How many you have left. The picture comes with the first you find.' },
    { label: 'Super missiles', px: [116, 46], text: 'The same, for these. Some doors open to nothing less.' },
    { label: 'Power bombs', px: [148, 46], text: 'The same. Laid as a ball, and they fill the screen.' },
    { label: 'The map around you', px: [194, 16], text: 'The square that blinks is where you are. Coloured squares are where you have been; Start shows the whole area.' },
    { label: 'What you fire', text: 'The one that is lit up is what X fires. With none lit it is your beam.' },
    { label: 'Two empty places', text: 'Right of the bombs, for two things that you pick the same way. They stay empty until you find them.' },
    { label: 'AUTO', text: 'Beside the tanks once a reserve tank is set to work by itself. Lit: there is energy in it. Dark: it is empty.' },
    { label: 'What isn’t there', text: 'How much an enemy or a boss has left. Mabel’s Map says that.' },
];

export const ON_SCREEN: Section = {
    id: 'on-screen',
    title: 'On screen',
    kind: 'onScreen',
    picture: ON_SCREEN_ICON,
    callouts: PARTS.map(({ label, text, px }) => ({
        label,
        text,
        ...(px ? { at: [px[0] / SCREEN.width, px[1] / SCREEN.height] } : {}),
    })),
};

/** The small map as it is where the picture is: what lies beyond the room isn't walked yet. */
function mapAround(rom: Rom, room: Room): Array<readonly [column: number, row: number, word: number]> {
    const map = rom.long(ROM.areaMaps + room.area * 3);
    /* the map starts a row above the rooms' own count */
    const middle = { x: room.x + CORNER.x, y: room.y + CORNER.y + 1 };
    return Array.from({ length: MAP.across * MAP.down }, (_, i) => {
        const [column, row] = [i % MAP.across, Math.floor(i / MAP.across)];
        const x = middle.x + column - MAP.toMiddle.x;
        const y = middle.y + row - MAP.toMiddle.y;
        const isMiddle = x === middle.x && y === middle.y;
        const isWalked = x >= room.x && y <= middle.y;
        const word = rom.word(map + ((x >> 5) * MAP_HALF + y * MAP_ROW + (x % MAP_ROW)) * 2);
        const drawn = isWalked ? (word & TILE_AND_TURNS) | WALKED : NOT_WALKED;
        return [MAP.column + column, 1 + row, isMiddle ? drawn | HERS : drawn] as const;
    });
}

/** The display's four rows of tile words, with something in every part of it. */
export function display(rom: Rom, room: Room): number[] {
    const words = Array.from({ length: ROW_TILES * ROWS }, (_, i) => rom.word(ROM.display + i * 2));
    const at = (column: number, row: number) => row * ROW_TILES + column;
    for (let tank = 0; tank < TANKS.have; tank++)
        words[at(1 + tank, 2)] = tank < TANKS.full ? FULL_TANK : EMPTY_TANK;
    const number = (column: number, digits: readonly number[]) =>
        digits.forEach((digit, i) => {
            words[at(column + i, 3)] = rom.word(ROM.displayDigits + digit * 2);
        });
    const icon = (address: number, column: number, across: number, isPicked = false) => {
        for (let i = 0; i < across * 2; i++) {
            const word = rom.word(address + i * 2);
            words[at(column + (i % across), 1 + Math.floor(i / across))] = isPicked
                ? (word & ~COLOURS) | PICKED
                : word;
        }
    };
    number(6, [5, 0]);
    icon(ROM.displayMissiles, 10, 3, true);
    number(10, [0, 3, 0]);
    icon(ROM.displaySupers, 14, 2);
    number(14, [1, 0]);
    icon(ROM.displayBombs, 17, 2);
    number(17, [0, 5]);
    for (const [column, row, word] of mapAround(rom, room)) words[at(column, row)] = word;
    return words;
}

export const firstRoomOf = (rooms: readonly Room[]): Room =>
    need(
        rooms.find(r => r.id === (ROM.landingSite & 0xffff)),
        'the cartridge has no landing site',
    );

export function onScreenPicture(rom: Rom, rooms: readonly Room[]): AssetOutput {
    const room = firstRoomOf(rooms);
    const set = readTileSet(rom, room.state.tileSet, room.area);
    const tiles = new RoomTiles(rom, room, readLevel(rom, room.state.level), set);
    const picture = blankPicture(SCREEN.width, SCREEN.height);
    const pixels = new Uint32Array(picture.pixels.buffer);
    for (let i = 0; i < pixels.length; i++) {
        const [x, y] = [i % SCREEN.width, Math.floor(i / SCREEN.width)];
        const column = CORNER.x * SCREEN_BLOCKS + Math.floor(x / BLOCK_PX);
        const row = CORNER.y * SCREEN_BLOCKS + Math.floor(y / BLOCK_PX);
        const block = tiles.block(row * room.width * SCREEN_BLOCKS + column);
        pixels[i] = block[(y % BLOCK_PX) * BLOCK_PX + (x % BLOCK_PX)] ?? 0;
    }
    /* nothing of the room shows behind the display */
    pixels.fill(BLACK, 0, ROWS * TILE_PX * SCREEN.width);
    const letters = {
        vram: rom.part(ROM.displayTiles, TILES_BYTES),
        base: 0,
        colours: new Uint8Array(set.colours.buffer),
        depth: 2 as const,
    };
    const draw = tileDrawer(letters, picture);
    display(rom, room).forEach((word, i) =>
        draw(word, (i % ROW_TILES) * TILE_PX, Math.floor(i / ROW_TILES) * TILE_PX),
    );
    return {
        kind: 'image',
        id: ON_SCREEN_ICON,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...picture,
    };
}
