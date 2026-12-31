import { TILE_PX } from '../console/tiles.js';
import { eachTile, loadArea, TILE_NUMBER, type Area } from './overworld.js';
import type { Spot } from './palace-things.js';

/* tiles this close together are one path's end */
const ONE_PATH_PX = 64;

/** The middle of where a path leaves an area, by the tile it is made of there. The lowest group of them:
 * the area's trees may have the same tile again at the very top, where nobody can stand. */
export function pathEndIn(rom: Uint8Array, area: Area, tile: number): Spot | undefined {
    const tiles: Spot[] = [];
    eachTile(loadArea(rom, area.index), area, (word, x, y) => {
        if ((word & TILE_NUMBER) === tile) tiles.push({ x: x + TILE_PX / 2, y: y + TILE_PX / 2 });
    });
    const lowest = tiles.reduce<Spot | undefined>((a, b) => (a && a.y > b.y ? a : b), undefined);
    if (!lowest) return undefined;
    const path = tiles.filter(t => Math.hypot(t.x - lowest.x, t.y - lowest.y) < ONE_PATH_PX);
    const middle = (of: (spot: Spot) => number) =>
        path.reduce((sum, spot) => sum + of(spot), 0) / path.length;
    return { x: middle(t => t.x), y: middle(t => t.y) };
}
