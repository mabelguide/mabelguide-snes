import type { Bytes, GameState } from '@mabelguide/sdk';
import { BOSSES, ENEMY, RAM } from './addresses.js';
import { ENEMY_OF_KIND, shortName } from './enemy-list.js';
import { pageOfBoss } from './foes.js';
import { cellOf } from './pins.js';
import { toWorld } from './places.js';

/*
 * Who is in the room with her: the game keeps 32 at most, each where it is and with the health it
 * has left. How much it started with is only in the cartridge, so that is learnt here, from the
 * most seen of its kind in a room she was seen to come into. She can have shot one before the first
 * look at the room, so one seen to flash from a hit tells nothing until the next room.
 */

const SCREEN_PX = 256;
const SLOTS = 32;
export const ENEMIES_BYTES = SLOTS * ENEMY.bytes;
/* she isn't meant to hurt it: the game gives it more than any number of shots */
const NO_HEALTH = 0x7fff;

type Actor = NonNullable<GameState['enemies']>[number];
/** The most health seen of each kind, by its number. */
export type FullHealth = Map<number, number>;
/** The places, of the 32, of those seen hurt since she came into the room. */
export type SeenHurt = Set<number>;

/** The room she is in: its number, its place on the area's map and its size, in screens. */
export interface RoomNow {
    readonly id: number;
    readonly column: number;
    readonly row: number;
    readonly width: number;
    readonly height: number;
}

interface Slot {
    readonly kind: number;
    readonly number: number;
    readonly x: number;
    readonly y: number;
    readonly is: number;
    readonly health: number;
    readonly flash: number;
    readonly part: number;
}

function slotsIn(bytes: Bytes): Slot[] {
    return Array.from({ length: SLOTS }, (_, number) => {
        const word = (offset: number) => bytes.readUInt16LE(number * ENEMY.bytes + offset);
        return {
            number,
            kind: word(ENEMY.kind),
            x: word(ENEMY.x),
            y: word(ENEMY.y),
            is: word(ENEMY.is),
            health: word(ENEMY.health),
            flash: word(ENEMY.flash),
            part: word(ENEMY.part),
        };
    }).filter(({ kind, is }) => kind !== 0 && (is & ENEMY.gone) === 0);
}

/** Takes note of the most health seen of each kind, among those not seen hurt. */
export function learn(bytes: Bytes, full: FullHealth, hurt: SeenHurt): void {
    for (const { number, kind, health, flash } of slotsIn(bytes)) {
        if (flash > 0) hurt.add(number);
        if (!hurt.has(number)) full.set(kind, Math.max(full.get(kind) ?? 0, health));
    }
}

const bossOf = (kind: number) => BOSSES.find(({ being }) => being === kind);

function healthOf({ kind, health }: Slot, full: FullHealth): Pick<Actor, 'health'> {
    if (health >= NO_HEALTH) return {};
    const most = full.get(kind);
    /* the last of all stands up again with more, twice: no one number is its full health */
    const isKnown = most !== undefined && most > 0 && most >= health && kind !== ENEMY.brain;
    return { health: isKnown ? { left: health, full: most } : { left: health } };
}

export function enemiesIn(bytes: Bytes, room: RoomNow, full: FullHealth): Actor[] {
    const isInside = ({ x, y }: Slot) =>
        x < room.width * SCREEN_PX && y < room.height * SCREEN_PX;
    const placeOf = ({ x, y }: Slot) => {
        const [worldX, worldY, worldZ] = toWorld(
            room.column * SCREEN_PX + x,
            room.row * SCREEN_PX + y,
        );
        return { x: worldX, y: worldY, z: worldZ, roomId: room.id, cell: cellOf(room) };
    };
    return slotsIn(bytes).flatMap((slot): Actor[] => {
        const boss = bossOf(slot.kind);
        if (boss)
            return [
                {
                    /* the same as its pin's, so the Map has one mark for both */
                    id: `boss${boss.mask}-${cellOf(room)}`,
                    label: boss.name,
                    boss: true,
                    notes: pageOfBoss(boss.name),
                    ...(isInside(slot) ? placeOf(slot) : {}),
                    ...healthOf(slot, full),
                },
            ];
        const enemy = ENEMY_OF_KIND.get(slot.kind);
        /* a second part of one, one not there yet, and one that waits outside are nobody to meet */
        const isMet = (slot.is & (ENEMY.unseen | ENEMY.untouched)) === 0 && isInside(slot);
        if (!enemy || !isMet || (slot.kind === ENEMY.digger && slot.part !== 0)) return [];
        return [
            {
                id: `enemy${slot.number}`,
                label: shortName(enemy),
                notes: enemy.key,
                ...placeOf(slot),
                ...(enemy.outlasts ? {} : healthOf(slot, full)),
            },
        ];
    });
}

/** Where the 32 of them are, in work RAM. */
export const ENEMIES_AT = RAM.enemies;
