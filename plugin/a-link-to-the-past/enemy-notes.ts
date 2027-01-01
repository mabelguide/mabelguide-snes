import {
    actorLabelToSlug,
    type ActorFacts,
    type ActorNotesFile,
    type AssetOutput,
} from '@mabelguide/sdk';
import { Machine } from '../console/machine.js';
import { RAM, ROM, ROUTINE } from './addresses.js';
import { ACTOR_NOTES, BOSSES, metBoss, type Boss } from './bosses.js';
import { ENEMIES, type Enemy } from './enemy-list.js';
import { homesOf, type Home } from './enemy-places.js';
import { drawEnemies, pictureId, pictureOutput } from './enemy-pictures.js';
import {
    AREA_FILTER,
    BOSS_KIND,
    ENEMY_KIND,
    KIND_FILTER,
    seenOne,
    UNDER_ROOFS,
} from './enemy-reference.js';
import { DARK } from './overworld-size.js';
import { findPalace } from './palaces.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { quarterSeen } from './room-flags.js';

/*
 * The list of enemies in Ref and the card of each on the Map: its picture and what hurts it from the
 * player's cartridge, and how to fight it in our own words.
 */

/* the cartridge's classes of harm that a card speaks of; a word for each that names no find */
const SWORD = 1;
const WEAPONS: ReadonlyArray<readonly [harm: number, name: string]> = [
    [SWORD, 'Your first sword'],
    [6, 'Arrows'],
    [8, 'Bombs'],
    [11, 'Fire'],
    [12, 'Ice'],
];
/* past the numbers are signs of what else it does: burnt to nothing, or frozen for good */
const FIRST_SIGN = 249;
const ENDS_IT: ReadonlySet<number> = new Set([253, 254]);
const CLASSES = 16;
const LEVELS = 8;
const EIGHTHS_A_HEART = 8;
const TOUCH = 0x0f;
const ARMOURS = 3;

/** What each class of harm takes from a kind, by the cartridge's own tables. */
export function harmsOf(machine: Machine, kind: number): number[] {
    return Array.from({ length: CLASSES }, (_, harm) => {
        const level = machine.wram[RAM.harmLevels + kind * CLASSES + harm] ?? 0;
        return machine.read(ROM.harms + harm * LEVELS + level);
    });
}

/** The console with the table of what hurts whom unpacked, as the game does as it starts. */
export function withHarms(rom: Uint8Array): Machine {
    const machine = new Machine(rom);
    machine.run(ROUTINE.unpackHarms);
    return machine;
}

const FRACTIONS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
function heartsOf(eighths: number): string {
    const whole = Math.floor(eighths / EIGHTHS_A_HEART);
    const text = `${whole === 0 ? '' : whole}${FRACTIONS[eighths % EIGHTHS_A_HEART] ?? ''}`;
    return `${text} ${eighths > EIGHTHS_A_HEART ? 'hearts' : 'heart'}`;
}

const EVERY = ['Every weapon'];

function hurtsOf(machine: Machine, { kinds, health, oneHit, hasOwnRules }: Enemy) {
    if (hasOwnRules) return { weakTo: [], immuneTo: [], hits: [] };
    const harms = harmsOf(machine, kinds[0]);
    /* with no health left to take, the least harm ends it */
    const most = oneHit ? 1 : health.reduce((a, b) => Math.max(a, b), 0);
    const of = (is: (harm: number) => boolean) =>
        WEAPONS.filter(([harm]) => is(harms[harm] ?? 0)).map(([, name]) => name);
    const sword = harms[SWORD] ?? 0;
    const weakTo = of(harm => ENDS_IT.has(harm) || (harm >= most && harm < FIRST_SIGN));
    return {
        weakTo: most === 0 ? [] : weakTo.length === WEAPONS.length ? EVERY : weakTo,
        /* one that only a better sword or a spell hurts isn't safe from everything */
        immuneTo: harms.every(harm => harm === 0) ? EVERY : of(harm => harm === 0),
        hits: (oneHit ? [most] : health).map(left => (sword === 0 || sword >= FIRST_SIGN ? 0 : Math.ceil(left / sword))),
    };
}

