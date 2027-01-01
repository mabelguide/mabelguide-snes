import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { FIRST_FIELD, RAM, SAVE, SAVE_BYTES } from './addresses.js';
import { TRACKED, type EvidenceGroup } from './evidence.js';
import { KINDS, sizeInRecord, TILE_PX } from './field.js';
import { CHESTS_SET, EVENTS_SET, FOES_SET, MET_SET, SPELLS_SET, WORN_SET } from './flags.js';
import { FOE_COUNT } from './foe-names.js';
import { FOE_LIST_BYTES, FOES, fightersIn, foesNear, type Fighter } from './foes-near.js';
import { GAME_ID, US_BUILD } from './game-id.js';
import { EVERYBODY, ITEM_NAMES, SPELL_NAMES } from './names.js';
import { nextLevel } from './levels.js';
import { headingOf, MENUS, roomId, toWorld, WORLD_IDS } from './places.js';
import { roomAt, roomsOf, type Rooms } from './rooms.js';
import { readSave, type GearPlace, type Member } from './save.js';

/*
 * The running game, read from the console's work RAM: what it is doing and where he is, then the
 * save as it is in play. Coming into a map, its tiles too, to find its rooms. Any read failing
 * gives no sample.
 */

type Tracked = ReadonlySet<EvidenceGroup>;

const WORK_RAM = 0x7e0000n;
/* where he is, and the map's record: all below the save */
const NOW_BYTES = 0xa00;
const PART_BYTES = SAVE_BYTES + RAM.save - RAM.partRunning;
/* the seconds and the frames: they go on at every frame, but while a map is put together */
const CLOCK_AT = RAM.time + 2;
const LAYER_ACROSS = 256;
const MAP_NUMBER = 0x1ff;
/* a world is 256 tiles across and then begins again */
const WORLD_PX = 0xfff;
const ON_FOOT = 3;
/* the lists of a fight, from the first to the end of the last */
const FIGHT = { from: RAM.fightHp, bytes: RAM.fighters + 8 - RAM.fightHp, places: 4 } as const;
const HIGHEST_HP = 9999;

/** The parts of the game, by the bank of the console's memory each is in. */
const PART = { field: 0xc0, battle: 0xc1, menu: 0xc3, world: 0xee } as const;

/** how far whoever leads is from the next level */
export const LEVEL_COUNTERS = { level: 'leaderLevel', toNext: 'toNextLevel', step: 'levelStep' } as const;
export const WHO_COUNTERS = ['who', 'member2Who', 'member3Who', 'member4Who'] as const;
export const PERSON_KEYS = ['level', 'hp', 'maxHp', 'mp', 'maxMp'] as const;
/** A person's own counter, so that the page can say whose it is: a counter has one label. */
export const personCounter = (who: number, key: (typeof PERSON_KEYS)[number] | GearPlace): string =>
    `person${who}_${key}`;

interface Raw {
    readonly now: Bytes;
    readonly save: Bytes;
    readonly part: number;
    readonly map: number;
}

type Where = Pick<GameState, 'locationId' | 'position'>;

const outOfPlay = (asOf: number): GameState => ({
    phase: 'title',
    provenance: { source: 'ram', asOf },
    locationId: MENUS,
    position: null,
    objectives: {},
    flags: {},
});

function thingsOf(raw: Raw): Set<number> {
    const save = readSave(raw.save);
    return new Set([...save.items.keys(), ...save.worn]);
}

/* a list of bits as the state carries its marks: in bytes */
function marksOf(bits: readonly number[], count: number): number[] {
    const bytes = Array.from({ length: Math.ceil(count / 8) }, () => 0);
    for (const bit of bits) bytes[bit >> 3] = (bytes[bit >> 3] ?? 0) | (1 << (bit & 7));
    return bytes;
}

