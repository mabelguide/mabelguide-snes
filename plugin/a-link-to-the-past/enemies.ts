import type { Bytes, GameState } from '@mabelguide/sdk';
import { BEING, LIVING, RAM } from './addresses.js';
import { BOSSES } from './bosses.js';
import { ENEMIES, findEnemy, type Enemy } from './enemy-list.js';
import { isThere } from './enemy-signs.js';
import { toWorld } from './overworld-size.js';
import { ROOM_PX } from './palaces.js';

/*
 * Who is near him: the game keeps 16 at most, each a kind, a place and the health it has left. One
 * hurt before it was first seen still has its kind's full health beside it, for that is ours to say
 * (enemy-list.ts) and the tests hold it to the cartridge.
 */

const SLOTS = 16;
/** how much of work RAM says all of it */
export const ENEMIES_AT = RAM.beings;
export const ENEMIES_BYTES = BEING.level + SLOTS - RAM.beings;
/* from the corner the game places one by to the middle of it */
const MIDDLE = 8;
/* the game gives this, or near it, to what is not meant to wear down */
const NO_HEALTH = 250;
/* a Gibo's health is its core's, and the jelly that is marked has another number there */
const HEALTH_ELSEWHERE = 0xc3;
const SCREEN = { width: 256, height: 224 } as const;

type Actor = NonNullable<GameState['enemies']>[number];

interface Being {
    readonly slot: number;
    readonly kind: number;
    readonly x: number;
    readonly y: number;
    readonly health: number;
    readonly level: number;
    /** of the kinds that are two enemies, the one that copies his steps */
    readonly copies: boolean;
}

/** Where he is: the room, with the quarters of it he has been in, or the open. */
export interface Around {
    readonly room?: { readonly id: number; readonly quarters: number };
    /** the upper or the lower of the room's two levels, by the game's own number */
    readonly level: number;
    readonly isDark: boolean;
    /** the world, or the dungeon's room, as `position` has it */
    readonly roomId: number;
    /** the top left corner of what is on the screen */
    readonly screen: { readonly x: number; readonly y: number };
}

/** Whether he has had the enemy at a place in ENEMIES on his screen since the title. */
export type IsMet = (index: number) => boolean;

function beingsIn(bytes: Bytes): Being[] {
    const at = (offset: number, slot: number) => bytes.readUInt8(offset - ENEMIES_AT + slot);
    const all = Array.from({ length: SLOTS }, (_, slot) => ({
        slot,
        state: at(BEING.state, slot),
        kind: at(BEING.kind, slot),
        x: at(BEING.xLow, slot) | (at(BEING.xHigh, slot) << 8),
        y: at(BEING.yLow, slot) | (at(BEING.yHigh, slot) << 8),
        health: at(BEING.health, slot),
        level: at(BEING.level, slot),
        copies: at(BEING.b, slot) !== 0,
    }));
    return all.filter(
        ({ state, kind, slot }) => LIVING.has(state) && isThere(kind, offset => at(offset, slot)),
    );
}

const quarterOf = ({ x, y }: Being): number =>
    (y % ROOM_PX < ROOM_PX / 2 ? 0 : 2) + (x % ROOM_PX < ROOM_PX / 2 ? 0 : 1);

/* one in a part of the room he hasn't been in would tell of that part */
const isInSight = (being: Being, { room }: Around): boolean =>
    room === undefined || (room.quarters & (0x08 >> quarterOf(being))) !== 0;

const isOnScreen = ({ x, y }: Being, { screen }: Around): boolean =>
    x >= screen.x &&
    x < screen.x + SCREEN.width &&
    y >= screen.y &&
    y < screen.y + SCREEN.height;

const placeOf = ({ x, y }: Being, { roomId }: Around) => {
    const [worldX, worldY, worldZ] = toWorld(x + MIDDLE, y + MIDDLE);
    return { x: worldX, y: worldY, z: worldZ, roomId };
};

/* with two it can start with, the one it had is told only when it has more than the lesser */
function healthOf({ kind, health: left }: Being, { health }: Enemy): Pick<Actor, 'health'> {
    if (kind === HEALTH_ELSEWHERE || health.length === 0 || left >= NO_HEALTH) return {};
    const could = health.filter(full => full >= left);
    const [full] = could;
    return { health: could.length === 1 && full !== undefined ? { left, full } : { left } };
}

const whoIs = ({ kind, copies }: Being, { room, isDark }: Around): Enemy | undefined =>
    findEnemy(kind, { room: room?.id, isDark, copies });

/* on a room's other level neither can touch the other, though the game draws both at once */
function labelOf({ name }: Enemy, { level }: Being, around: Around): string {
    if (!around.room || level === around.level) return name;
    return `${name} (on the level ${level > around.level ? 'below' : 'above'})`;
}

/* The master of the room he is in; of several, no one's health is the fight's. */
function bossNear(beings: readonly Being[], around: Around): Actor[] {
    const boss = BOSSES.find(b => b.room === around.room?.id);
    const parts = beings.filter(({ kind }) => kind === boss?.kind || kind === boss?.kindWhenHit);
    const [body] = parts;
    if (!boss || !body) return [];
    const isKnown =
        boss.health !== undefined && parts.length === 1 && body.health <= boss.health;
    return [
        {
            id: `boss-${boss.room}`,
            label: boss.name,
            boss: true,
            ...placeOf(body, around),
            ...(isKnown ? { health: { left: body.health, full: boss.health } } : {}),
        },
    ];
}

function enemyNear(being: Being, around: Around, isMet: IsMet): Actor[] {
    const enemy = whoIs(being, around);
    /* in a dungeon he has been where it is, and so has met it */
    if (!enemy || (!around.room && !isMet(ENEMIES.indexOf(enemy)))) return [];
    return [
        {
            id: `enemy${being.slot}`,
            label: labelOf(enemy, being, around),
            notes: enemy.key,
            ...placeOf(being, around),
            ...healthOf(being, enemy),
        },
    ];
}

/** Everybody the Map has a mark for; a boss has its own there already (palace-pins.ts), and is one with it. */
export function enemiesNear(bytes: Bytes, around: Around, isMet: IsMet): Actor[] {
    const beings = beingsIn(bytes).filter(being => isInSight(being, around));
    return [...bossNear(beings, around), ...beings.flatMap(being => enemyNear(being, around, isMet))];
}

/** The place in ENEMIES of each he has seen: the save keeps no word of whom he met in the open. */
export function seenNow(bytes: Bytes, around: Around): number[] {
    return beingsIn(bytes)
        .filter(being => isInSight(being, around) && isOnScreen(being, around))
        .flatMap(being => {
            const enemy = whoIs(being, around);
            return enemy ? [ENEMIES.indexOf(enemy)] : [];
        });
}
