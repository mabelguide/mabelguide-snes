import {
    actorLabelToSlug,
    type ActorFacts,
    type ActorNotesFile,
    type ActorNotesReference,
    type Condition,
} from '@mabelguide/sdk';
import { ROM } from './addresses.js';
import { battleOf, foesOfBets } from './called-in.js';
import { happened, hasMet, isFought } from './flags.js';
import { elementsIn, OF_FOE, tipFor } from './foe-tips.js';
import type { Gazetteer } from './gazetteer.js';
import { ITEM_NAMES } from './names.js';
import { foePictureId, hasPicture } from './pictures.js';
import type { Rom } from './rom.js';
import { SIDES } from './side-quests.js';
import { waysOver } from './step-marks.js';
import { CHAPTERS, STEPS, TURNED, type Step } from './steps.js';
import { pageLetters } from './text.js';

/*
 * The list of enemies in Ref, from the player's cartridge: HP, what each is weak to, what it
 * carries and where it comes by chance. The save keeps which battles were fought, so an enemy is
 * named once he has met it; whom the game leaves out of that is named with the step he is beaten in.
 */

export const FOES_ASSET = 'enemies';
export const FOES_FILE = `notes/${FOES_ASSET}.json`;
const KIND_FILTER = 'kind';
const BOSS = 'boss';
export const FOES_REFERENCE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What each is weak to and what it carries, from your own cartridge. One is named here once you have fought it.',
    filters: [{ id: KIND_FILTER, label: 'Kind', choices: [{ id: BOSS, label: 'Bosses' }] }],
};

const FOES = 384;
const FOE_BYTES = 32;
const NAME_BYTES = 10;
const NOTHING = 0xff;

const BATTLES = 576;
const RULE_BYTES = 4;
/** the save keeps marks for the first 512, and only for those with an enemy of the first 256 */
export const MARKED_BATTLES = 512;
const MARKED_FOES = 256;
const LEFT_OUT = 0x02;

const GROUP_BYTES = 8;
const IN_A_GROUP = 4;
/* then it is one of four in a row */
const ONE_OF_FOUR = 0x8000;
const MAP_RECORD_BYTES = 33;
const HAS_BATTLES = 0x80;
const WORLD_PARTS = 64;
const GROUNDS = ['grass', 'forest', 'desert', 'wasteland'] as const;
const VELDT = 0xff;

const isMarked = (rom: Rom, battle: number, foes: readonly number[]): boolean =>
    battle < MARKED_BATTLES &&
    (rom.byte(ROM.battleRules + battle * RULE_BYTES + 3) & LEFT_OUT) === 0 &&
    foes.some(foe => foe < MARKED_FOES);

/** The battles a group can bring. */
function battlesOf(rom: Rom, group: number): number[] {
    const at = ROM.chanceGroups + group * GROUP_BYTES;
    return Array.from({ length: IN_A_GROUP }, (_, i) => rom.word(at + i * 2)).flatMap(word => {
        const first = word & ~ONE_OF_FOUR;
        return word & ONE_OF_FOUR ? [0, 1, 2, 3].map(n => first + n) : [first];
    });
}

/* an area's name, without the part of it */
type Meetings = Map<number, Set<string>>;

function whereByChance(rom: Rom, gazetteer: Gazetteer): Meetings {
    const where: Meetings = new Map();
    const note = (group: number, place: string): void => {
        for (const battle of battlesOf(rom, group))
            for (const foe of battleOf(rom, battle).atFirst)
                where.set(foe, (where.get(foe) ?? new Set()).add(place));
    };
    for (const [map, { places }] of gazetteer.maps) {
        const [area] = places[0]?.names ?? [];
        const isFought = rom.byte(ROM.maps + map * MAP_RECORD_BYTES + 5) & HAS_BATTLES;
        if (area !== undefined && isFought) note(rom.byte(ROM.mapGroups + map), area);
    }
    for (let i = 0; i < 2 * WORLD_PARTS * GROUNDS.length; i++) {
        const group = rom.byte(ROM.worldGroups + i);
        const ground = GROUNDS[i % GROUNDS.length];
        if (group !== VELDT) note(group, `World Map, on ${ground}`);
    }
    return where;
}

