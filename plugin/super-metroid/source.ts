import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { AREAS, EVENT_BYTES, EXPLORED_BYTES, RAM, TAKEN_BYTES } from './addresses.js';
import {
    ENEMIES_AT,
    ENEMIES_BYTES,
    enemiesIn,
    learn,
    type FullHealth,
    type RoomNow,
    type SeenHurt,
} from './enemies.js';
import {
    BEEN_IN,
    BOSSES_SET,
    DOORS_SET,
    EVENTS_SET,
    EXPLORED_SET,
    HERE_SET,
    ITEMS_SET,
    MAPS_SET,
} from './flags.js';
import { GAME_ID, JU_BUILD } from './game-id.js';
import { offCounter, readGear } from './items.js';
import { foundIn } from './kinds.js';
import { ITEM_PERCENT } from './missions.js';
import { nextFlags } from './next.js';
import { MENUS, PLACES, toWorld } from './places.js';

/*
 * The running game, read from the console's work RAM. Six reads a sample: the room and the map of
 * its area, what she has, where she is, who is in there with her, the other areas' maps, and the save
 * as it is in play. Any failing gives no sample.
 */

const WORK_RAM = 0x7e0000n;
const ROOM_AT = RAM.room;
const ROOM_BYTES = RAM.explored + EXPLORED_BYTES - ROOM_AT;
const HERS_AT = RAM.gameState;
const HERS_BYTES = RAM.reserve + 2 - HERS_AT;
const BODY_AT = RAM.facing;
const BODY_BYTES = RAM.y + 2 - BODY_AT;
const MAPS_BYTES = AREAS * EXPLORED_BYTES;
const SAVE_AT = RAM.events;
const SAVE_BYTES = RAM.mapStations + AREAS - SAVE_AT;
const SCREEN_PX = 256;

type Phase = GameState['phase'];

/* What the game is doing while she is in play. One not here nor below is the title, its menus, a film
 * or a demo: nothing of the save is said then. */
const PLAYING: ReadonlyMap<number, Phase> = new Map([
    [0x07, 'in_stage'],
    [0x08, 'in_stage'],
    [0x0f, 'paused'],
    /* she is dying: seven steps of it */
    ...[0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19].map(state => [state, 'in_stage'] as const),
    /* her reserve tanks fill her up */
    [0x1b, 'in_stage'],
]);
/* Going through a door, and in and out of the pause screen: the room, the place and the map in memory
 * are of two rooms at once, or half made. What was last so stands. */
const BETWEEN: ReadonlySet<number> = new Set([
    0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x10, 0x11, 0x12,
]);
/* on the way into a room: through a door, or as a save is loaded */
const COMING_IN: ReadonlySet<number> = new Set([0x06, 0x09, 0x0a, 0x0b, 0x1f]);
const LOADING: ReadonlySet<number> = new Set([0x06, 0x1f]);
const FILMS: ReadonlySet<number> = new Set([
    0x1e, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27,
]);

const FACES_LEFT = 4;
const FACES_RIGHT = 8;
/* neither: she faces out of the screen, on a lift or as she arrives */
const headingOf = (facing: number): number =>
    facing === FACES_LEFT ? 270 : facing === FACES_RIGHT ? 90 : 180;

interface Raw {
    readonly room: Bytes;
    readonly hers: Bytes;
    readonly body: Bytes;
    readonly enemies: Bytes;
    readonly maps: Bytes;
    readonly save: Bytes;
}

const outOfPlay = (phase: Phase, asOf: number): GameState => ({
    phase,
    provenance: { source: 'ram', asOf },
    locationId: MENUS,
    position: null,
    objectives: {},
    flags: {},
});

function phaseOutOfPlay(state: number): Phase {
    if (LOADING.has(state)) return 'loading';
    return FILMS.has(state) ? 'cutscene' : 'title';
}

