import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { RAM, SAVE, SAVE_BYTES } from './addresses.js';
import { TRACKED, type EvidenceGroup } from './evidence.js';
import {
    FIGHTERS_BYTES,
    fightersIn,
    fightersNear,
    FIGURE_LIST_BYTES,
    figuresIn,
    figuresNear,
    metFlags,
    withMet,
    type Fighter,
    type Figure,
} from './foes-near.js';
import { GAME_ID, US_BUILD } from './game-id.js';
import { STORY_SET } from './marks.js';
import { nextFlags } from './next.js';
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
import { PHOTOGRAPH_MARKS, PHOTOGRAPHS_TAKEN, PRESENT_MARKS, PRESENTS_OPENED } from './presents.js';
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

export const PERSON_KEYS = ['level', 'experience', 'hp', 'maxHp', 'pp', 'maxPp'] as const;
/** A person's own counter: a counter has one label, and it says whose it is. */
export const personCounter = (who: number, key: (typeof PERSON_KEYS)[number] | WornPlace): string =>
    `person${who}_${key}`;
/** Which of the four is led, by number: the first who walks. */
export const LEADER = 'leader';
/** How many things they carry, of the most there is room for. */
export const carriedCounter = (who: number): string => `person${who}_carried`;
/** Which things a person carries, a bit for each by its number. */
export const thingsSet = (who: number): string => `things${who}`;
export const STORED_SET = 'stored';
export const STORED_COUNT = 'storedCount';
/** Whether what they carry is all of it known. */
export const THINGS_READ = 'thingsRead';
/** Whether a fight is on. */
export const FIGHTING = 'fighting';
/** Whether anybody with him has no more than a quarter of their HP. */
export const LOW = 'low';
export const LOW_SHARE = 0.25;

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
    /** who is about him, and in a fight who is in it */
    readonly figures: readonly Figure[];
    readonly fighters: readonly Fighter[];
}

type ReadAt = (offset: number, length: number) => Bytes | null;

/* null when any of it can't be read */
function readFigures(at: ReadAt): Figure[] | null {
    const list = (offset: number): Bytes | null => at(offset, FIGURE_LIST_BYTES);
    const { figures } = RAM;
    const [doing, x, y] = [list(figures.doing), list(figures.x), list(figures.y)];
    const [person, foe] = [list(figures.person), list(figures.foe)];
    return doing && x && y && person && foe ? figuresIn({ doing, x, y, person, foe }) : null;
}
function readFighters(at: ReadAt): Fighter[] | null {
    const bytes = at(RAM.foesInFight, FIGHTERS_BYTES);
    return bytes && fightersIn(bytes);
}