/* these files hold no named conditions: a step of the first world is over in the second too */
const lastBefore = CHAPTERS.findIndex(c => c.id === 'chapter-alone');
const isOver = (step: Step): Condition => {
    const isBefore = CHAPTERS.slice(0, lastBefore).some(c => c.steps.includes(step));
    const later = isBefore ? [happened(TURNED)] : [];
    return { any: [...waysOver(step), ...later] };
};
interface Told {
    readonly foes: readonly number[];
    readonly when: Condition;
    /** a place's id, or its name */
    readonly place: string;
    readonly tip?: string;
}
export const TOLD: readonly Told[] = [
    ...STEPS.flatMap(step =>
        (step.fights ?? []).flatMap(({ foes, tip }) =>
            foes ? [{ foes, when: isOver(step), place: step.place, tip }] : [],
        ),
    ),
    ...SIDES.flatMap(({ foes, done, where }) => (foes ? [{ foes, when: done, place: where }] : [])),
];

const itemName = (item: number): string => ITEM_NAMES[item] ?? `Item ${item}`;
const MOST_LINES = 8;
/* of eight times it falls, seven bring the common thing */
const RARELY = 1 / 8;
const MOSTLY = 7 / 8;

interface Foe {
    readonly number: number;
    readonly name: string;
    readonly level: number;
    readonly hp: number;
}

export function readFoe(rom: Rom, number: number): Foe {
    const at = ROM.foes + number * FOE_BYTES;
    return {
        number,
        name: pageLetters(rom, ROM.foeNames + number * NAME_BYTES, NAME_BYTES),
        level: rom.byte(at + OF_FOE.level),
        hp: rom.word(at + OF_FOE.hp),
    };
}

function carries(rom: Rom, foe: number): Pick<ActorFacts, 'drops' | 'stats'> {
    const [rareSteal, steal, rareDrop, drop] = rom.part(ROM.foeItems + foe * 4, 4);
    const named = (a?: number, b?: number): string[] => [
        ...new Set([a, b].flatMap(n => (n === undefined || n === NOTHING ? [] : [itemName(n)]))),
    ];
    const steals = named(steal, rareSteal);
    const drops = [
        { item: drop, chance: MOSTLY },
        { item: rareDrop, chance: RARELY },
    ].flatMap(({ item, chance }) =>
        item === undefined || item === NOTHING
            ? []
            : [{ item: itemName(item), itemId: `item_${item}`, chance }],
    );
    const isOne = drop === rareDrop;
    return {
        ...(steals.length > 0
            ? { stats: [{ label: 'Steal', value: steals.join(', rarely ') }] }
            : {}),
        ...(drops.length === 0
            ? {}
            : {
                  drops: isOne
                      ? drops.slice(0, 1).map(({ item, itemId }) => ({ item, itemId }))
                      : drops,
              }),
    };
}

