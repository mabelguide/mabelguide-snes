import type { Bytes, GameState } from '@mabelguide/sdk';
import { foeKey, personKey } from './actor-keys.js';
import { HERO, OTHER, PLACED, RECORDS } from './addresses.js';
import { FIGHTS } from './boss-fights.js';
import { FOE_NAMES } from './foe-names.js';
import { DOUBLES, FIRST_BOSS, FIRST_HERO, HELPERS, NO_FOES, TOLD_FOES } from './foe-places.js';
import { isStand } from './keepers.js';
import type { Stretch } from './marks.js';
import { personName } from './people.js';
import { headingOf, toWorld } from './places.js';

/* Who is near on a map, as marks for it: enemies with their HP, people, and the other two heroes. */

type Actor = NonNullable<GameState['enemies']>[number];

/** Somebody in play beside the heroes. */
export interface Other {
    /** which record it is in, behind the heroes' */
    readonly place: number;
    readonly kind: number;
    readonly x: number;
    readonly y: number;
    readonly facing: number;
    readonly left: number;
    readonly full: number;
    /** what speaking to them sets off, where the list of the map still says so */
    readonly event: number | undefined;
}

/* a record is in use at 1, and has more on top of it while its owner is out of play */
const IN_PLAY = 1;
const NOT_DRAWN = 0x80;
const EVENT = 0x7ff;

/** An entry's event, if it and the record name each other: an enemy called in has none of its own. */
function eventOf(placed: Bytes, record: number, entry: number): number | undefined {
    if (entry % PLACED.bytes !== 0 || entry >= PLACED.entries * PLACED.bytes) return undefined;
    const isTheirs =
        (placed.readUInt8(entry + PLACED.state) & 0x80) !== 0 &&
        placed.readUInt16LE(entry + PLACED.record) === record;
    return isTheirs ? placed.readUInt16LE(entry + PLACED.event) & EVENT : undefined;
}

export function othersIn(records: Bytes, placed: Bytes, isFew: boolean): Other[] {
    return Array.from({ length: isFew ? RECORDS.few : RECORDS.others }, (_, i) => i).flatMap(
        place => {
            const at = (RECORDS.heroes + place) * HERO.bytes;
            const kind = records.readUInt8(at + HERO.kind);
            const isShown =
                records.readUInt8(at + HERO.state) === IN_PLAY &&
                (records.readUInt8(at + OTHER.look) & NOT_DRAWN) === 0;
            if (!isShown) return [];
            return [
                {
                    place,
                    kind,
                    x: records.readUInt16LE(at + HERO.x),
                    y: records.readUInt16LE(at + HERO.y),
                    facing: records.readUInt8(at + HERO.facing),
                    left: records.readUInt16LE(at + HERO.hp),
                    full: records.readUInt16LE(at + HERO.maxHp),
                    event: eventOf(placed, at, records.readUInt16LE(at + OTHER.placed)),
                },
            ];
        },
    );
}

interface Scene {
    readonly map: number;
    readonly led: number;
    readonly party: readonly {
        who: number;
        name: string;
        x: number;
        y: number;
        facing: number;
        hp: number;
    }[];
    readonly others: readonly Other[];
    readonly isIn: (stretch: Stretch) => boolean;
    /** the kinds of a fight told of on this map (toldOf) */
    readonly told: ReadonlySet<number>;
}

/* somebody they are fighting already turns into him, with all his HP */
const TURNED_INTO: ReadonlySet<number> = new Set(
    FIGHTS.filter(({ isFrom }) => isFrom !== undefined).map(({ kind }) => kind),
);
const isBossy = (kind: number): boolean => kind >= FIRST_BOSS && kind < FIRST_HERO;
const isOfAFight = (kind: number): boolean => isBossy(kind) || DOUBLES.includes(kind);
const isHurt = ({ left, full }: Other): boolean => left > 0 && left < full;

/**
 * The kinds of a fight that can be told of: a boss stands in his room as it loads, so none is before he has been
 * hurt. Once told they stay so for as long as they are on that map: a wall brings back an eye with all its HP,
 * and for a moment the one just beaten has none left and no mark in the save yet.
 */
export const toldOf = (others: readonly Other[], before: ReadonlySet<number>): Set<number> =>
    new Set([
        ...before,
        ...others
            .filter(
                other => isOfAFight(other.kind) && (TURNED_INTO.has(other.kind) || isHurt(other)),
            )
            .map(({ kind }) => kind),
    ]);

/** The bosses, and who comes with one, that they are fighting: by kind, as Ref tells of them. */
export const fought = (told: ReadonlySet<number>): number[] => [...told].filter(isBossy);

export function aroundThem({
    map,
    led,
    party,
    others,
    isIn,
    told,
}: Scene): Pick<GameState, 'enemies' | 'npcs'> {
    const at = ({ x, y, facing }: { x: number; y: number; facing: number }) => {
        const [wx, wy, wz] = toWorld(x, y);
        const headingDeg = headingOf(facing);
        return {
            x: wx,
            y: wy,
            z: wz,
            roomId: map,
            ...(headingDeg === undefined ? {} : { headingDeg }),
        };
    };
    const foes = others.filter(
        ({ kind, left }) =>
            left > 0 &&
            kind < FIRST_HERO &&
            !NO_FOES.includes(kind) &&
            (told.has(kind) || !isOfAFight(kind)),
    );
    return {
        enemies: foes.map((foe): Actor => {
            const { kind, left, full, place } = foe;
            const isBoss =
                DOUBLES.includes(kind) || (kind >= FIRST_BOSS && !HELPERS.includes(kind));
            return {
                id: `near-${place}`,
                label: FOE_NAMES[kind] ?? 'Enemy',
                ...(isBossy(kind) || TOLD_FOES.has(kind) ? { notes: foeKey(kind) } : {}),
                ...at(foe),
                health: { left, full },
                ...(isBoss ? { boss: true as const } : {}),
            };
        }),
        npcs: [
            ...party
                /* the arrow is the one they lead, and a fallen one only trails behind as a ghost */
                .filter(({ who, hp }) => who !== led && hp > 0)
                .map(hero => ({
                    id: `hero-${hero.who}`,
                    label: hero.name,
                    notes: personKey(FIRST_HERO + hero.who - 1),
                    ...at(hero),
                })),
            ...others.flatMap(other => {
                const label = personName(other.kind, other.event, isIn);
                const isMarked = other.event !== undefined && isStand(map, other.event, isIn);
                return label === undefined || isMarked
                    ? []
                    : [
                          {
                              id: `near-${other.place}`,
                              label,
                              notes: personKey(other.kind),
                              ...at(other),
                          },
                      ];
            }),
        ],
    };
}
