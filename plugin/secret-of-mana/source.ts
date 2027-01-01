import type { Bytes, GameState } from '@mabelguide/sdk';
import { seqlockSample, type GameMemory, type GamePlugin } from '@mabelguide/sdk/plugin';
import { need } from '../console/need.js';
import { HERO, MAPS, MOMENT_BYTES, PLACED, RAM, RECORDS } from './addresses.js';
import { aroundThem, fought, othersIn, toldOf, type Other } from './around.js';
import { FIGHT_SET, fightBytes } from './boss-fights.js';
import { BAG_BYTES, goodsIn, idsOf, weaponOf } from './carried.js';
import { TRACKED, type EvidenceGroup } from './evidence.js';
import { GAME_ID, US_BUILD } from './game-id.js';
import { partOf, WORLD } from './gazetteer.js';
import { CHEST_COUNTER, chestsOpened, SEED_COUNTER, seedsAtRest } from './lists.js';
import { MARKS, ORB_MARKS, STORY_SET, storyBytes, type Stretch } from './marks.js';
import { nextFlags } from './next.js';
import { GIRL, HEROES, SPELLS, SPIRITS, SPRITE, WEAPONS } from './names.js';
import { flightHeading, headingOf, MENUS, toWorld, WORLD_ROOM } from './places.js';
import { givenName } from './text.js';
import { ARMOR, GOODS, WEAPON_FORMS, weaponId, WORN } from './things.js';

/* The running game, read from the console's work RAM. Any read failing gives no sample. */

type Tracked = ReadonlySet<EvidenceGroup>;

const WORK_RAM = 0x7e0000n;
const HERO_KIND = 0x80;
const LEAVING = 0xc0;
const FEW = 0x80;
const NAME_BYTES = 12;
const FULL_BRIGHTNESS = 15;
const NO_WEAPON = 0xff;
const FORGED = 0x3f;
const WEAPON_KIND = 0x07;
const FLIES_ITSELF = 0x0f;
const WORLD_PLACES = 4096;
const A_MARK = 0x0f;
/* the marks that say for each kind of weapon how many orbs it can take by now */
const FOUND = 0xc0;

export const HERO_KEYS = [
    ...(['level', 'hp', 'maxHp', 'mp', 'maxMp', 'toNext', 'weapon', 'skillPoints'] as const),
    ...(['head', 'body', 'arms'] as const),
] as const;
/** A hero's own counter, by number from one. */
export const heroCounter = (who: number, key: (typeof HERO_KEYS)[number]): string =>
    `hero${who}_${key}`;
/** How good somebody is with a kind of weapon, left out while they have none of it. */
export const skillCounter = (who: number, kind: number): string => `hero${who}_skill${kind}`;
/** How good somebody is with a spirit's magic, left out before that spirit has given them any. */
export const magicCounter = (who: number, spirit: number): string => `hero${who}_magic${spirit}`;
/** In place of the points, while the skill waits for the weapon to be forged: the game never has as many. */
export const FORGE_FIRST = 100;
/* the marks that say for each kind of weapon how often it was forged */
const FORGED_TIMES = 0xb0;
/** Nobody gets better with a weapon than this. */
const LAST_LEVEL = 8;
/** How many of a thing are carried. */
export const goodCounter = (good: number): string => `carried${good}`;
/** The one the player leads: how far their next level is, for the Map. */
export const LED = { level: 'ledLevel', toNext: 'ledToNext' } as const;
/** How many orbs of a kind were found, left out before the first. */
export const orbCounter = (kind: number): string => `orbs${kind}`;
/** The spells of the girl (2) or the sprite (3): a byte for each spirit, as the game has them. */
export const spellSet = (who: number): string => `spells${who}`;

interface Hero {
    readonly who: number;
    readonly level: number;
    readonly hp: number;
    readonly maxHp: number;
    readonly mp: number;
    readonly maxMp: number;
    /** experience still to come before the next level */
    readonly toNext: number;
    readonly weapon: number;
    readonly weaponKind: number;
    /** the pieces on head, body and arms: 0 for none */
    readonly worn: readonly number[];
    readonly spells: readonly number[];
    /** by kind of weapon, and by spirit */
    readonly skill: readonly number[];
    readonly magic: readonly number[];
    /** toward the next level with the kind of weapon in hand, which alone grows; none at the last level */
    readonly skillPoints: number | null;
    readonly x: number;
    readonly y: number;
    readonly facing: number;
    readonly name: string;
}