/** Each enemy's card, and which numbers of the cartridge are of it. */
export function foeCards(
    rom: Rom,
    gazetteer: Gazetteer,
): Array<{ readonly key: string; readonly numbers: readonly number[]; readonly facts: ActorFacts }> {
    const chance = whereByChance(rom, gazetteer);
    const met = new Map<number, number[]>();
    /* whoever is in no battle as it begins: what the card says of when they come */
    const comesIn = new Map<number, string>();
    for (const foe of foesOfBets(rom)) comesIn.set(foe, 'For a bet at the Colosseum');
    const atFirst = new Set<number>();
    for (let battle = 0; battle < BATTLES; battle++) {
        const { atFirst: foes, calledIn } = battleOf(rom, battle);
        for (const foe of foes) atFirst.add(foe);
        const [whose] = foes;
        if (whose !== undefined)
            for (const foe of calledIn)
                comesIn.set(foe, `Midway through the fight with ${readFoe(rom, whose).name}`);
        if (isMarked(rom, battle, foes))
            for (const foe of new Set(foes)) met.set(foe, [...(met.get(foe) ?? []), battle]);
    }
    for (const foe of atFirst) comesIn.delete(foe);
    const all = Array.from({ length: FOES }, (_, n) => readFoe(rom, n)).flatMap(foe => {
        const told = TOLD.filter(({ foes }) => foes.includes(foe.number));
        /* in the fight itself too, before the save has its mark; some never get one */
        const when = [
            isFought(foe.number),
            ...(met.get(foe.number) ?? []).map(hasMet),
            ...told.map(t => t.when),
        ];
        /* a scene's stand-in has no name, and one in no battle is never met */
        return foe.name === '' || !(atFirst.has(foe.number) || comesIn.has(foe.number)) ? [] : [{ ...foe, when, told }];
    });
    const facts = (
        { number, level, when, told }: (typeof all)[number],
        name: string,
    ): ActorFacts => {
        const at = ROM.foes + number * FOE_BYTES;
        const { stats = [], drops } = carries(rom, number);
        const tip = told.find(t => t.tip !== undefined)?.tip ?? tipFor(rom, at);
        const lists = {
            weakTo: elementsIn(rom.byte(at + OF_FOE.weak)),
            absorbs: elementsIn(rom.byte(at + OF_FOE.absorbs)),
            immuneTo: elementsIn(rom.byte(at + OF_FOE.immune)),
        };
        const placeOf = (id: string): string => {
            const place = [...gazetteer.maps.values()]
                .flatMap(m => m.places)
                .find(p => p.id === id);
            return place?.names.join(', ') ?? (id.startsWith('world-') ? 'World Map' : id);
        };
        const comes = comesIn.get(number);
        const where = [
            ...new Set([...told.map(t => placeOf(t.place)), ...(chance.get(number) ?? [])]),
        ];
        return {
            name,
            seenWhen: { any: when },
            ...(hasPicture(rom, number) ? { picture: foePictureId(number) } : {}),
            ...(where.length > 0 ? { where: where.slice(0, MOST_LINES) } : {}),
            hp: rom.word(at + OF_FOE.hp),
            stats: [
                ...(comes === undefined ? [] : [{ label: 'Comes in', value: comes }]),
                { label: 'Level', value: String(level) },
                { label: 'MP', value: String(rom.word(at + OF_FOE.mp)) },
                { label: 'EXP', value: String(rom.word(at + OF_FOE.exp)) },
                { label: 'GP', value: String(rom.word(at + OF_FOE.gp)) },
                ...stats,
            ],
            ...Object.fromEntries(Object.entries(lists).filter(([, list]) => list.length > 0)),
            ...(drops ? { drops } : {}),
            ...(tip === undefined ? {} : { tip }),
            ...(told.length > 0 ? { filters: { [KIND_FILTER]: [BOSS] } } : {}),
        };
    };
    const inOrder = all.sort((a, b) => a.level - b.level || a.number - b.number);
    const named = (name: string, level?: number): number =>
        all.filter(f => f.name === name && (level === undefined || f.level === level)).length;
    const titleOf = ({ name, level, hp }: Foe): string => {
        /* two of a name are told apart by their level, or else by their HP */
        if (named(name) < 2) return name;
        return named(name, level) < 2
            ? `${name}, level ${level}`
            : `${name}, level ${level}, ${hp} HP`;
    };
    /* one alike in all of it is the same enemy, met again in another fight */
    const byTitle = new Map<string, typeof all>();
    for (const foe of inOrder) {
        const title = titleOf(foe);
        byTitle.set(title, [...(byTitle.get(title) ?? []), foe]);
    }
    return [...byTitle].flatMap(([title, alike]) => {
        const [first] = alike;
        if (!first) return [];
        const when = alike.flatMap(foe => foe.when);
        return [
            {
                key: `${actorLabelToSlug(title) || 'enemy'}-${first.number}`,
                numbers: alike.map(foe => foe.number),
                facts: facts({ ...first, when }, title),
            },
        ];
    });
}

export const foeNotes = (rom: Rom, gazetteer: Gazetteer): ActorNotesFile => ({
    actors: Object.fromEntries(foeCards(rom, gazetteer).map(({ key, facts }) => [key, facts])),
});
