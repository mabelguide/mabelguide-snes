import {
    actorLabelToSlug,
    type ActorFacts,
    type ActorNotesFile,
    type ActorNotesReference,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { BOSSES, MET_IN, type Boss, type Meeting } from './foe-places.js';
import { anyOf, happened, type Mark } from './marks.js';
import { PLACES } from './places.js';
import { FIGHTING, ROOM } from './source.js';
import { CHAPTERS, stepWith, type Step } from './steps.js';
import { nameAt, thingNameOf } from './text.js';
import { thingId } from './things.js';

/*
 * The list of enemies in Ref, from the player's cartridge: HP, what each is weak to and what does
 * nothing to it, what it leaves. The game keeps no list of whom he has met, so those of a place are
 * named once he is there, and a boss while he is fought and after.
 */

export const FOES_ASSET = 'enemies';
export const FOES_FILE = `notes/${FOES_ASSET}.json`;
const KIND_FILTER = 'kind';
const BOSS = 'boss';
export const FOES_REFERENCE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What each is weak to and what it leaves, from your own cartridge. Those of a place are named here once you have been there, and a boss once you have met him.',
    filters: [{ id: KIND_FILTER, label: 'Kind', choices: [{ id: BOSS, label: 'Bosses' }] }],
};

/* a word in the list for each, to its record of 16 bytes */
const OF_FOE = {
    hp: 0,
    speed: 2,
    attack: 3,
    defense: 4,
    magicAttack: 5,
    magicDefense: 6,
    chances: 11,
    nothing: 12,
    weak: 13,
};
/* and to what it leaves */
const OF_REWARD = { exp: 0, coins: 2, becomes: 3, rare: 4, common: 5 };
const NAME_BYTES = 13;
const ELEMENTS = ['Ice', 'Thunder', 'Fire', 'Jump'] as const;
const ELEMENTS_FROM = 4;
const NO_THING = 0xff;
/* out of 101 */
const RARE = 5 / 101;
const COMMON = 25 / 101;

const elements = (byte: number): string[] =>
    ELEMENTS.filter((_, i) => (byte >> (ELEMENTS_FROM + i)) & 1);

/* names the cartridge has in capitals, where a rule would put a small letter wrong */
const SPELLED: ReadonlyMap<number, string> = new Map([
    [25, 'Bob-omb'],
    [73, 'Mr. Kipper'],
    [89, 'Rob-omb'],
]);
const nameOf = (rom: Cartridge, foe: number): string =>
    SPELLED.get(foe) ??
    nameAt(rom, ROM.foeNames + foe * NAME_BYTES, NAME_BYTES)
        .toLowerCase()
        .replaceAll(/(^|[ -])([a-z])/g, (_, before: string, letter: string) =>
            `${before}${letter.toUpperCase()}`,
        );

const inBank = (rom: Cartridge, list: number, foe: number): number =>
    (list & 0xff0000) | rom.word(list + foe * 2);

function dropsOf(rom: Cartridge, at: number): ActorFacts['drops'] {
    const rare = rom.byte(at + OF_REWARD.rare);
    const common = rom.byte(at + OF_REWARD.common);
    const drop = (thing: number, chance?: number) =>
        thing === NO_THING
            ? []
            : [
                  {
                      item: thingNameOf(rom, thing),
                      itemId: thingId(thing),
                      ...(chance === undefined ? {} : { chance }),
                  },
              ];
    /* one with the same thing in both places always leaves it */
    const drops = rare === common ? drop(rare) : [...drop(common, COMMON), ...drop(rare, RARE)];
    return drops.length > 0 ? drops : undefined;
}

/** These files hold no named conditions, so the marks after a step are written out: its chapter's, and
 *  how each later chapter ends. */
export function marksSince(step: Step): Mark[] {
    const at = CHAPTERS.findIndex(({ steps }) => steps.includes(step));
    const { steps } = need(CHAPTERS[at], 'its chapter');
    const ends = CHAPTERS.slice(at + 1).flatMap(({ steps: later }) =>
        later.filter(({ over }) => over.length > 0).slice(-1),
    );
    return [...steps.slice(steps.indexOf(step)), ...ends].flatMap(({ over }) => over);
}