function readRaw(memory: GameMemory): Raw | null {
    const at: ReadAt = (offset, length) => memory.read(WORK_RAM + BigInt(offset), length);
    const leader = at(RAM.leader, 2);
    const paint = at(RAM.tiles, 4);
    const fight = at(RAM.fighting, 2);
    const save = at(RAM.save, SAVE_BYTES);
    const frames = at(RAM.frames, 1);
    if (!leader || !paint || !fight || !save || !frames) return null;
    const isFighting = fight.readUInt16LE(0) !== 0;
    const figures = isFighting ? [] : readFigures(at);
    const fighters = isFighting ? readFighters(at) : [];
    if (!figures || !fighters) return null;
    return {
        isLed: leader.readUInt16LE(0) !== NONE,
        save: readSave(save),
        tiles: paint.readUInt16LE(0),
        colours: paint.readUInt16LE(2),
        x: save.readUInt16LE(SAVE.x),
        y: save.readUInt16LE(SAVE.y),
        facing: save.readUInt16LE(SAVE.facing),
        isFighting,
        frames: frames.readUInt8(0),
        figures,
        fighters,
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

const isMade = (story: readonly number[], mark: number): boolean =>
    (((story[(mark - 1) >> 3] ?? 0) >> ((mark - 1) & 7)) & 1) === 1;

function countersOf(
    { party, money, bank, stored, story }: Save,
    tracked: Tracked,
): Record<string, number> {
    const counters: Record<string, number> = {};
    if (tracked.has('money')) Object.assign(counters, { money, bank });
    if (tracked.has('story'))
        counters[PRESENTS_OPENED] = PRESENT_MARKS.filter(mark => isMade(story, mark)).length;
    counters[PHOTOGRAPHS_TAKEN] = PHOTOGRAPH_MARKS.filter(mark => isMade(story, mark)).length;
    if (tracked.has('stored')) counters[STORED_COUNT] = stored.length;
    const [first] = party;
    if (tracked.has('party') && first) counters[LEADER] = first.who;
    for (const member of party) {
        if (tracked.has('party'))
            for (const key of PERSON_KEYS) counters[personCounter(member.who, key)] = member[key];
        if (!tracked.has('things')) continue;
        counters[carriedCounter(member.who)] = member.things.length;
        for (const place of WORN_PLACES) {
            const thing = member.worn[place];
            if (thing !== undefined) counters[personCounter(member.who, place)] = thing;
        }
    }
    return counters;
}

function stateOf(
    { save, x, y, facing, isFighting, ...raw }: Raw,
    asOf: number,
    tracked: Tracked,
): GameState {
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
        flags: {
            [THINGS_READ]: isAllRead,
            ...(tracked.has('fighters') ? { [FIGHTING]: isFighting } : {}),
            ...(tracked.has('party')
                ? { [LOW]: party.some(({ hp, maxHp }) => hp <= maxHp * LOW_SHARE) }
                : {}),
        },
        counters: countersOf(save, tracked),
    };
}

/** Who is about him at this moment, and whom he has met by now. */
function about(
    { figures, fighters, isFighting, x, y }: Raw,
    met: readonly number[],
    tracked: Tracked,
) {
    const isShown = tracked.has('position') && tracked.has(isFighting ? 'fighters' : 'figures');
    if (!isShown) return { marks: {}, met: withMet(met, []) };
    const { met: now, ...marks } = isFighting
        ? fightersNear(fighters, { x, y })
        : figuresNear(figures, { x, y });
    return { marks, met: withMet(met, now) };
}

/** What was said last, without those who were about him: they have moved on since. */
const stillSaid = (last: GameState | null): GameState | null => {
    if (!last) return null;
    const { enemies: _enemies, npcs: _npcs, ...rest } = last;
    return rest;
};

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
    private met: readonly number[] = [];
    /* what is next, of the marks it was last asked for */
    private next: { readonly marks: string; readonly flags: Record<string, boolean> } | null = null;

    constructor(
        private readonly memory: GameMemory,
        private readonly tracked: Tracked,
    ) {}

    /** null when any of it can't be read, or before there is anything to say */
    sample(): GameState | null {
        const { last, stay, met } = this;
        const forget = (): void => {
            [this.last, this.stay, this.met] = [last, stay, met];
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
            this.met = [];
            return { says: outOfPlay(asOf) };
        }
        if (isLoading) {
            /* a fight's end loads the place he stands in anew: what was last so stands */
            this.stay = null;
            this.last = stillSaid(this.last);
            return { says: this.last };
        }
        /* a fight draws with tiles of its own, but he stands where he stood */
        if (!this.isSettled(raw) || (raw.isFighting && !this.last)) {
            this.last = stillSaid(this.last);
            return { says: this.last };
        }
        const now = this.withNext(this.withThoseAbout(raw, stateOf(raw, asOf, this.tracked)));
        this.last =
            raw.isFighting && this.last
                ? { ...now, locationId: this.last.locationId, position: this.last.position }
                : now;
        return { says: this.last };
    }

    private withThoseAbout(raw: Raw, state: GameState): GameState {
        const isTold = this.tracked.has('figures') || this.tracked.has('fighters');
        if (!isTold) return state;
        const { marks, met } = about(raw, this.met, this.tracked);
        this.met = met;
        return { ...state, ...marks, flagSets: { ...state.flagSets, ...metFlags(met) } };
    }

    private withNext(state: GameState): GameState {
        const marks = state.flagSets?.[STORY_SET]?.join();
        if (marks === undefined) return state;
        if (this.next?.marks !== marks) this.next = { marks, flags: nextFlags(state) };
        return { ...state, flags: { ...state.flags, ...this.next.flags } };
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