const either = (values: readonly (string | number)[]): string => [...new Set(values)].join(' or ');

function statsOf(machine: Machine, { kinds, health, ...enemy }: Enemy, hits: readonly number[]) {
    const touch = enemy.touch ?? machine.read(ROM.touches + kinds[0]) & TOUCH;
    const eighths = machine.read(ROM.harmsToHim + touch * ARMOURS);
    return [
        ...(health.length > 1 ? [{ label: 'Health', value: either(health) }] : []),
        ...(hits.length > 0 && hits.every(n => n > 0)
            ? [{ label: 'Hits from your first sword', value: either(hits) }]
            : []),
        /* one that comes in two strengths hits as hard as it is strong: no one number is right */
        ...(eighths > 0 && health.length <= 1
            ? [{ label: 'Damage by touch', value: `${heartsOf(eighths)} in green clothes` }]
            : []),
    ];
}

const placeOf = ({ at }: Home): string => {
    if ('area' in at) return (at.area.index & DARK) === 0 ? LIGHT_WORLD.id : DARK_WORLD.id;
    return at.room.palace?.id ?? UNDER_ROOFS;
};

/* he was in the part of the room it lives in: every one of those once */
function seenAt(homes: readonly Home[]) {
    const parts = new Map(
        homes.flatMap(({ at }) =>
            'room' in at ? [[`${at.room.id}-${at.quarter}`, quarterSeen(at.room.id, at.quarter)]] : [],
        ),
    );
    return [...parts.values()];
}

function factsOf(machine: Machine, enemy: Enemy, homes: readonly Home[], isDrawn: boolean): ActorFacts {
    const { weakTo, immuneTo, hits } = hurtsOf(machine, enemy);
    const [hp, ...more] = enemy.health;
    return {
        name: enemy.name,
        seenWhen: { any: [seenOne(ENEMIES.indexOf(enemy)), ...(enemy.isDisguised ? [] : seenAt(homes))] },
        ...(isDrawn ? { picture: pictureId(enemy.key) } : {}),
        filters: {
            [KIND_FILTER]: [ENEMY_KIND],
            [AREA_FILTER]: [...new Set(homes.map(placeOf))],
        },
        ...(hp !== undefined && more.length === 0 ? { hp } : {}),
        stats: statsOf(machine, enemy, hits),
        ...(weakTo.length > 0 ? { weakTo } : {}),
        ...(immuneTo.length > 0 ? { immuneTo } : {}),
        tip: enemy.tip,
    };
}

function bossFacts(boss: Boss): ActorFacts {
    const palace = boss.palace === undefined ? undefined : findPalace(boss.palace);
    return {
        name: boss.name,
        seenWhen: metBoss(boss),
        filters: {
            [KIND_FILTER]: [BOSS_KIND],
            [AREA_FILTER]: [palace?.id ?? DARK_WORLD.id],
        },
        ...(boss.health === undefined ? {} : { hp: boss.health }),
        tip: boss.how,
    };
}

/** What each one's card says, and each one's picture. */
export function enemyOutputs(rom: Uint8Array): AssetOutput[] {
    const machine = withHarms(rom);
    const homes = homesOf(rom, machine);
    const pictures = drawEnemies(rom, homes);
    const file: ActorNotesFile = {
        actors: Object.fromEntries([
            ...ENEMIES.flatMap(enemy => {
                const at = homes.filter(h => h.enemy === enemy);
                /* the page's list goes by place: one that lives nowhere has none */
                if (at.length === 0) return [];
                return [[enemy.key, factsOf(machine, enemy, at, pictures.has(enemy.key))] as const];
            }),
            ...BOSSES.map(boss => [actorLabelToSlug(boss.name), bossFacts(boss)] as const),
        ]),
    };
    return [
        ...[...pictures].map(([key, picture]) => pictureOutput(key, picture)),
        { kind: 'notes', id: ACTOR_NOTES, json: JSON.stringify(file) },
    ];
}
