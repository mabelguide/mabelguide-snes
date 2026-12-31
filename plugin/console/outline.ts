/* The outline's shapes, from how the game says each tile behaves. */

/** a tile is two units of a drawing, so every edge is a whole number and no seam shows */
export const UNITS_A_TILE = 2;

/** Tiles in rows, and where the first is in the drawing, in tiles. */
export interface Tiles<Kind extends string> {
    readonly kinds: readonly Kind[];
    readonly across: number;
    readonly left?: number;
    readonly top?: number;
}

interface Box {
    readonly left: number;
    readonly right: number;
    readonly top: number;
}

export function rectangle(left: number, top: number, width: number, height: number): string {
    const [x, y, w, h] = [left, top, width, height].map(n => n * UNITS_A_TILE);
    return `M${x} ${y}h${w}v${h}h-${w}Z`;
}

/** Every tile of one kind: runs in a row, joined to the same run in the rows under it. */
export function shapeOf<Kind extends string>(
    { kinds, across, left = 0, top = 0 }: Tiles<Kind>,
    kind: Kind,
): string {
    const down = kinds.length / across;
    const path: string[] = [];
    let open = new Map<string, Box>();
    for (let row = 0; row <= down; row++) {
        const here = new Map<string, Box>();
        for (let column = 0; row < down && column < across; column++) {
            const from = column;
            while (column < across && kinds[row * across + column] === kind) column++;
            if (column === from) continue;
            const key = `${from}:${column}`;
            here.set(key, open.get(key) ?? { left: from, right: column, top: row });
        }
        for (const [key, box] of open)
            if (!here.has(key))
                path.push(
                    rectangle(left + box.left, top + box.top, box.right - box.left, row - box.top),
                );
        open = here;
    }
    return path.join('');
}
