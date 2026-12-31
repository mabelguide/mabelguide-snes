import {
    type ActorFacts,
    type ActorNotesFile,
    type AssetOutput,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { BOSSES as BOSS_BEINGS, ENEMY, ENEMY_RECORD, ROM, STATE_CHECK } from './addresses.js';
import { roomsIn } from './area-map.js';
import { ENEMIES, type Enemy } from './enemy-list.js';
import { drawBosses } from './boss-pictures.js';
import { drawEnemies, pictureId, pictureOutput } from './enemy-pictures.js';
import { AREA_FILTER, BOSS_KIND, ENEMIES_ASSET, KIND_FILTER } from './enemy-reference.js';
import { bossBeaten, happened } from './flags.js';
import { BOSSES, metBoss, pageOfBoss, type Boss } from './foes.js';
import { portraits } from './portraits.js';
import { PLACES } from './places.js';
import type { Rom } from './rom.js';
import { beingsIn, type Room, type RoomState } from './rooms.js';

/*
 * The list of enemies in Ref and the card of each on the Map: its picture and numbers from the
 * player's cartridge, and how to fight it in our own words. One is named once she has been in a room
 * where it lives, a boss once she has been in its room or beaten it.
 */

const CHARGED = 0x13;
/* The weapons a list says something of, in its own places; a word for each that names no find. */
const WEAPONS: ReadonlyArray<readonly [at: number, name: string]> = [
    [0x00, 'Your plain beam'],
    [CHARGED, 'A charged shot'],
    [0x0c, 'A missile'],
    [0x0d, 'A super missile'],
    [0x0e, 'A bomb'],
    [0x0f, 'A power bomb'],
];
/* the freezing beam: it freezes what it would have killed, unless marked not to, or does only that */
const FREEZING = 0x02;
const NEVER_FROZEN = 0x80;
const ONLY_FROZEN = 0xff;
/* every beam, shot, bomb and move the list has */
const ALL_WAYS = 0x15;
/** twice this many times the weapon's own harm: 2 is as much as it says */
const TIMES = 0x7f;
const AS_IT_SAYS = 2;
/* the game gives this to what no number of shots is meant to finish */
const NO_HEALTH = 0x7fff;

function hurtsOf(rom: Rom, kind: number) {
    const list =
        ROM.enemyHurts |
        (rom.word((ROM.enemies | kind) + ENEMY_RECORD.hurts) || ENEMY_RECORD.hurtsOfMost);
    const timesOf = (at: number): number => {
        const value = rom.byte(list + at);
        return value === ONLY_FROZEN ? 0 : value & TIMES;
    };
    const named = (is: (times: number) => boolean) =>
        WEAPONS.filter(([at]) => is(timesOf(at))).map(([, name]) => name);
    const cold = rom.byte(list + FREEZING);
    return {
        weakTo: named(times => times > AS_IT_SAYS),
        immuneTo: Array.from({ length: ALL_WAYS }, (_, at) => at).every(at => timesOf(at) === 0)
            ? ['Every weapon']
            : named(times => times === 0),
        canFreeze:
            cold === ONLY_FROZEN ||
            ((cold & NEVER_FROZEN) === 0 && timesOf(FREEZING) + timesOf(CHARGED) > 0),
    };
}

function numbersOf(rom: Rom, kind: number): ActorFacts {
    const record = ROM.enemies | kind;
    const health = rom.word(record + ENEMY_RECORD.health);
    return health === 0 || health >= NO_HEALTH ? {} : { hp: health };
}

function factsOf(rom: Rom, enemy: Enemy, met: readonly Meeting[], isDrawn: boolean): ActorFacts {
    const [kind] = enemy.kinds;
    const { canFreeze, ...hurts } = hurtsOf(rom, kind);
    /* one that counts hits goes by none of what the cartridge says of weapons */
    const { weakTo, immuneTo } = enemy.outlasts === 'by hits' ? { weakTo: [], immuneTo: [] } : hurts;
    const touch = rom.word((ROM.enemies | kind) + ENEMY_RECORD.touch);
    return {
        name: enemy.name,
        seenWhen: { any: met.map(m => m.when) },
        ...(isDrawn ? { picture: pictureId(enemy.key) } : {}),
        filters: { [AREA_FILTER]: [...new Set(met.map(m => m.place))] },
        ...(enemy.outlasts ? {} : numbersOf(rom, kind)),
        stats: [
            ...(touch > 0 ? [{ label: 'Damage by touch', value: `${touch} in your first suit` }] : []),
            { label: 'Can be frozen', value: canFreeze ? 'Yes' : 'No' },
        ],
        ...(weakTo.length > 0 ? { weakTo } : {}),
        ...(immuneTo.length > 0 ? { immuneTo } : {}),
        tip: enemy.tip,
    };
}

/** A boss's page: its card on the Map is the same one. */
function bossFacts(rom: Rom, boss: Boss, isDrawn: boolean): ActorFacts {
    const being = need(BOSS_BEINGS.find(b => b.name === boss.name), `no ${boss.name}`).being;
    const page = pageOfBoss(boss.name);
    return {
        name: boss.name,
        seenWhen: metBoss(boss),
        ...(isDrawn ? { picture: pictureId(page) } : {}),
        filters: {
            [KIND_FILTER]: [BOSS_KIND],
            [AREA_FILTER]: [need(PLACES[boss.room.area], `no area for ${boss.name}`).id],
        },
        /* the last of all stands up again with more, twice: no one number is its health */
        ...(being === ENEMY.brain ? {} : numbersOf(rom, being)),
        tip: boss.how,
    };
}

/** Where a kind lives, and what says she has been there while it did. */
interface Meeting {
    readonly place: string;
    readonly when: Condition;
}

const holds = (counter: string): Condition => ({ counter, gte: 1 });

/** What the game looks at to choose a state of a room; nothing for the one it has otherwise. */
function chosenWhen({ check, argument }: RoomState, area: number): Condition | undefined {
    switch (check) {
        case STATE_CHECK.otherwise:
            return undefined;
        case STATE_CHECK.event:
            return happened(argument);
        case STATE_CHECK.boss:
            return bossBeaten(area, argument);
        case STATE_CHECK.morphBallAndMissiles:
            return { all: [{ has: 'morph_ball' }, holds('missilesMax')] };
        case STATE_CHECK.powerBombs:
            return holds('powerBombsMax');
        default:
            /* taken for “always”, it would name who lives there before she can have met them */
            throw new Error(`enemies in a room chosen by ${check.toString(16)}, which has no condition`);
    }
}

/**
 * When a kind is in a room, beside her having been there: always, or only once something has
 * happened.
 */
function sinceOf(room: Room, kind: number, livesIn: (state: RoomState) => ReadonlySet<number>) {
    const states = room.states.filter(state => livesIn(state).has(kind));
    if (states.length === 0) return undefined;
    const since = states.map(state => chosenWhen(state, room.area));
    const known = since.filter(condition => condition !== undefined);
    return { also: known.length < since.length ? [] : known };
}

function meetings(rom: Rom, rooms: readonly Room[]): Map<number, Meeting[]> {
    const out = new Map<number, Meeting[]>();
    const known = new Map<number, ReadonlySet<number>>();
    const livesIn = ({ beings, ...state }: RoomState): ReadonlySet<number> => {
        const kinds = known.get(beings) ?? new Set(beingsIn(rom, { ...state, beings }).map(b => b.id));
        known.set(beings, kinds);
        return kinds;
    };
    PLACES.forEach(({ id: place }, area) => {
        for (const { room, seen } of roomsIn(rom, area, rooms))
            for (const kind of new Set(room.states.flatMap(state => [...livesIn(state)]))) {
                const since = sinceOf(room, kind, livesIn);
                if (!since) continue;
                const when: Condition =
                    since.also.length === 0 ? seen : { all: [seen, { any: since.also }] };
                out.set(kind, [...(out.get(kind) ?? []), { place, when }]);
            }
    });
    return out;
}

/** What the enemies' file says, and each one's picture. */
export function enemyOutputs(
    cartridge: Uint8Array,
    rom: Rom,
    rooms: readonly Room[],
): AssetOutput[] {
    const pictures = drawEnemies(cartridge, rom, rooms);
    const bosses = drawBosses(cartridge, rom, rooms);
    const met = meetings(rom, rooms);
    const file: ActorNotesFile = {
        actors: Object.fromEntries([
            ...ENEMIES.flatMap(enemy => {
                const at = enemy.kinds.flatMap(kind => met.get(kind) ?? []);
                return at.length === 0
                    ? []
                    : [[enemy.key, factsOf(rom, enemy, at, pictures.has(enemy.key))] as const];
            }),
            ...BOSSES.map(boss => {
                const page = pageOfBoss(boss.name);
                return [page, bossFacts(rom, boss, bosses.has(page))] as const;
            }),
        ]),
    };
    return [
        ...[...pictures, ...bosses].map(([key, picture]) => pictureOutput(key, picture)),
        ...portraits({ cartridge, rom, rooms, bosses, enemies: pictures }),
        { kind: 'notes', id: ENEMIES_ASSET, json: JSON.stringify(file) },
    ];
}
