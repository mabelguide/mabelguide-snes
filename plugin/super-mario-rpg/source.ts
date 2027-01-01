import type { GameState } from '@mabelguide/sdk';
import type { GameMemory, GamePlugin } from '@mabelguide/sdk/plugin';
import { need } from '../console/need.js';
import { aroundHim, headingOf, inFight } from './around.js';
import type { Member } from './carried.js';
import { fightOf, leadOf } from './foe-places.js';
import { TRACKED, type EvidenceGroup } from './evidence.js';
import { CHESTS_SET, GAME_ID, STORY_SET, US_BUILD, WORN_SET } from './game-id.js';
import { memberCounter, STRENGTHS, withHim, WORN } from './members.js';
import { MOVES_OF } from './moves.js';
import { nextLevel } from './levels.js';
import { nextFlags } from './next.js';
import { momentOf, type Field, type Moment } from './moment.js';
import { ELSEWHERE, floorWith, MENUS, toWorld, WORLD } from './places.js';
import { THING_NAMES, wornPlace } from './things.js';

/*
 * The running game as the app has it. Walking and a fight say where he is; a menu leaves that as
 * it was; in the dark between two rooms what was last so stands.
 */

type Tracked = ReadonlySet<EvidenceGroup>;
type InPlay = Exclude<Moment, { kind: 'title' | 'between' }>;

const PIXEL = 16;
/** what Mario still needs for a level, and how much it takes in all */
export const TO_NEXT = 'toNextLevel';
export const LEVEL_STEP = 'levelStep';
const MARIO = 0;
/* a bit for each number a byte can have */
const WORN_BYTES = 32;

export const HIDDEN_FOUND = 'hiddenFound';
export const FIGHTING = 'fighting';
/** whom a big fight is about, by the cartridge's number, while it goes on; else 0 */
export const AGAINST = 'against';

const title = (asOf: number): GameState => ({
    phase: 'title',
    provenance: { source: 'ram', asOf },
    locationId: MENUS,
    position: null,
    objectives: {},
    flags: {},
});

/** What a member has left: in a fight its own count, or nothing known of one who isn't found there. */
function hpOf(moment: InPlay, who: number, { hp }: Member): number | undefined {
    if (moment.kind !== 'fighting' || !moment.fight) return hp;
    /* they needn't stand in the order they walk in */
    const { fighters } = moment.fight;
    const fighter = fighters.find(f => f.who === who);
    if (fighter) return fighter.hp;
    /* the fourth and fifth stay out of it */
    return moment.who.indexOf(who) < fighters.length ? undefined : hp;
}

function partyOf(moment: InPlay, tracked: Tracked): Record<string, number> {
    const counters: Record<string, number> = {};
    const keys = [...(tracked.has('party') ? STRENGTHS : []), ...(tracked.has('gear') ? WORN : [])];
    moment.carried.members.forEach((member, who) => {
        const isWith = moment.who.includes(who);
        if (tracked.has('party')) counters[withHim(who)] = isWith ? 1 : 0;
        if (!isWith) return;
        const all = { ...member, hp: hpOf(moment, who, member) };
        for (const key of keys) {
            const value = all[key];
            if (value !== null && value !== undefined) counters[memberCounter(who, key)] = value;
        }
    });
    return counters;
}

const membersWith = ({ who, carried }: InPlay): Member[] =>
    who.map(number => need(carried.members[number], 'a member'));

const wornBy = (moment: InPlay): number[] =>
    membersWith(moment).flatMap(member => WORN.flatMap(key => member[key] ?? []));

/** Whole, so that what nobody has on is known not to be: a thing nobody can tell of is listed by name. */
function wornMarks(moment: InPlay): number[] {
    const marks = Array.from({ length: WORN_BYTES }, () => 0);
    for (const thing of wornBy(moment)) {
        const { index, mask } = wornPlace(thing);
        marks[index] = need(marks[index], 'a thing past the last') | mask;
    }
    return marks;
}

/** How many different things he has, in the bag or on somebody: the rows lists.ts makes of them. */
const thingsHeld = (moment: InPlay): number =>
    [...new Set([...moment.carried.bag, ...wornBy(moment)])].filter(thing => THING_NAMES.has(thing))
        .length;

function movesKnown({ who, carried }: InPlay): number {
    const known = who.flatMap(number => {
        const { level: reached } = need(carried.members[number], 'a member');
        return need(MOVES_OF[number], 'moves').filter(({ level = 0 }) => reached >= level);
    });
    return known.length;
}

function against(fight: Extract<InPlay, { kind: 'fighting' }>['fight']): number {
    const [boss] = (fight?.foes ?? []).flatMap(({ foe }) => fightOf(foe) ?? []);
    return boss === undefined ? 0 : leadOf(boss);
}

function levelOf({ who, carried }: InPlay): Record<string, number> {
    if (!who.includes(MARIO)) return {};
    const { level, experience } = need(carried.members[MARIO], 'a member');
    const { toNext, step } = nextLevel(level, experience);
    return { [TO_NEXT]: toNext, ...(step === undefined ? {} : { [LEVEL_STEP]: step }) };
}

