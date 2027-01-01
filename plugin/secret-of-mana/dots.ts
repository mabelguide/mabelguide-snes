import { extent } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { blankPicture, type Picture } from '../console/tiles.js';

/* A drawing put together dot by dot, from the front to the back, and cut to what is drawn of it. */

const COLOURS_A_SET = 16;
/* each axis around its middle, so a spot is one number */
const MIDDLE = 2048;
const ACROSS = 4096;

interface Dot {
    readonly x: number;
    readonly y: number;
    readonly colour: number;
}

export class Dots {
    private readonly drawn = new Map<number, Dot>();

    /** The front one was there first. The first colour of a set is see-through. */
    add(x: number, y: number, colour: number): void {
        const spot = (y + MIDDLE) * ACROSS + x + MIDDLE;
        if (colour % COLOURS_A_SET !== 0 && !this.drawn.has(spot))
            this.drawn.set(spot, { x, y, colour });
    }

    all(): Dot[] {
        return [...this.drawn.values()];
    }

    picture(
        name: string,
        {
            colourOf,
            isKept = () => true,
        }: {
            colourOf: (colour: number) => readonly [red: number, green: number, blue: number];
            isKept?: (dot: Dot) => boolean;
        },
    ): Picture {
        const all = this.all().filter(isKept);
        need(all[0], `${name} shows nothing`);
        const across = extent(
            all.map(dot => dot.x),
            'columns',
        );
        const down = extent(
            all.map(dot => dot.y),
            'rows',
        );
        const picture = blankPicture(across.max - across.min + 1, down.max - down.min + 1);
        for (const { x, y, colour } of all)
            picture.pixels.set(
                [...colourOf(colour), 255],
                ((y - down.min) * picture.width + x - across.min) * 4,
            );
        return picture;
    }
}