function countersOf(raw: Raw, tracked: Tracked): Record<string, number> {
    const { party, gil, items, espers, spells } = readSave(raw.save);
    const counters: Record<string, number> = {};
    if (tracked.has('gil')) counters.gil = gil;
    if (tracked.has('playtime')) {
        const [hours, minutes, seconds] = [0, 1, 2].map(i => raw.now.readUInt8(RAM.time + i));
        counters.playtimeMs = ((hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0)) * 1000;
    }
    if (tracked.has('items')) for (const [item, n] of items) counters[`item_${item}`] = n;
    if (tracked.has('party'))
        for (const [i, member] of party.entries()) {
            const place = WHO_COUNTERS[i];
            if (place === undefined || !EVERYBODY.has(member.who)) continue;
            counters[place] = member.who;
            for (const key of PERSON_KEYS) counters[personCounter(member.who, key)] = member[key];
            if (!tracked.has('gear')) continue;
            for (const [gearPlace, worn] of Object.entries(member.gear))
                counters[`person${member.who}_${gearPlace}`] = worn;
        }
    const [leader] = party;
    if (tracked.has('experience') && leader && EVERYBODY.has(leader.who)) {
        const { toNext, step } = nextLevel(leader.level, leader.experience);
        counters[LEVEL_COUNTERS.level] = leader.level;
        counters[LEVEL_COUNTERS.toNext] = toNext;
        if (step !== undefined) counters[LEVEL_COUNTERS.step] = step;
    }
    /* before the first there is nothing to tell of */
    if (tracked.has('espers') && espers.length > 0) counters.espersHeld = espers.length;
    if (tracked.has('spells')) counters.spellsKnown = spells.length;
    if (tracked.has('items') && tracked.has('gear')) counters.thingsHeld = thingsOf(raw).size;
    return counters;
}

/** What he sees now, wherever that is. */
function stateOf(raw: Raw, where: Where, asOf: number, tracked: Tracked): GameState {
    const save = readSave(raw.save);
    const { items, espers, chests, events, met, spells, party } = save;
    /* one list: a thing left off reads as not held, so it is given only when all of it is read */
    const isBagRead = tracked.has('items') && tracked.has('espers') && tracked.has('party');
    const people = party.filter(({ who }) => EVERYBODY.has(who));
    const flagSets = {
        ...(tracked.has('chests') ? { [CHESTS_SET]: [...chests] } : {}),
        ...(tracked.has('story') ? { [EVENTS_SET]: [...events] } : {}),
        ...(tracked.has('met') ? { [MET_SET]: [...met] } : {}),
        ...(tracked.has('spells') ? { [SPELLS_SET]: marksOf(spells, SPELL_NAMES.length) } : {}),
        ...(tracked.has('gear') ? { [WORN_SET]: marksOf(save.worn, ITEM_NAMES.length) } : {}),
        ...(tracked.has('foes') ? { [FOES_SET]: marksOf([], FOE_COUNT) } : {}),
    };
    return {
        phase: 'in_stage',
        provenance: { source: 'ram', asOf },
        ...where,
        ...(isBagRead
            ? {
                  inventory: [
                      ...[...items.keys()].map(item => `item_${item}`),
                      ...espers.map(esper => `esper_${esper}`),
                      ...people.map(({ who }) => `person_${who}`),
                  ],
              }
            : {}),
        flagSets,
        objectives: {},
        flags: {
            bagRead: isBagRead,
        },
        counters: countersOf(raw, tracked),
    };
}

/** What the fight itself has of somebody: null when none of its places is theirs. */
function inFight(fight: Bytes, { who, record }: Member): Record<string, number> | null {
    const at = (list: number, place: number): number =>
        fight.readUInt16LE(list - FIGHT.from + place * 2);
    const place = Array.from({ length: FIGHT.places }, (_, i) => i).find(
        i => at(RAM.fighters, i) === (who | (record << 8)),
    );
    if (place === undefined) return null;
    const [hp, maxHp] = [at(RAM.fightHp, place), at(RAM.fightMaxHp, place)];
    /* while a fight is put together or cleared away its lists hold other things */
    if (maxHp === 0 || maxHp > HIGHEST_HP || hp > maxHp) return null;
    const [mp, maxMp] = [at(RAM.fightMp, place), at(RAM.fightMaxMp, place)];
    /* whoever knows no spell has none there, and the save's stay as they were */
    return { hp, maxHp, ...(maxMp === 0 ? {} : { mp, maxMp }) };
}

/** The state from before a fight, with everybody's HP and MP as they stand in it, or with none. */
function fighting(before: GameState, { save }: Raw, fight: Bytes): GameState {
    const counters = { ...before.counters };
    for (const member of readSave(save).party) {
        /* a person whose level isn't given has nothing of theirs shown */
        if (counters[personCounter(member.who, 'level')] === undefined) continue;
        const now = inFight(fight, member);
        for (const key of ['hp', 'maxHp', 'mp', 'maxMp'] as const) {
            const id = personCounter(member.who, key);
            if (now === null) delete counters[id];
            else counters[id] = now[key] ?? member[key];
        }
    }
    return { ...before, counters };
}