interface Raw {
    readonly isInFlight: boolean;
    /** a scene of the story, or a shot from a cannon */
    readonly fliesItself: boolean;
    readonly isSeen: boolean;
    readonly isLeaving: boolean;
    readonly map: number;
    readonly worldX: number;
    readonly worldY: number;
    readonly heading: number;
    readonly x: number;
    readonly y: number;
    readonly facing: number;
    /** the number of the one the player leads, from one */
    readonly led: number;
    /** null while no game is on */
    readonly party: readonly Hero[] | null;
    readonly others: readonly Other[];
    readonly isIn: (stretch: Stretch) => boolean;
    readonly money: number;
    /** for each kind how often it was forged, null before it is found */
    readonly weapons: readonly (number | null)[];
    readonly bags: Bytes;
    /** for each kind how many orbs were found */
    readonly orbs: readonly number[];
    /** the story's marks, as the pack asks for them (marks.ts) */
    readonly story: readonly number[];
    readonly seeds: number;
    readonly chests: number;
}

/* two to a byte, the first in the high half */
const halvesAt = (bytes: Bytes, at: number, many: number): number[] =>
    Array.from({ length: many }, (_, i) => {
        const both = bytes.readUInt8(at + (i >> 1));
        return i % 2 === 0 ? both >> 4 : both & 0x0f;
    });

const three = (bytes: Bytes, at: number): number =>
    bytes.readUInt16LE(at) + (bytes.readUInt8(at + 2) << 16);

function heroAt(heroes: Bytes, names: Bytes, index: number): Hero | null {
    const at = index * HERO.bytes;
    const state = heroes.readUInt8(at + HERO.state);
    /* one who leaves keeps their HP and everything else: only the state says so */
    if (state === 0 || (state & HERO.gone) !== 0) return null;
    const weaponKind = heroes.readUInt8(at + HERO.weaponKind) & WEAPON_KIND;
    const skill = halvesAt(heroes, at + HERO.skill, WEAPONS.length);
    return {
        who: index + 1,
        level: heroes.readUInt8(at + HERO.level) + 1,
        hp: heroes.readUInt16LE(at + HERO.hp),
        maxHp: heroes.readUInt16LE(at + HERO.maxHp),
        mp: heroes.readUInt8(at + HERO.mp),
        maxMp: heroes.readUInt8(at + HERO.maxMp),
        /* past the last level the one before it stands */
        toNext: Math.max(
            0,
            three(heroes, at + HERO.nextLevel) - three(heroes, at + HERO.experience),
        ),
        weapon: heroes.readUInt8(at + HERO.weapon),
        weaponKind,
        worn: WORN.map((_, i) => heroes.readUInt8(at + HERO.worn + i)),
        spells: SPIRITS.map((_, spirit) => heroes.readUInt8(at + HERO.spells + spirit)),
        skill,
        magic: halvesAt(heroes, at + HERO.magic, SPIRITS.length),
        skillPoints:
            need(skill[weaponKind], `no weapon of kind ${weaponKind}`) < LAST_LEVEL
                ? heroes.readUInt8(at + HERO.skillPoints + weaponKind)
                : null,
        x: heroes.readUInt16LE(at + HERO.x),
        y: heroes.readUInt16LE(at + HERO.y),
        facing: heroes.readUInt8(at + HERO.facing),
        name:
            givenName(
                Array.from({ length: NAME_BYTES }, (_, i) =>
                    names.readUInt8(index * NAME_BYTES + i),
                ),
            ) ?? need(HEROES[index], `no hero ${index}`),
    };
}

/** The console is filled with one byte before a game is begun, and the list of saves has nobody with
 * any HP: the first hero has to be himself, and able to stand. */