function countersOf(moment: InPlay, tracked: Tracked): Record<string, number> {
    const { coins, fp, maxFp, frogCoins } = moment.carried;
    const inFight = moment.kind === 'fighting' ? moment.fight : null;
    return {
        ...(tracked.has('foes') ? { [AGAINST]: against(inFight) } : {}),
        ...partyOf(moment, tracked),
        ...(tracked.has('party') ? { movesKnown: movesKnown(moment), ...levelOf(moment) } : {}),
        ...(tracked.has('bag') && tracked.has('gear') ? { thingsHeld: thingsHeld(moment) } : {}),
        ...(tracked.has('coins') ? { coins, fp: inFight?.fp ?? fp, maxFp } : {}),
        ...(tracked.has('frogCoins') ? { frogCoins } : {}),
        ...(tracked.has('hidden') && 'field' in moment
            ? { [HIDDEN_FOUND]: moment.field.hiddenFound }
            : {}),
    };
}

function positionOf({ x, y, height, way }: Field, room: number): NonNullable<GameState['position']> {
    /* as high up the sheet as he stands, which is where the picture has the ground under him */
    const [wx, wy, wz] = toWorld(x / PIXEL, (y - height) / PIXEL);
    return { x: wx, y: wy, z: wz, headingDeg: headingOf(way), roomId: room };
}

/** Who is about, or in a fight whom he fights and nobody else. */
function othersOf(
    moment: InPlay,
    position: GameState['position'],
    tracked: Tracked,
): Pick<GameState, 'enemies' | 'npcs'> {
    if (moment.kind === 'walking' && tracked.has('around'))
        return aroundHim(moment.things, moment.room);
    if (moment.kind === 'fighting' && moment.fight && position && tracked.has('foes'))
        return { enemies: inFight(moment.fight.foes, position, moment.room) };
    return {};
}

const placeOf = (room: number): string => floorWith(room)?.place.id ?? ELSEWHERE;

function stateOf(moment: InPlay, asOf: number, tracked: Tracked): GameState {
    const field = 'field' in moment ? moment.field : null;
    const position = field && tracked.has('position') ? positionOf(field, moment.room) : null;
    return {
        phase: moment.kind === 'menu' ? 'paused' : 'in_stage',
        provenance: { source: 'ram', asOf },
        locationId: moment.kind === 'world' ? WORLD : placeOf(moment.room),
        position,
        ...othersOf(moment, position, tracked),
        ...(tracked.has('bag')
            ? { inventory: [...new Set(moment.carried.bag)].map(thing => `thing_${thing}`) }
            : {}),
        flagSets: {
            ...(field && tracked.has('story') ? { [STORY_SET]: [...field.marks] } : {}),
            ...(tracked.has('gear') ? { [WORN_SET]: wornMarks(moment) } : {}),
            ...(field && tracked.has('chests') ? { [CHESTS_SET]: [...field.chests] } : {}),
        },
        objectives: {},
        flags: { [FIGHTING]: moment.kind === 'fighting' },
        counters: countersOf(moment, tracked),
    };
}

class Session {
    /** what was last said of a game in play, and the room the game had then */
    private last: { readonly state: GameState; readonly room: number } | null = null;
    /** whom the fight that goes on is about: one who leaps out of reach is still fought */
    private held = 0;
    /** the step that is next, worked out anew only as the story goes on */
    private next: { readonly marks: string; readonly flags: Record<string, boolean> } | null = null;

    constructor(
        private readonly memory: GameMemory,
        private readonly tracked: Tracked,
    ) {}

    /** null when it can't be read, or before there is anything to say */
    sample(): GameState | null {
        if (!this.tracked.has('place')) return null;
        const moment = momentOf(this.memory);
        if (!moment) return null;
        if (moment.kind !== 'fighting') this.held = 0;
        const asOf = Date.now();
        if (moment.kind === 'between') return this.last?.state ?? null;
        if (moment.kind === 'title') {
            this.last = null;
            return title(asOf);
        }
        const state = this.withNext(
            this.stillAgainst(this.keepingPlace(moment, stateOf(moment, asOf, this.tracked))),
        );
        this.last = { state, room: moment.room };
        return state;
    }

    private withNext(state: GameState): GameState {
        const marks = state.flagSets?.[STORY_SET]?.join();
        if (marks === undefined) return state;
        if (this.next?.marks !== marks) this.next = { marks, flags: nextFlags(state) };
        return { ...state, flags: { ...state.flags, ...this.next.flags } };
    }

    private stillAgainst(state: GameState): GameState {
        const now = state.counters?.[AGAINST];
        if (now === undefined) return state;
        this.held = now || this.held;
        return { ...state, counters: { ...state.counters, [AGAINST]: this.held } };
    }

    /** A page has nothing of the field in memory: his spot and the story stay as they were. */
    private keepingPlace(moment: InPlay, now: GameState): GameState {
        /* a save state can open a page in another room: nothing known of that one is kept */
        if ('field' in moment || this.last?.room !== moment.room) return now;
        const last = this.last.state;
        return {
            ...now,
            /* the page's own way to say where he is: the world's map is somewhere else */
            ...(moment.kind === 'menu'
                ? {
                      locationId: last.locationId,
                      position: last.position,
                      ...(last.enemies ? { enemies: last.enemies } : {}),
                      ...(last.npcs ? { npcs: last.npcs } : {}),
                  }
                : {}),
            flagSets: last.flagSets ?? {},
            counters: { ...now.counters, ...storyCounters(last) },
        };
    }
}

const storyCounters = ({ counters }: GameState): Record<string, number> => {
    const found = counters?.[HIDDEN_FOUND];
    return found === undefined ? {} : { [HIDDEN_FOUND]: found };
};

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