/* the area she is in has its map apart, and it goes with the others only as she leaves or saves */
function exploredOf({ room, maps }: Raw, area: number): number[] {
    const explored = [...maps.data];
    const start = area * EXPLORED_BYTES;
    for (let i = 0; i < EXPLORED_BYTES; i++)
        explored[start + i] =
            (explored[start + i] ?? 0) | room.readUInt8(RAM.explored - ROOM_AT + i);
    return explored;
}

/* how the ending counts what she found: so much for a whole tank or for one more shot, one a thing */
const PERCENT_FOR = [
    [RAM.energyMax, 100],
    [RAM.reserveMax, 100],
    [RAM.missilesMax, 5],
    [RAM.superMissilesMax, 5],
    [RAM.powerBombsMax, 5],
] as const;
const percentOf = (word: (offset: number) => number): number =>
    PERCENT_FOR.reduce((sum, [at, each]) => sum + Math.floor(word(at) / each), 0) +
    readGear(word(RAM.items), word(RAM.beams)).length;
/* What she has and doesn't wear: the game keeps the two apart. With the last fight's beam it switches
 * the others itself and its own page lists none of them, so nothing is said of beams then. */
const offOf = (word: (offset: number) => number, hasLastBeam: boolean): string[] =>
    readGear(
        word(RAM.items) & ~word(RAM.itemsOn),
        hasLastBeam ? 0 : word(RAM.beams) & ~word(RAM.beamsOn),
    );

function countsOf({ hers, body, save }: Raw): Record<string, number> {
    const word = (offset: number) => hers.readUInt16LE(offset - HERS_AT);
    const taken = RAM.itemsTaken - SAVE_AT;
    const reserveMax = word(RAM.reserveMax);
    const hasLastBeam = body.readUInt16LE(RAM.lastBeam - BODY_AT) !== 0;
    /* a kind she has none of yet is left out: a nought would tell of it */
    const ammo = (id: string, now: number, most: number): Record<string, number> =>
        word(most) === 0 ? {} : { [id]: word(now), [`${id}Max`]: word(most) };
    return {
        energy: word(RAM.energy),
        energyMax: word(RAM.energyMax),
        ...(reserveMax === 0 ? {} : { reserve: word(RAM.reserve), reserveMax }),
        ...ammo('missiles', RAM.missiles, RAM.missilesMax),
        ...ammo('superMissiles', RAM.superMissiles, RAM.superMissilesMax),
        ...ammo('powerBombs', RAM.powerBombs, RAM.powerBombsMax),
        [ITEM_PERCENT]: percentOf(word),
        ...Object.fromEntries(offOf(word, hasLastBeam).map(id => [offCounter(id), 1])),
        ...foundIn([...save.data.subarray(taken, taken + TAKEN_BYTES)]),
    };
}

function positionOf({ room, body }: Raw): GameState['position'] {
    const [x, y, z] = toWorld(
        room.readUInt16LE(RAM.roomX - ROOM_AT) * SCREEN_PX + body.readUInt16LE(RAM.x - BODY_AT),
        room.readUInt16LE(RAM.roomY - ROOM_AT) * SCREEN_PX + body.readUInt16LE(RAM.y - BODY_AT),
    );
    return { x, y, z, roomId: room.readUInt16LE(0), headingDeg: headingOf(body.readUInt8(0)) };
}

function roomOf({ room }: Raw): RoomNow {
    const word = (offset: number) => room.readUInt16LE(offset - ROOM_AT);
    return {
        id: word(RAM.room),
        column: word(RAM.roomX),
        row: word(RAM.roomY),
        width: word(RAM.roomWidth),
        height: word(RAM.roomHeight),
    };
}

