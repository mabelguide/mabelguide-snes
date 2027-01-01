import {
    actorLabelToSlug,
    type ActorFacts,
    type ActorNotesFile,
    type AssetOutput,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { findBoss, metBoss } from './bosses.js';
import { FOE_AREAS } from './foe-areas.js';
import { drawFoe, foePicture } from './foe-pictures.js';
import { findFightAt } from './fights.js';
import { AREA_FILTER, BOSS_KIND, FOE_KIND, FOE_NOTES, KIND_FILTER } from './foe-reference.js';
import { foeRecord, homesOf, type FoeRecord, type Home } from './foe-table.js';
import { tipFor } from './foe-tips.js';
import { BUTTERFLY, FOES, foeName, isMet, type Foe } from './foes.js';
import type { Gazetteer } from './gazetteer.js';
import { happened } from './marks.js';
import { THING_NAMES } from './things.js';

/* Each enemy's card, and its row in Ref: its numbers and its picture from the player's cartridge. */

const WORKS = ['PSI Fire', 'PSI Freeze', 'Flashes', 'Paralysis', 'Hypnosis'] as const;
/* the first two are harm, and the cartridge gives how much of it goes through; the others work or
 * don't, and the same number says how often */
const HARM = 2;
const NEARLY_NOTHING = 3;
const isLittle = (i: number, resists: number): boolean =>
    i < HARM ? resists === 2 : resists > 0 && resists < NEARLY_NOTHING;

function worksOn({ resists }: FoeRecord) {
    const of = (is: (resists: number, i: number) => boolean): string[] =>
        WORKS.filter((_, i) => is(resists[i] ?? 0, i));
    const weakTo = of(n => n === 0);
    const withLittle = of((n, i) => isLittle(i, n));
    const immuneTo = of(n => n >= NEARLY_NOTHING);
    return {
        ...(weakTo.length > 0 ? { weakTo } : {}),
        ...(withLittle.length > 0 ? { resists: withLittle } : {}),
        ...(immuneTo.length > 0 ? { immuneTo } : {}),
    };
}

/* an offense is a byte: one it would take more than that for is never beaten so */
const MOST_OFFENSE = 255;
/* his side's levels together, by how many times the enemy's own: half of them run, then all. Some
 * places' enemies run sooner, whatever his level: once what guards the place is beaten */
const SOME_RUN = 6;
const ALL_RUN = 10;

function numbersOf(shapes: readonly FoeRecord[], first: FoeRecord, isWild: boolean) {
    const { experience, money, hp, defense, level } = first;
    const flees = shapes.every(shape => shape.flees && shape.level === level);
    const offense = Math.ceil((hp + defense) / 2);
    return [
        { label: 'Experience', value: experience.toLocaleString('en-US') },
        { label: 'Money', value: `$${money.toLocaleString('en-US')}` },
        ...(isWild && offense <= MOST_OFFENSE
            ? [
                  {
                      label: 'Won at a touch',
                      value: `alone and from behind, once one of you has ${offense} Offense`,
                  },
              ]
            : []),
        ...(isWild && flees
            ? [
                  {
                      label: 'Runs from you',
                      value: `at the latest once your levels add up to more than ${level * ALL_RUN}; some from ${level * SOME_RUN}`,
                  },
              ]
            : []),
    ];
}

const thingId = (thing: number): string => `thing_${thing}`;
function dropsOf(shapes: readonly FoeRecord[]): Pick<ActorFacts, 'drops'> {
    const drops = new Map(shapes.flatMap(({ drop }) => (drop ? [[drop.thing, drop.chance]] : [])));
    return drops.size === 0
        ? {}
        : {
              drops: [...drops].map(([thing, chance]) => ({
                  item: need(THING_NAMES[thing], `no thing ${thing}`),
                  itemId: thingId(thing),
                  chance,
              })),
          };
}

/* been through where it walks about; where it came only later, since then */
function seenAt(homes: readonly Home[]): Condition[] {
    return homes.flatMap(({ area, from }) => {
        const been = FOE_AREAS.get(area)?.been;
        const isAlwaysThere = homes.some(home => home.area === area && home.from === null);
        if (!been || (from !== null && isAlwaysThere)) return [];
        return [from === null ? been : { all: [been, happened(from)] }];
    });
}

/* one that walks about nowhere is under no place */
function listedUnder(kind: string, homes: readonly Home[]): NonNullable<ActorFacts['filters']> {
    const areas = [...new Set(homes.flatMap(({ area }) => FOE_AREAS.get(area)?.id ?? []))];
    return { [KIND_FILTER]: [kind], ...(areas.length > 0 ? { [AREA_FILTER]: areas } : {}) };
}

/* said only of one that lives in one place: whoever has met it has been there. Of any other the card would name places he hasn't
 * seen, for all its lines are told at once */
export function livesIn(areas: readonly string[]): Pick<ActorFacts, 'where'> {
    const [only, ...more] = new Set(areas);
    return only === undefined || more.length > 0 ? {} : { where: [only] };
}

interface Met {
    /** where it walks about, and the towns and caves where it stands and waits */
    readonly homes: readonly Home[];
    readonly stands: readonly string[];
}

function factsOf(
    foe: Foe,
    shapes: readonly FoeRecord[],
    { homes, stands }: Met,
    picture: string | null,
): ActorFacts {
    const first = need(shapes[0], foe.name);
    const boss = foe.numbers.map(findBoss).find(b => b !== undefined);
    /* one that comes in several shapes has no one number of anything */
    const isOne = shapes.every(shape => shape.hp === first.hp && shape.offense === first.offense);
    const met = boss ? metBoss(boss) : isMet(foe);
    return {
        name: foe.name,
        seenWhen: { any: [met, ...seenAt(homes)] },
        ...(picture === null ? {} : { picture }),
        ...livesIn([...homes.map(({ area }) => area), ...stands]),
        filters: listedUnder(boss ? BOSS_KIND : FOE_KIND, homes),
        ...(isOne ? { hp: first.hp, stats: numbersOf(shapes, first, homes.length > 0) } : {}),
        ...(isOne ? worksOn(first) : {}),
        ...dropsOf(shapes),
        tip: boss?.how ?? tipFor(shapes),
    };
}

/** The first of its shapes that the game draws. */
const drawnOf = (rom: Cartridge, shapes: readonly FoeRecord[]) => {
    for (const shape of shapes) {
        const picture = drawFoe(rom, shape);
        if (picture) return picture;
    }
    return null;
};

/* as the game's own list of names has it, and no enemy: it fights nobody */
const butterfly = (homes: readonly Home[]): ActorFacts => ({
    name: foeName(BUTTERFLY),
    seenWhen: { any: [isMet({ numbers: [BUTTERFLY] }), ...seenAt(homes)] },
    filters: listedUnder(FOE_KIND, homes),
    tip: 'No enemy at all: walk into it, and it gives each of you some PP back.',
});

export function foeOutputs(gazetteer: Gazetteer): AssetOutput[] {
    const { rom } = gazetteer.world;
    const homes = homesOf(gazetteer);
    const standing = gazetteer.floors.flatMap(({ people, area }) =>
        people.flatMap(({ id }) => {
            const fight = findFightAt(id);
            return fight ? [{ enemy: fight.foe, area }] : [];
        }),
    );
    const pictures: AssetOutput[] = [];
    const cards = FOES.map(foe => {
        const shapes = foe.numbers.map(number => foeRecord(rom, number));
        const picture = drawnOf(rom, shapes);
        if (picture) pictures.push(foePicture(foe.key, picture));
        const at = homes.filter(home => foe.numbers.includes(home.foe));
        const stands = standing
            .filter(({ enemy }) => foe.numbers.includes(enemy))
            .map(({ area }) => area);
        return [foe.key, factsOf(foe, shapes, { homes: at, stands }, picture && foe.key)] as const;
    });
    const file: ActorNotesFile = {
        actors: Object.fromEntries([
            ...cards,
            [
                actorLabelToSlug(foeName(BUTTERFLY)),
                butterfly(homes.filter(h => h.foe === BUTTERFLY)),
            ],
        ]),
    };
    return [...pictures, { kind: 'notes', id: FOE_NOTES, json: JSON.stringify(file) }];
}