function partyIn(heroes: Bytes, names: Bytes): readonly Hero[] | null {
    const isBegun =
        heroes.readUInt8(HERO.kind) === HERO_KIND && heroes.readUInt16LE(HERO.maxHp) > 0;
    if (!isBegun) return null;
    return HEROES.map((_, i) => heroAt(heroes, names, i)).filter(hero => hero !== null);
}

function readRaw(memory: GameMemory): Raw | null {
    const at = (offset: number, length: number): Bytes | null =>
        memory.read(WORK_RAM + BigInt(offset), length);
    const screen = at(RAM.screen, 1);
    const moment = at(RAM.moment, MOMENT_BYTES);
    const heroes = at(RAM.heroes, (RECORDS.heroes + RECORDS.others) * HERO.bytes);
    const placed = at(RAM.placed, PLACED.entries * PLACED.bytes);
    const names = at(RAM.names, HEROES.length * NAME_BYTES);
    const bags = at(RAM.bags, BAG_BYTES);
    const weapons = at(RAM.weapons, WEAPONS.length);
    const marks = at(RAM.marks, MARKS);
    const money = at(RAM.money, 3);
    if (!screen || !moment || !heroes || !placed) return null;
    if (!names || !bags || !weapons || !marks || !money) return null;
    const word = (offset: number): number => moment.readUInt16LE(offset - RAM.moment);
    const byte = (offset: number): number => moment.readUInt8(offset - RAM.moment);
    /* the led one's record, or the first's where the word is none of the three */
    const led = Math.floor(word(RAM.leader) / HERO.bytes) % HEROES.length;
    const record = led * HERO.bytes;
    const brightness = byte(RAM.brightness);
    const mark = (number: number): number => marks.readUInt8(number) & A_MARK;
    return {
        isInFlight: screen.readUInt8(0) === 0,
        fliesItself: (byte(RAM.flight) & FLIES_ITSELF) !== 0,
        isSeen: brightness > 0 && brightness <= FULL_BRIGHTNESS,
        isLeaving: (byte(RAM.leaving) & LEAVING) !== 0,
        map: word(RAM.map),
        worldX: word(RAM.worldX),
        worldY: word(RAM.worldY),
        heading: word(RAM.heading),
        x: heroes.readUInt16LE(record + HERO.x),
        y: heroes.readUInt16LE(record + HERO.y),
        facing: heroes.readUInt8(record + HERO.facing),
        led: led + 1,
        party: partyIn(heroes, names),
        others: othersIn(heroes, placed, (byte(RAM.fewOthers) & FEW) !== 0),
        isIn: ({ mark: number, least, most }) => mark(number) >= least && mark(number) <= most,
        money: three(money, 0),
        bags,
        weapons: WEAPONS.map((_, kind) => {
            /* the sword is in the pack from the start: it is found once an orb may be had for it */
            const [form, found] = [weapons.readUInt8(kind), mark(FOUND + kind)];
            return form === NO_WEAPON || found === 0 ? null : form & FORGED;
        }),
        orbs: ORB_MARKS.map(mark),
        story: storyBytes(mark),
        seeds: seedsAtRest(mark),
        chests: chestsOpened(mark),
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

function countersOfHero(
    hero: Hero,
    { weapons, isIn }: Raw,
    tracked: Tracked,
): readonly (readonly [(typeof HERO_KEYS)[number], number])[] {
    const party = (['level', 'hp', 'maxHp', 'mp', 'maxMp', 'toNext'] as const).map(
        key => [key, hero[key]] as const,
    );
    const worn = WORN.map(({ id }, i) => [id, hero.worn[i] ?? 0] as const);
    /* before the first weapon is found the game has one down for him all the same */
    const isArmed =
        (weapons[hero.weaponKind] ?? null) !== null && hero.weapon < WEAPON_FORMS.length;
    /* the program adds nothing at the level one above how often the weapon was forged, and puts the points back to nought */
    const forged = need(hero.skill[hero.weaponKind], `no weapon of kind ${hero.weaponKind}`) - 1;
    const isHeldUp = isIn({ mark: FORGED_TIMES + hero.weaponKind, least: forged, most: forged });
    const inHand = [
        ['weapon', hero.weapon] as const,
        ...(hero.skillPoints === null
            ? []
            : [['skillPoints', isHeldUp ? FORGE_FIRST : hero.skillPoints] as const]),
    ];
    return [
        ...(tracked.has('party') ? party : []),
        ...(tracked.has('weapons') && isArmed ? inHand : []),
        ...(tracked.has('carried') ? worn.filter(([, piece]) => ARMOR.has(piece)) : []),
    ];
}

const learnedBy = (
    hero: Hero,
    { weapons }: Raw,
    tracked: Tracked,
): (readonly [string, number])[] => [
    ...(tracked.has('weapons')
        ? hero.skill.flatMap((level, kind) =>
              (weapons[kind] ?? null) === null
                  ? []
                  : [[skillCounter(hero.who, kind), level] as const],
          )
        : []),
    ...(tracked.has('spells')
        ? hero.magic.flatMap((level, spirit) =>
              (hero.spells[spirit] ?? 0) === 0
                  ? []
                  : [[magicCounter(hero.who, spirit), level] as const],
          )
        : []),
];

function countersOf(raw: Raw, party: readonly Hero[], tracked: Tracked): Record<string, number> {
    const led = party.find(hero => hero.who === raw.led);
    const goods = goodsIn(raw.bags);
    return Object.fromEntries([
        ...(tracked.has('money') ? [['money', raw.money] as const] : []),
        ...party.flatMap(hero =>
            countersOfHero(hero, raw, tracked).map(
                ([key, value]) => [heroCounter(hero.who, key), value] as const,
            ),
        ),
        ...party.flatMap(hero => learnedBy(hero, raw, tracked)),
        ...(tracked.has('party') && led
            ? [[LED.level, led.level] as const, [LED.toNext, led.toNext] as const]
            : []),
        ...(tracked.has('carried')
            ? GOODS.map((_, good) => [goodCounter(good), goods.get(good) ?? 0] as const)
            : []),
        ...(tracked.has('story')
            ? [
                  ...raw.orbs.flatMap((found, kind) =>
                      found > 0 ? [[orbCounter(kind), found] as const] : [],
                  ),
                  [SEED_COUNTER, raw.seeds] as const,
                  [CHEST_COUNTER, raw.chests] as const,
              ]
            : []),
    ]);
}

/** What is held, by the items' ids: a kind left out of it is one that isn't read. */
function inventoryOf(raw: Raw, spells: readonly string[], tracked: Tracked): string[] {
    return [
        ...spells,
        ...(tracked.has('carried') ? idsOf(raw.bags) : []),
        ...(tracked.has('weapons')
            ? raw.weapons.flatMap((forged, kind) =>
                  forged === null ? [] : (weaponOf(kind, forged) ?? []),
              )
            : []),
    ];
}

function whereIn(raw: Raw): Pick<GameState, 'locationId' | 'position'> {
    if (raw.isInFlight && raw.fliesItself) return { locationId: MENUS, position: null };
    if (raw.isInFlight) {
        const [x, y, z] = toWorld(raw.worldX % WORLD_PLACES, raw.worldY % WORLD_PLACES);
        const headingDeg = flightHeading(raw.heading);
        return { locationId: WORLD, position: { x, y, z, headingDeg, roomId: WORLD_ROOM } };
    }
    const place = partOf(raw.map)?.place;
    /* a scene of the story's own, where nobody walks, is nowhere on a map */
    if (place === undefined) return { locationId: MENUS, position: null };
    const [x, y, z] = toWorld(raw.x, raw.y);
    const headingDeg = headingOf(raw.facing);
    return {
        locationId: place,
        position: headingDeg === undefined ? null : { x, y, z, headingDeg, roomId: raw.map },
    };
}

function spellsIn(party: readonly Hero[]): Required<Pick<GameState, 'flagSets' | 'inventory'>> {
    const of = (who: number): number[] =>
        /* somebody who isn't there has none: a list left out reads as not known */
        [...(party.find(hero => hero.who === who)?.spells ?? SPIRITS.map(() => 0))];
    const sets = { [GIRL]: of(GIRL), [SPRITE]: of(SPRITE) };
    return {
        flagSets: { [spellSet(GIRL)]: sets[GIRL], [spellSet(SPRITE)]: sets[SPRITE] },
        inventory: SPELLS.filter(
            ({ who, index, mask }) => ((sets[who][index] ?? 0) & mask) !== 0,
        ).map(({ id }) => id),
    };
}

interface Look {
    readonly raw: Raw;
    readonly party: readonly Hero[];
    /** the kinds of a fight told of on this map */
    readonly told: ReadonlySet<number>;
}

function stateOf({ raw, party, told }: Look, asOf: number, tracked: Tracked): GameState {
    const { locationId, position } = whereIn(raw);
    const spells = tracked.has('spells') ? spellsIn(party) : { flagSets: {}, inventory: [] };
    const counters = countersOf(raw, party, tracked);
    const inHand = counters[heroCounter(raw.led, 'weapon')];
    const isHeldRead = ['spells', 'carried', 'weapons'] as const;
    /* in flight, and where nobody walks, there is nobody about, and nobody to fight */
    const isAbout = position !== null && !raw.isInFlight;
    return {
        phase: 'in_stage',
        provenance: { source: 'ram', asOf },
        locationId,
        position: tracked.has('position') ? position : null,
        ...(tracked.has('around') && isAbout ? aroundThem({ ...raw, party, told }) : {}),
        objectives: {},
        flags: {},
        ...(isHeldRead.some(group => tracked.has(group))
            ? { inventory: inventoryOf(raw, spells.inventory, tracked) }
            : {}),
        ...(inHand === undefined ? {} : { equipped: weaponId(inHand) }),
        flagSets: {
            ...spells.flagSets,
            ...(tracked.has('around')
                ? { [FIGHT_SET]: fightBytes(isAbout ? fought(told) : []) }
                : {}),
            ...(tracked.has('story') ? { [STORY_SET]: [...raw.story] } : {}),
        },
        counters,
    };
}

type Said = { readonly says: GameState | null } | null;

/** Who of a fight was told of, and on which map: on another nobody was yet. */
interface Told {
    readonly map: number;
    readonly kinds: ReadonlySet<number>;
}
const NOBODY: Told = { map: -1, kinds: new Set() };

class Session {
    private last: GameState | null = null;
    private told = NOBODY;
    /** what is next goes by the story's marks alone: worked out again only once they change */
    private next: { readonly marks: string; readonly flags: Record<string, boolean> } | null = null;

    constructor(
        private readonly memory: GameMemory,
        private readonly tracked: Tracked,
    ) {}

    /** null when any of it can't be read, or before there is anything to say */
    sample(): GameState | null {
        const { last, told } = this;
        const frame = (): number | null =>
            this.memory.read(WORK_RAM + BigInt(RAM.frames), 2)?.readUInt16LE(0) ?? null;
        /* a look the game moved on under may be of two moments: nothing of it is kept */
        const sample = seqlockSample(frame, () => {
            this.last = last;
            this.told = told;
            return this.look();
        });
        if (sample) return sample.value.says;
        this.last = last;
        this.told = told;
        return null;
    }

    private look(): Said {
        const raw = readRaw(this.memory);
        if (!raw || !this.tracked.has('place')) return null;
        const asOf = Date.now();
        if (!raw.party || raw.map >= MAPS) {
            this.last = null;
            this.told = NOBODY;
            return { says: outOfPlay(asOf) };
        }
        /* the next map's number is there before the heroes are: what was last so stands */
        if (raw.isSeen && !raw.isLeaving) {
            const { map, kinds } = this.told;
            this.told = {
                map: raw.map,
                kinds: toldOf(raw.others, raw.map === map ? kinds : NOBODY.kinds),
            };
            const now = { raw, party: raw.party, told: this.told.kinds };
            this.last = this.withNext(stateOf(now, asOf, this.tracked));
        }
        return { says: this.last };
    }

    private withNext(state: GameState): GameState {
        const marks = state.flagSets?.[STORY_SET]?.join();
        if (marks === undefined) return state;
        if (this.next?.marks !== marks) this.next = { marks, flags: nextFlags(state) };
        return { ...state, flags: { ...state.flags, ...this.next.flags } };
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
