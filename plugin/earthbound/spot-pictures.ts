import type { AssetOutput } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { blankPicture, type Picture } from '../console/tiles.js';
import { CAST_BY_FIGURE } from './cast.js';
import { drawFigure } from './figures.js';
import { findFight } from './fights.js';
import type { Gazetteer } from './gazetteer.js';
import { pictureOf, standsIn } from './goals.js';
import type { Person } from './people.js';
import { sanctuariesOf, sanctuaryPin } from './sanctuaries.js';
import { BLOCK_PX } from './sheet.js';
import { STEPS, type Step } from './steps.js';

/*
 * The spot each step is done at, as the game has it, with who or what stands there: cut from the player's cartridge.
 * Somebody to fight isn't in it, nor anybody of Who is who before the step that he meets them by is over.
 */

const ACROSS = 64;
const RGBA = 4;
const OPAQUE_BLACK = 0xff000000;
/* somebody's place is at their feet, a little below the middle of the picture */
const FEET_AT = 40;
const BELOW_FEET = 8;

interface Spot {
    readonly x: number;
    readonly y: number;
    /** whom to draw there, by the number of the drawing */
    readonly figure: number | null;
}

/** The ground about a spot: black where another room's is, as on the Map. */
function groundAt(gazetteer: Gazetteer, { x, y }: Spot): Picture {
    const { world, drawings } = gazetteer;
    const room = need(gazetteer.at(x, y), 'a spot in no room').room;
    const out = blankPicture(ACROSS, ACROSS);
    const pixels = new Uint32Array(ACROSS * ACROSS).fill(OPAQUE_BLACK);
    const [left, top] = [x - ACROSS / 2, y - FEET_AT];
    for (let at = 0; at < pixels.length; at++) {
        const [px, py] = [left + (at % ACROSS), top + Math.floor(at / ACROSS)];
        if (gazetteer.at(px, py)?.room !== room) continue;
        const [column, row] = [Math.floor(px / BLOCK_PX), Math.floor(py / BLOCK_PX)];
        const { tiles, colours } = world.sector(column, row);
        const block = drawings.block(tiles, colours, world.block(column, row));
        pixels[at] = block[(py % BLOCK_PX) * BLOCK_PX + (px % BLOCK_PX)] || OPAQUE_BLACK;
    }
    out.pixels.set(new Uint8Array(pixels.buffer));
    return out;
}

function drawOver(ground: Picture, figure: Picture): void {
    const left = Math.floor((ACROSS - figure.width) / 2);
    const top = FEET_AT + BELOW_FEET - figure.height;
    for (let at = 0; at < figure.width * figure.height; at++) {
        const [x, y] = [left + (at % figure.width), top + Math.floor(at / figure.width)];
        const isOn = x >= 0 && y >= 0 && x < ACROSS && y < ACROSS;
        if (!isOn || figure.pixels[at * RGBA + RGBA - 1] === 0) continue;
        ground.pixels.set(
            figure.pixels.subarray(at * RGBA, (at + 1) * RGBA),
            (y * ACROSS + x) * RGBA,
        );
    }
}

/* the step's own title says who waits there, and the picture gives no name */
const SAID_BY_ITS_TITLE: readonly Step['id'][] = ['step-maid'];

/** Whether somebody may be in a step's picture: no enemy, and nobody whose name still waits by then. */
export function mayBeShown(step: Step, { id, looks }: Pick<Person, 'id' | 'looks'>): boolean {
    if (findFight(id)) return false;
    if (SAID_BY_ITS_TITLE.includes(step.id)) return true;
    const known = CAST_BY_FIGURE.get(looks);
    if (!known || known.from.length === 0) return true;
    const before = new Set(STEPS.slice(0, STEPS.indexOf(step)).flatMap(({ over }) => over));
    return known.from.some(mark => before.has(mark));
}

function spotOfStep(gazetteer: Gazetteer, step: Step): Spot {
    const standing = standsIn(step);
    if (standing === undefined) {
        const at = sanctuariesOf(gazetteer).find(({ i }) => sanctuaryPin(i) === step.pin);
        return { ...need(at, `nowhere to picture ${step.id} at`), figure: null };
    }
    const person = need(
        gazetteer.floors.flatMap(({ people }) => people).find(({ id }) => id === standing),
        `nobody is ${standing}`,
    );
    return { x: person.x, y: person.y, figure: mayBeShown(step, person) ? person.looks : null };
}

export const spotPictures = (gazetteer: Gazetteer): AssetOutput[] =>
    STEPS.map(step => {
        const spot = spotOfStep(gazetteer, step);
        const picture = groundAt(gazetteer, spot);
        if (spot.figure !== null) drawOver(picture, drawFigure(gazetteer.world.rom, spot.figure));
        return {
            kind: 'image',
            id: pictureOf(step),
            purpose: 'icon',
            encoding: { format: 'webp', lossless: true },
            ...picture,
        };
    });