/* where he stands, by the corner of the tile he is on */
function standing(x: number, y: number, facing: number): NonNullable<GameState['position']> {
    const [wx, wy, wz] = toWorld(x + TILE_PX / 2, y + TILE_PX / 2);
    return { x: wx, y: wy, z: wz, headingDeg: headingOf(facing) };
}

function worldPlace({ now, map }: Raw, tracked: Tracked): Where | null {
    const locationId = WORLD_IDS[map];
    if (locationId === undefined) return null;
    if (!tracked.has('worldPosition')) return { locationId, position: null };
    const [x, y] = [
        now.readUInt16LE(RAM.worldX) & WORLD_PX,
        now.readUInt16LE(RAM.worldY) & WORLD_PX,
    ];
    if (now.readUInt8(RAM.travel) === ON_FOOT)
        return { locationId, position: standing(x, y, now.readUInt8(RAM.worldFacing)) };
    const [wx, wy, wz] = toWorld(x, y);
    const headingDeg = (360 - now.readUInt16LE(RAM.turned)) % 360;
    return { locationId, position: { x: wx, y: wy, z: wz, headingDeg } };
}

function readRaw(memory: GameMemory): Raw | null {
    const now = memory.read(WORK_RAM, NOW_BYTES);
    const rest = memory.read(WORK_RAM + BigInt(RAM.partRunning), PART_BYTES);
    if (!now || !rest) return null;
    const save = rest.subarray(RAM.save - RAM.partRunning);
    return {
        now,
        save,
        part: rest.readUInt8(0),
        map: save.readUInt16LE(SAVE.mapNow) & MAP_NUMBER,
    };
}

/** The rooms of the map he is in, found as the maps' builder finds them. */
function readRooms(memory: GameMemory, { now }: Raw): Rooms | null {
    const record = (i: number): number => now.readUInt8(RAM.mapRecord + i);
    const { across, down } = sizeInRecord(record);
    const layer = memory.read(WORK_RAM + BigInt(RAM.layer), LAYER_ACROSS * down);
    const kinds = memory.read(WORK_RAM + BigInt(RAM.tileKinds), 2 * KINDS);
    if (!layer || !kinds) return null;
    return roomsOf({
        tileKinds: record(4),
        across,
        down,
        tile: (x, y) => layer.readUInt8(y * LAYER_ACROSS + x),
        kind: tile => [kinds.readUInt8(tile), kinds.readUInt8(tile + KINDS)],
    });
}

/* where he came to, what the clock said then, and whether it has gone on since */
interface Arrival {
    readonly at: string;
    readonly clock: number;
    readonly hasMoved: boolean;
}

/** A whole look, which may have nothing to say yet; a look that failed is null. */
type Look = { readonly says: GameState | null } | null;

class Session {
    private last: GameState | null = null;
    private visit: { readonly map: number; readonly rooms: Rooms } | null = null;
    private arrival: Arrival | null = null;

    constructor(
        private readonly memory: GameMemory,
        private readonly tracked: Tracked,
    ) {}

    /** null when any of it can't be read, or before there is anything to say */
    sample(): GameState | null {
        const frame = (): number | null =>
            this.memory.read(WORK_RAM + BigInt(CLOCK_AT), 2)?.readUInt16LE(0) ?? null;
        /* a look the game moved on under may be of two moments: nothing of it is kept */
        const { last, visit, arrival } = this;
        const forget = (): void => {
            [this.last, this.visit, this.arrival] = [last, visit, arrival];
        };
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
        if (raw.part !== PART.field && raw.part !== PART.world) this.arrival = null;
        switch (raw.part) {
            case PART.field:
                return this.inField(raw, asOf);
            case PART.world:
                this.visit = null;
                if (!this.isUnderWay(raw)) return { says: this.last };
                return this.keep(raw, worldPlace(raw, this.tracked), asOf);
            case PART.battle:
                return this.inBattle(raw);
            case PART.menu:
                /* its own pages, or the list of saves before any was begun */
                return { says: this.last ? { ...this.last, phase: 'paused' } : outOfPlay(asOf) };
            default:
                /* the title and the films */
                this.last = null;
                this.visit = null;
                return { says: outOfPlay(asOf) };
        }
    }

