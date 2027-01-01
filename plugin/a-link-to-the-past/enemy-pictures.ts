import { extent, type AssetOutput } from '@mabelguide/sdk';
import type { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { blankPicture, coloursAt, TILE_PX, tileDrawer, type Picture } from '../console/tiles.js';
import { BEING, RAM, ROUTINE } from './addresses.js';
import { ENEMIES, type Enemy } from './enemy-list.js';
import type { Home } from './enemy-places.js';
import { loadArea } from './overworld.js';
import { dress, loadRoom } from './palace-rooms.js';

/*
 * Each enemy as the game draws it, from the player's cartridge: a place it lives in is loaded, it is
 * put there alone, and the cartridge's own routine for it is run until there is something to see.
 */

/** The picture of one it could be drawn of, by the enemy's key. */
export const pictureId = (key: string): string => `enemy-${key}`;

const SLOTS = 16;
const ABOUT_TO_BE = 8;
const PLAYING = { open: 0x09, indoors: 0x07 } as const;
const MIDDLE = 8;
/* where he stands, and what is on the screen, from where it is */
const HE_IS = { x: -60, y: 60 } as const;
const SCREEN_IS = { x: -128, y: -112 } as const;
const TURNS = 40;

/* the list of what the console draws: four bytes each, then one more each */
const PARTS = { at: 0x800, more: 0xa20, count: 128, bytes: 4 } as const;
const OFF_SCREEN = 0xf0;
const BELOW_SCREEN = 0xe8;
const THEIR_TILES = 0x8000;
const THEIR_COLOURS = 128 * 4;
/* the shadow under it, which is no part of it */
const SHADOW = 0x6c;
const BIG_PX = 16;
/* wider than this and it isn't one enemy but what it threw */
const MOST_PX = 200;
/* less than this is a speck of it */
const FEWEST_PIXELS = 20;

interface Part {
    readonly x: number;
    readonly y: number;
    readonly tile: number;
    readonly flags: number;
    readonly isBig: boolean;
}

function partsOf({ wram }: Machine): Part[] {
    const at = (offset: number): number => wram[offset] ?? 0;
    return Array.from({ length: PARTS.count }, (_, i) => {
        const part = PARTS.at + i * PARTS.bytes;
        const more = at(PARTS.more + i);
        const across = at(part) | ((more & 1) << 8);
        const down = at(part + 1);
        return {
            down,
            /* past the left and the top edge it goes on from the other side */
            x: across >= 384 ? across - 512 : across,
            y: down >= 0xf8 ? down - 256 : down,
            tile: at(part + 2),
            flags: at(part + 3),
            isBig: (more & 2) !== 0,
        };
    }).filter(({ down, tile }) => !(down >= BELOW_SCREEN && down < 0xf8) && tile !== SHADOW);
}

const paintedIn = ({ pixels }: Picture): number =>
    pixels.filter((value, i) => i % 4 === 3 && value !== 0).length;

/* the tilemap word for one of the four tiles of a big part, or for the one of a small one */
function wordOf({ tile, flags, isBig }: Part, n: number): number {
    const [turnX, turnY] = [(flags >> 6) & 1, (flags >> 7) & 1];
    const [column, row] = isBig ? [(n & 1) ^ turnX, (n >> 1) ^ turnY] : [0, 0];
    const number = ((tile | ((flags & 1) << 8)) + column + row * 16) & 0x1ff;
    return number | (((flags >> 1) & 7) << 10) | ((flags & 0xc0) << 8);
}

function drawn(machine: Machine): Picture | undefined {
    const parts = partsOf(machine);
    if (parts.length === 0) return undefined;
    const size = (part: Part) => (part.isBig ? BIG_PX : TILE_PX);
    const across = extent(parts.flatMap(p => [p.x, p.x + size(p)]), 'its parts');
    const down = extent(parts.flatMap(p => [p.y, p.y + size(p)]), 'its parts');
    const [width, height] = [across.max - across.min, down.max - down.min];
    if (width > MOST_PX || height > MOST_PX) return undefined;
    const picture = blankPicture(width, height);
    const colours = coloursAt(machine, RAM.colours).subarray(THEIR_COLOURS);
    const draw = tileDrawer({ vram: machine.vram, base: THEIR_TILES, colours }, picture);
    /* the first in the list is in front */
    for (const part of [...parts].reverse())
        for (let n = 0; n < (part.isBig ? 4 : 1); n++)
            draw(
                wordOf(part, n),
                part.x - across.min + (n & 1) * TILE_PX,
                part.y - down.min + (n >> 1) * TILE_PX,
            );
    return paintedIn(picture) < FEWEST_PIXELS ? undefined : picture;
}

function setWord({ wram }: Machine, offset: number, value: number): void {
    wram.set([value & 0xff, (value >> 8) & 0xff], offset);
}

/** Puts one of the kind where it lives, alone, with him beside it. */
function place(machine: Machine, { kind, at, x, y, enemy }: Home): void {
    const { wram } = machine;
    const isOpen = 'area' in at;
    wram[RAM.module] = isOpen ? PLAYING.open : PLAYING.indoors;
    wram[RAM.submodule] = 0;
    wram[RAM.indoors] = isOpen ? 0 : 1;
    const near = enemy.look?.near;
    setWord(machine, RAM.x, x + (near === undefined ? HE_IS.x : -near));
    setWord(machine, RAM.y, y + (near === undefined ? HE_IS.y : MIDDLE));
    setWord(machine, RAM.screenX, x + SCREEN_IS.x);
    setWord(machine, RAM.screenY, y + SCREEN_IS.y);
    wram.fill(0, BEING.state, BEING.state + SLOTS);
    wram[BEING.state] = ABOUT_TO_BE;
    wram[BEING.kind] = kind;
    const [left, top] = [x - MIDDLE, y - MIDDLE];
    wram[BEING.xLow] = left & 0xff;
    wram[BEING.xHigh] = left >> 8;
    wram[BEING.yLow] = top & 0xff;
    wram[BEING.yHigh] = top >> 8;
}

/** One turn of the game for it alone: what it draws is then in the console's list. */
function turn(machine: Machine, number: number): void {
    const { wram } = machine;
    wram[RAM.frame] = number & 0xff;
    for (let i = 0; i < PARTS.count; i++) {
        wram[PARTS.at + i * PARTS.bytes + 1] = OFF_SCREEN;
        wram[PARTS.more + i] = 0;
    }
    machine.run(ROUTINE.startDrawing, { bank: 6 });
    machine.run(ROUTINE.oneBeing, { x: 0, bank: 6 });
}

function pictureIn(machine: Machine, home: Home): Picture | undefined {
    const { look } = home.enemy;
    place(machine, home);
    const last = look ? look.turn + TURNS : TURNS;
    for (let number = 0; number <= last; number++) {
        if (number === 1 && look?.state !== undefined) machine.wram[BEING.mind] = look.state;
        turn(machine, number);
        if (look && number < look.turn) continue;
        const picture = drawn(machine);
        if (picture) return picture;
    }
    return undefined;
}

const placeKey = ({ at }: Home): string =>
    'area' in at ? `area ${at.area.index}` : `room ${at.room.id}`;

function load(rom: Uint8Array, { at }: Home): Machine {
    if ('area' in at) return loadArea(rom, at.area.index);
    const machine = loadRoom(rom, at.room.id, at.room.entrance);
    dress(machine);
    return machine;
}

/** Few places with everybody in them: each time the one with the most who are still to be drawn. */
function* scenes(homes: readonly Home[], left: ReadonlySet<Enemy>): Generator<Home[]> {
    const waiting = new Map<string, Home[]>();
    for (const home of homes) waiting.set(placeKey(home), [...(waiting.get(placeKey(home)) ?? []), home]);
    for (;;) {
        let best: string | undefined;
        let most = 0;
        for (const [key, here] of waiting) {
            const count = new Set(here.map(h => h.enemy).filter(e => left.has(e))).size;
            if (count === 0) waiting.delete(key);
            if (count > most) [best, most] = [key, count];
        }
        if (best === undefined) return;
        const here = need(waiting.get(best), best);
        waiting.delete(best);
        yield here;
    }
}

/** Each one's picture, by its key. */
export function drawEnemies(rom: Uint8Array, homes: readonly Home[]): Map<string, Picture> {
    const left = new Set(ENEMIES);
    const found = new Map<string, Picture>();
    for (const here of scenes(homes, left)) {
        const machine = load(rom, need(here[0], 'nobody lives there'));
        const before = machine.wram.slice();
        for (const enemy of new Set(here.map(h => h.enemy))) {
            if (!left.has(enemy)) continue;
            for (const home of here.filter(h => h.enemy === enemy)) {
                machine.wram.set(before);
                const picture = pictureIn(machine, home);
                if (!picture) continue;
                left.delete(enemy);
                found.set(enemy.key, picture);
                break;
            }
        }
    }
    return found;
}

export const pictureOutput = (key: string, picture: Picture): AssetOutput => ({
    kind: 'image',
    id: pictureId(key),
    purpose: 'actor',
    encoding: { format: 'webp', lossless: true },
    ...picture,
});
