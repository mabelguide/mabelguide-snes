import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { RAM, SAVE, SAVE_BYTES } from './addresses.js';
import { TRACKED, type EvidenceGroup } from './evidence.js';
import { GAME_ID, US_BUILD } from './game-id.js';
import { STORY_SET } from './marks.js';
import {
    COLOURS_A_SET,
    headingOf,
    MENUS,
    paintNumber,
    placeId,
    sectorAt,
    TILE_SETS,
    toWorld,
} from './places.js';
import { isBegun, PEOPLE, readSave, WORN_PLACES, type Save, type WornPlace } from './save.js';
import { SECTORS_ACROSS, SHEET_PX } from './sheet.js';
import { THING_NAMES } from './things.js';

/*
 * The running game, read from the console's work RAM: which tiles and colours are loaded, where on
 * the world's one sheet he stands, and the save as it is in play. Any read failing gives no sample.
 */

type Tracked = ReadonlySet<EvidenceGroup>;

const WORK_RAM = 0x7e0000n;
/* the game goes to another place in steps: his spot, then the tiles, then the colours. What is said
 * waits until nothing has changed for this many frames, most of a second */
const SETTLED_FRAMES = 40;
const FRAMES_ROUND = 256;
/* what the game has in a word that stands for nothing */
const NONE = 0xffff;

export const PERSON_KEYS = ['level', 'hp', 'maxHp', 'pp', 'maxPp'] as const;
/** A person's own counter: a counter has one label, and it says whose it is. */
export const personCounter = (who: number, key: (typeof PERSON_KEYS)[number] | WornPlace): string =>
    `person${who}_${key}`;
/** Which of the four is led, by number: the first who walks. */
export const LEADER = 'leader';
/** Which things a person carries, a bit for each by its number. */
export const thingsSet = (who: number): string => `things${who}`;
export const STORED_SET = 'stored';
/** Whether what they carry is all of it known. */
export const THINGS_READ = 'thingsRead';

interface Raw {
    readonly isLed: boolean;
    readonly save: Save;
    readonly tiles: number;
    readonly colours: number;
    readonly x: number;
    readonly y: number;
    readonly facing: number;
    readonly isFighting: boolean;
    readonly frames: number;
}

function readRaw(memory: GameMemory): Raw | null {
    const at = (offset: number, length: number): Bytes | null =>
        memory.read(WORK_RAM + BigInt(offset), length);
    const leader = at(RAM.leader, 2);
    const paint = at(RAM.tiles, 4);
    const fight = at(RAM.fighting, 2);
    const save = at(RAM.save, SAVE_BYTES);
    const frames = at(RAM.frames, 1);
    if (!leader || !paint || !fight || !save || !frames) return null;
    return {
        isLed: leader.readUInt16LE(0) !== NONE,
        save: readSave(save),
        tiles: paint.readUInt16LE(0),
        colours: paint.readUInt16LE(2),
        x: save.readUInt16LE(SAVE.x),
        y: save.readUInt16LE(SAVE.y),
        facing: save.readUInt16LE(SAVE.facing),
        isFighting: fight.readUInt16LE(0) !== 0,
        frames: frames.readUInt8(0),
    };
}

const outOfPlay = (asOf: number): GameState => ({
    phase: 'title',
    provenance: { source: 'ram', asOf },
    locationId: MENUS,
    position: null,
    objectives: {},
    flags: {},
});

/* a list of numbers as the state carries its marks: a bit for each */
function bitsOf(numbers: readonly number[]): number[] {
    const bytes = new Array<number>(Math.ceil(THING_NAMES.length / 8)).fill(0);
    for (const n of numbers)
        if (n < THING_NAMES.length) bytes[n >> 3] = (bytes[n >> 3] ?? 0) | (1 << (n & 7));
    return bytes;
}

function countersOf({ party, money, bank }: Save, tracked: Tracked): Record<string, number> {
    const counters: Record<string, number> = {};
    if (tracked.has('money')) Object.assign(counters, { money, bank });
    const [first] = party;
    if (tracked.has('party') && first) counters[LEADER] = first.who;
    for (const member of party) {
        if (tracked.has('party'))
            for (const key of PERSON_KEYS) counters[personCounter(member.who, key)] = member[key];
        if (!tracked.has('things')) continue;
        for (const place of WORN_PLACES) {
            const thing = member.worn[place];
            if (thing !== undefined) counters[personCounter(member.who, place)] = thing;
        }
    }
    return counters;
}