const isFoughtIn = (rooms: readonly number[]): Condition => ({
    all: [
        { flag: FIGHTING },
        { any: rooms.map(room => ({ counter: ROOM, gte: room, lte: room })) },
    ],
});
const bossSeen = ({ over, mark, rooms }: Boss): Condition => ({
    any: [
        ...(over ? marksSince(stepWith(over)) : []).map(happened),
        ...(mark ? [happened(mark)] : []),
        ...(rooms ? [isFoughtIn(rooms)] : []),
    ],
});
const meetingSeen = ({ place, since, isLater }: Meeting): Condition => ({
    any: [...(isLater ? [] : [{ at: place }]), anyOf(marksSince(stepWith(since)))],
});

interface Told {
    readonly foe: number;
    readonly seenWhen: Condition;
    readonly place: string;
    readonly tip?: string;
    readonly isBoss: boolean;
}
export const TOLD: readonly Told[] = [
    ...MET_IN.flatMap(meeting =>
        meeting.foes.map(foe => ({
            foe,
            seenWhen: meetingSeen(meeting),
            place: meeting.place,
            isBoss: false,
        })),
    ),
    ...BOSSES.flatMap(boss =>
        [...boss.foes, ...(boss.others ?? [])].map(foe => ({
            foe,
            seenWhen: bossSeen(boss),
            place: boss.place,
            ...(boss.foes.includes(foe) ? { tip: boss.tip } : {}),
            isBoss: true,
        })),
    ),
];

function factsOf(rom: Cartridge, told: Told, name: string): ActorFacts {
    const { foe, seenWhen, place, tip, isBoss } = told;
    const at = inBank(rom, ROM.foes, foe);
    const reward = inBank(rom, ROM.foeRewards, foe);
    const hp = rom.word(at + OF_FOE.hp);
    const weakTo = elements(rom.byte(at + OF_FOE.weak));
    const immuneTo = elements(rom.byte(at + OF_FOE.nothing));
    const drops = dropsOf(rom, reward);
    /* a chance of nothing in 100 to be turned into a thing */
    const canTurn = (rom.byte(at + OF_FOE.chances) >> 2) & 3;
    const stat = (label: string, value: number) => ({ label, value: String(value) });
    /* one with no HP takes no harm from blows at all */
    const how = hp === 0 ? 'Blows do nothing to it. Use special moves.' : tip;
    return {
        name,
        seenWhen,
        where: [
            need(
                PLACES.find(({ id }) => id === place),
                `no place ${place}`,
            ).name,
        ],
        ...(hp > 0 ? { hp } : {}),
        stats: [
            stat('Attack', rom.byte(at + OF_FOE.attack)),
            stat('Defense', rom.byte(at + OF_FOE.defense)),
            stat('Magic Attack', rom.byte(at + OF_FOE.magicAttack)),
            stat('Magic Defense', rom.byte(at + OF_FOE.magicDefense)),
            stat('Speed', rom.byte(at + OF_FOE.speed)),
            stat('EXP', rom.word(reward + OF_REWARD.exp)),
            stat('Coins', rom.byte(reward + OF_REWARD.coins)),
            ...(canTurn
                ? [
                      {
                          label: 'Yoshi Cookie gives',
                          value: thingNameOf(rom, rom.byte(reward + OF_REWARD.becomes)),
                      },
                  ]
                : []),
        ],
        ...(weakTo.length > 0 ? { weakTo } : {}),
        ...(immuneTo.length > 0 ? { immuneTo } : {}),
        ...(drops ? { drops } : {}),
        ...(how === undefined ? {} : { tip: how }),
        ...(isBoss ? { filters: { [KIND_FILTER]: [BOSS] } } : {}),
    };
}

export function foeNotes(rom: Cartridge): ActorNotesFile {
    const all = TOLD.map(told => ({
        told,
        name: nameOf(rom, told.foe),
        hp: rom.word(inBank(rom, ROM.foes, told.foe) + OF_FOE.hp),
    }));
    /* two of a name are told apart by their HP, or else by a number */
    const titleOf = ({ told, name, hp }: (typeof all)[number]): string => {
        const named = all.filter(f => f.name === name);
        if (named.length < 2) return name;
        const alike = named.filter(f => f.hp === hp);
        const withHp = `${name}, ${hp} HP`;
        return alike.length < 2
            ? withHp
            : `${withHp} (${alike.findIndex(f => f.told.foe === told.foe) + 1})`;
    };
    return {
        actors: Object.fromEntries(
            all.map(foe => {
                const title = titleOf(foe);
                return [
                    `${actorLabelToSlug(title) || 'enemy'}-${foe.told.foe}`,
                    factsOf(rom, foe.told, title),
                ];
            }),
        ),
    };
}