/** What she sees now, or `between` while the game is between two rooms or two screens. */
export function stateOf(raw: Raw, asOf: number, full: FullHealth): GameState | 'between' {
    const { room, hers, save } = raw;
    const doing = hers.readUInt16LE(0);
    if (BETWEEN.has(doing)) return 'between';
    const phase = PLAYING.get(doing);
    const area = room.readUInt16LE(RAM.area - ROOM_AT);
    const place = PLACES[area];
    /* the cartridge keeps an eighth area nobody can reach */
    if (phase === undefined || !place) return outOfPlay(phaseOutOfPlay(doing), asOf);
    const saved = (offset: number, length: number) => [
        ...save.data.subarray(offset - SAVE_AT, offset - SAVE_AT + length),
    ];
    const explored = exploredOf(raw, area);
    const isSeen = (n: number) =>
        n === area ||
        explored.slice(n * EXPLORED_BYTES, (n + 1) * EXPLORED_BYTES).some(byte => byte !== 0);
    return {
        phase,
        provenance: { source: 'ram', asOf },
        locationId: place.id,
        position: positionOf(raw),
        inventory: readGear(
            hers.readUInt16LE(RAM.items - HERS_AT),
            hers.readUInt16LE(RAM.beams - HERS_AT),
        ),
        objectives: {},
        flags: Object.fromEntries(BEEN_IN.map((flag, n) => [flag, isSeen(n)])),
        flagSets: {
            [EXPLORED_SET]: explored,
            [HERE_SET]: [room.readUInt8(0), room.readUInt8(1)],
            [ITEMS_SET]: saved(RAM.itemsTaken, TAKEN_BYTES),
            [DOORS_SET]: saved(RAM.doorsOpened, TAKEN_BYTES),
            [BOSSES_SET]: saved(RAM.bosses, AREAS),
            [MAPS_SET]: saved(RAM.mapStations, AREAS),
            [EVENTS_SET]: saved(RAM.events, EVENT_BYTES),
        },
        counters: countsOf(raw),
        enemies: enemiesIn(raw.enemies, roomOf(raw), full),
    };
}

function readRaw(memory: GameMemory): Raw | null {
    const read = (offset: number, length: number) => memory.read(WORK_RAM + BigInt(offset), length);
    const room = read(ROOM_AT, ROOM_BYTES);
    const hers = read(HERS_AT, HERS_BYTES);
    const body = read(BODY_AT, BODY_BYTES);
    const enemies = read(ENEMIES_AT, ENEMIES_BYTES);
    const maps = read(RAM.exploredBefore, MAPS_BYTES);
    const save = read(SAVE_AT, SAVE_BYTES);
    if (!room || !hers || !body || !enemies || !maps || !save) return null;
    return { room, hers, body, enemies, maps, save };
}

export const source: GamePlugin = {
    gameId: GAME_ID,
    stateSchemaVersion: 2,
    capabilities: ['stats', 'location', 'inventory', 'map_2d'],
    supportedBuildIds: new Map([[JU_BUILD, { region: 'Japan and US' }]]),
    executableHints: ['retroarch', 'snes9x', 'snes9x-x64.exe'],
    createSession: memory => {
        let last: GameState | null = null;
        const full: FullHealth = new Map();
        /* the room she was seen to come into, once she is in it: who is there started there */
        let entered: number | null = null;
        let isComingIn = false;
        const hurt: SeenHurt = new Set();
        const follow = ({ room, hers, enemies }: Raw): void => {
            const doing = hers.readUInt16LE(0);
            if (COMING_IN.has(doing)) isComingIn = true;
            if (!PLAYING.has(doing)) return;
            const id = room.readUInt16LE(0);
            if (isComingIn) {
                entered = id;
                hurt.clear();
            }
            isComingIn = false;
            if (entered === id) learn(enemies, full, hurt);
        };
        return {
            poll: () => {
                const frame = () =>
                    memory.read(WORK_RAM + BigInt(RAM.frame), 2)?.readUInt16LE(0) ?? null;
                const sample = seqlockSample(frame, () => readRaw(memory));
                if (!sample) return null;
                follow(sample.value);
                const state = stateOf(sample.value, Date.now(), full);
                if (state !== 'between')
                    last =
                        state.flagSets === undefined
                            ? state
                            : { ...state, flags: { ...state.flags, ...nextFlags(state) } };
                return last;
            },
            close: () => {},
        };
    },
};