    /* where he was, and all but HP and MP as before the fight: the game writes the rest at its end */
    private inBattle(raw: Raw): Look {
        if (!this.last) return { says: null };
        const fight = this.memory.read(WORK_RAM + BigInt(FIGHT.from), FIGHT.bytes);
        const fighters = this.readFighters();
        if (!fight || !fighters) return null;
        /* kept: until the clock goes on after it, what is said is as the fight left it */
        this.last = fighting(this.last, raw, fight);
        if (!this.tracked.has('foes')) return { says: this.last };
        /* whom he fights is not kept: they are gone with the fight */
        const { flagSets, ...near } = foesNear(fighters, this.last);
        return { says: { ...this.last, ...near, flagSets: { ...this.last.flagSets, ...flagSets } } };
    }

    /* who they are is read before and after their HP: a fight may change all of them at once */
    private readFighters(): Fighter[] | null {
        const who = (): Bytes | null =>
            this.memory.read(WORK_RAM + BigInt(RAM.foes), FOE_LIST_BYTES);
        const before = who();
        const lists = this.memory.read(WORK_RAM + BigInt(FOES.from), FOES.bytes);
        const after = who();
        if (!before || !lists || !after) return null;
        const isSame = before.data.every((byte, i) => byte === after.data[i]);
        return isSame ? fightersIn(before, lists) : null;
    }

    /**
     * The game puts a map or a world together with its clock stopped, so two equal readings of the
     * clock don't show that all of it is there: that it has moved since he came does. After a fight
     * and the menu too, for it puts them together again.
     */
    private isUnderWay({ now, part, map }: Raw): boolean {
        const [at, clock] = [`${part} ${map}`, now.readUInt16LE(CLOCK_AT)];
        const before = this.arrival?.at === at ? this.arrival : null;
        const hasMoved = before !== null && (before.hasMoved || before.clock !== clock);
        this.arrival = { at, clock, hasMoved };
        return hasMoved;
    }

    private keep(raw: Raw, where: Where | null, asOf: number): Look {
        if (where) this.last = stateOf(raw, where, asOf, this.tracked);
        return { says: this.last };
    }

    private inField(raw: Raw, asOf: number): Look {
        const { now, map } = raw;
        const isBetween =
            now.readUInt8(RAM.loading) !== 0 ||
            map < FIRST_FIELD ||
            (now.readUInt16LE(RAM.map) & MAP_NUMBER) !== map;
        /* the one map is going and the next isn't here: what was last so stands */
        if (isBetween) {
            this.visit = null;
            this.arrival = null;
            return { says: this.last };
        }
        if (!this.isUnderWay(raw)) return { says: this.last };
        if (this.visit?.map !== map) {
            const rooms = readRooms(this.memory, raw);
            if (!rooms) return null;
            /* kept while he is here: what he does may change the tiles, not which room it is */
            this.visit = { map, rooms };
        }
        const person = now.readUInt16LE(RAM.leader);
        const [x, y] = [RAM.personX, RAM.personY].map(at => this.near(now, at + person, 2));
        const facing = this.near(now, RAM.personFacing + person, 1);
        if (x === undefined || y === undefined || facing === undefined) return { says: this.last };
        const middle = (n: number): number => Math.floor((n + TILE_PX / 2) / TILE_PX);
        const room = roomAt(this.visit.rooms, middle(x), middle(y));
        if (!room) return { says: this.last };
        const position = this.tracked.has('position') ? standing(x, y, facing) : null;
        return this.keep(raw, { locationId: roomId(map, room), position }, asOf);
    }

    /* the one the player leads may be any of the first 16 people of the list; past that is no one */
    private near(now: Bytes, at: number, bytes: 1 | 2): number | undefined {
        if (at + bytes > NOW_BYTES) return undefined;
        return bytes === 1 ? now.readUInt8(at) : now.readUInt16LE(at);
    }
}

export const sourceFor = (tracked: Tracked): GamePlugin => ({
    gameId: GAME_ID,
    stateSchemaVersion: 2,
    capabilities: ['stats', 'location', 'inventory', 'map_2d'],
    supportedBuildIds: new Map([[US_BUILD, { region: 'US, version 1.1' }]]),
    executableHints: ['retroarch', 'snes9x', 'snes9x-x64.exe'],
    createSession: memory => {
        const session = new Session(memory, tracked);
        return { poll: () => session.sample(), close: () => {} };
    },
});

export const source: GamePlugin = sourceFor(TRACKED);