function stateOf({ save, x, y, facing, ...raw }: Raw, asOf: number, tracked: Tracked): GameState {
    const { party, stored, story } = save;
    const [wx, wy, wz] = toWorld(x, y);
    /* one list: a thing left off reads as not held, so it is given only when all of it is read */
    const isAllRead = tracked.has('party') && tracked.has('things') && tracked.has('stored');
    const things = new Set([...party.flatMap(member => member.things), ...stored]);
    return {
        phase: 'in_stage',
        provenance: { source: 'ram', asOf },
        locationId: placeId(paintNumber(raw.tiles, raw.colours)),
        position: tracked.has('position')
            ? { x: wx, y: wy, z: wz, headingDeg: headingOf(facing), roomId: sectorAt(x, y) }
            : null,
        ...(isAllRead
            ? {
                  inventory: [...things].map(thing => `thing_${thing}`),
              }
            : {}),
        flagSets: {
            ...(tracked.has('story') ? { [STORY_SET]: [...story] } : {}),
            ...(tracked.has('stored') ? { [STORED_SET]: bitsOf(stored) } : {}),
            ...(tracked.has('things')
                ? /* somebody who isn't with him has an empty list: one left out reads as not known */
                  Object.fromEntries(
                      PEOPLE.map((_, i) => [
                          thingsSet(i + 1),
                          bitsOf(party.find(({ who }) => who === i + 1)?.things ?? []),
                      ]),
                  )
                : {}),
        },
        objectives: {},
        flags: { [THINGS_READ]: isAllRead },
        counters: countersOf(save, tracked),
    };
}

/** Where he was at the last look, and for how many frames nothing has gone to another place. */
interface Stay {
    readonly paint: number;
    readonly sector: number;
    readonly frames: number;
    readonly settled: number;
}

/** Whether one walks from the one sector to the other, rather than being taken there. */
const isNextTo = (a: number, b: number): boolean =>
    Math.abs((a % SECTORS_ACROSS) - (b % SECTORS_ACROSS)) <= 1 &&
    Math.abs(Math.floor(a / SECTORS_ACROSS) - Math.floor(b / SECTORS_ACROSS)) <= 1;

type Look = { readonly says: GameState | null } | null;

class Session {
    private last: GameState | null = null;
    private stay: Stay | null = null;

    constructor(
        private readonly memory: GameMemory,
        private readonly tracked: Tracked,
    ) {}

    /** null when any of it can't be read, or before there is anything to say */
    sample(): GameState | null {
        const { last, stay } = this;
        const forget = (): void => {
            [this.last, this.stay] = [last, stay];
        };
        const frame = (): number | null =>
            this.memory.read(WORK_RAM + BigInt(RAM.frames), 1)?.readUInt8(0) ?? null;
        /* a look the game moved on under may be of two moments: nothing of it is kept */
        const sample = seqlockSample(frame, () => {
            forget();
            return this.look();
        });
        if (sample) return sample.value.says;
        forget();
        return null;
    }

    private look(): Look {
        const raw = readRaw(this.memory);
        if (!raw || !this.tracked.has('place')) return null;
        const asOf = Date.now();
        const isPlace =
            raw.tiles < TILE_SETS &&
            raw.colours < COLOURS_A_SET &&
            raw.x < SHEET_PX.across &&
            raw.y < SHEET_PX.down;
        const isLoading = raw.tiles === NONE;
        /* the list of saves has each of them in memory by turns: only somebody led is play */
        if (!raw.isLed || !(isPlace || isLoading) || !isBegun(raw.save)) {
            this.last = null;
            this.stay = null;
            return { says: outOfPlay(asOf) };
        }
        if (isLoading) {
            /* a fight's end loads the place he stands in anew: what was last so stands */
            this.stay = null;
            return { says: this.last };
        }
        /* a fight draws with tiles of its own, but he stands where he stood */
        if (!this.isSettled(raw) || (raw.isFighting && !this.last)) return { says: this.last };
        const now = stateOf(raw, asOf, this.tracked);
        this.last =
            raw.isFighting && this.last
                ? { ...now, locationId: this.last.locationId, position: this.last.position }
                : now;
        return { says: this.last };
    }

    private isSettled({ tiles, colours, x, y, frames, isFighting }: Raw): boolean {
        const before = this.stay;
        if (isFighting && before) {
            this.stay = { ...before, frames };
            return true;
        }
        const [paint, sector] = [paintNumber(tiles, colours), sectorAt(x, y)];
        const isSame = before?.paint === paint && isNextTo(before.sector, sector);
        const passed = isSame ? (frames - before.frames + FRAMES_ROUND) % FRAMES_ROUND : 0;
        const settled = isSame ? Math.min(before.settled + passed, SETTLED_FRAMES) : 0;
        this.stay = { paint, sector, frames, settled };
        return settled >= SETTLED_FRAMES;
    }
}

export const sourceFor = (tracked: Tracked): GamePlugin => ({
    gameId: GAME_ID,
    stateSchemaVersion: 2,
    capabilities: ['stats', 'location', 'inventory', 'map_2d'],
    supportedBuildIds: new Map([[US_BUILD, { region: 'US' }]]),
    executableHints: ['retroarch', 'snes9x', 'snes9x-x64.exe'],
    createSession: memory => {
        const session = new Session(memory, tracked);
        return { poll: () => session.sample(), close: () => {} };
    },
});

export const source: GamePlugin = sourceFor(TRACKED);
