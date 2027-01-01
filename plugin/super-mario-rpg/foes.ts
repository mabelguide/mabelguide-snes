import {
    type ActorFacts,
    type ActorNotesFile,
    type ActorNotesReference,
    type Condition,
} from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { foeKey, personKey } from './actor-keys.js';
import { ROM } from './addresses.js';
import { FOE_SPRITES } from './around.js';
import { BOSSES, MET_IN, leadOf, type Boss, type Meeting } from './foe-places.js';
import { elementsIn, OF_FOE, tipFor } from './foe-tips.js';
import { anyOf, happened, type Mark } from './marks.js';
import { foesOfPack } from './packs.js';
import { PEOPLE_SPRITES } from './people.js';
import { PLACES } from './places.js';
import { thingsOf } from './rooms.js';
import { AGAINST } from './source.js';
import { spritePicture } from './sprites.js';
import { CHAPTERS, STEPS, stepWith, type Step } from './steps.js';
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
const PLACE_FILTER = 'place';
const FOES_PAGE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What each is weak to and what it leaves, from your own cartridge. Those of a place are named here once you have been there, and a boss once you have met him.',
};

/* a word in the list for each, to what it leaves */
const OF_REWARD = { exp: 0, coins: 2, becomes: 3, rare: 4, common: 5 };
const NAME_BYTES = 13;
const NO_THING = 0xff;
/* out of 101 */
const RARE = 5 / 101;
const COMMON = 25 / 101;

/* names the cartridge has in capitals, where a rule would put a small letter wrong */
const SPELLED: ReadonlyMap<number, string> = new Map([
    [25, 'Bob-omb'],
    [73, 'Mr. Kipper'],
    [89, 'Rob-omb'],
]);
export const foeName = (rom: Cartridge, foe: number): string =>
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

/** While the fight with him goes on. */
export const isFought = (boss: Boss): Condition => ({
    counter: AGAINST,
    gte: leadOf(boss),
    lte: leadOf(boss),
});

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

const bossSeen = (boss: Boss): Condition => ({
    any: [
        ...(boss.over ? marksSince(stepWith(boss.over)) : []).map(happened),
        ...(boss.mark ? [happened(boss.mark)] : []),
        isFought(boss),
    ],
});
const meetingSeen = ({ place, alsoAt, since, seenBy, isLater }: Meeting): Condition => ({
    any: [
        ...(isLater ? [] : [{ at: place }]),
        ...(alsoAt ? [{ at: alsoAt }] : []),
        ...(since ? [anyOf(marksSince(stepWith(since)))] : []),
        ...(seenBy ? [happened(seenBy)] : []),
    ],
});

interface Told {
    readonly foe: number;
    readonly seenWhen: Condition;
    readonly place: string;
    /** he has met him once this step is over */
    readonly by?: Step['id'] | undefined;
    readonly tip?: string;
    readonly isBoss: boolean;
}
export const TOLD: readonly Told[] = [
    ...MET_IN.flatMap(meeting =>
        meeting.foes.map(foe => ({
            foe,
            seenWhen: meetingSeen(meeting),
            place: meeting.place,
            by: meeting.since,
            isBoss: false,
        })),
    ),
    ...BOSSES.flatMap(boss =>
        [...boss.foes, ...(boss.others ?? [])].map(foe => ({
            foe,
            seenWhen: bossSeen(boss),
            place: boss.place,
            by: boss.over,
            ...(boss.foes.includes(foe) ? { tip: boss.tip } : {}),
            isBoss: boss.foes.includes(foe),
        })),
    ),
];

/** Who is told of first in each place, which stands for the place. */
function firstOf(place: string): Told | undefined {
    const order = ({ by }: Told): number => STEPS.findIndex(({ id }) => id === by);
    const there = TOLD.filter(t => t.place === place);
    /* those of a place he can walk past go by no step */
    return there.filter(({ by }) => by).sort((a, b) => order(a) - order(b))[0] ?? there[0];
}
const PLACE_CHOICES = PLACES.flatMap(({ id, name }) => {
    if (!TOLD.some(({ place }) => place === id)) return [];
    const first = firstOf(id);
    const revealWhen: Condition = { any: [{ at: id }, ...(first ? [first.seenWhen] : [])] };
    return [{ id, label: name, locationId: id, revealWhen }];
});
/** The list, which opens on whoever is where he is, and can be kept to a place or to the bosses. */
export const FOES_REFERENCE: ActorNotesReference = {
    ...FOES_PAGE,
    filters: [
        { id: KIND_FILTER, label: 'Kind', choices: [{ id: BOSS, label: 'Bosses' }] },
        {
            id: PLACE_FILTER,
            label: 'Place',
            /* a place is a choice once somebody of it is told of */
            choices: PLACE_CHOICES,
            startsOnHere: true,
        },
    ],
};

/** The places whose rooms send each into a fight; one only a script sends is where he is told to be. */
function livesIn(rom: Cartridge): (foe: number) => string[] {
    const homes = PLACES.map(({ id, floors }) => {
        const packs = floors
            .flatMap(({ rooms }) => rooms)
            .flatMap(room => thingsOf(rom, room))
            .flatMap(({ kind, pack }) => (kind === 'monster' ? [pack & 0xff] : []));
        return { id, foes: new Set([...new Set(packs)].flatMap(pack => foesOfPack(rom, pack))) };
    });
    return foe => homes.filter(({ foes }) => foes.has(foe)).map(({ id }) => id);
}

function factsOf(rom: Cartridge, told: Told, name: string, homes: readonly string[]): ActorFacts {
    const { foe, seenWhen, place, tip, isBoss } = told;
    const at = inBank(rom, ROM.foes, foe);
    const reward = inBank(rom, ROM.foeRewards, foe);
    const hp = rom.word(at + OF_FOE.hp);
    const weakTo = elementsIn(rom.byte(at + OF_FOE.weak));
    const immuneTo = elementsIn(rom.byte(at + OF_FOE.nothing));
    const drops = dropsOf(rom, reward);
    /* a chance of nothing in 100 to be turned into a thing */
    const canTurn = (rom.byte(at + OF_FOE.chances) >> 2) & 3;
    const stat = (label: string, value: number) => ({ label, value: String(value) });
    const record = tipFor(rom, at);
    /* blows that do nothing go before what is written of a fight */
    const how = hp === 0 ? record : (tip ?? record);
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
        filters: {
            ...(isBoss ? { [KIND_FILTER]: [BOSS] } : {}),
            [PLACE_FILTER]: [...new Set([place, ...homes])],
        },
    };
}

/** Nothing for one the cartridge has no drawing of. */
const pictureFor = (rom: Cartridge, key: string, sprite: number): Pick<ActorFacts, 'picture'> =>
    spritePicture(rom, sprite) === null ? {} : { picture: key };

export function foeNotes(rom: Cartridge): ActorNotesFile {
    const all = TOLD.map(told => ({
        told,
        name: foeName(rom, told.foe),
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
    const homesOf = livesIn(rom);
    const actors: ActorNotesFile['actors'] = {};
    for (const foe of all) {
        const key = foeKey(foe.told.foe);
        const facts = factsOf(rom, foe.told, titleOf(foe), homesOf(foe.told.foe));
        actors[key] = { ...facts, ...pictureFor(rom, key, FOE_SPRITES + foe.told.foe) };
    }
    /* a person has a picture on the card and no words of ours: Ref lists only those with a name */
    for (const sprite of PEOPLE_SPRITES)
        actors[personKey(sprite)] = pictureFor(rom, personKey(sprite), sprite);
    return { actors };
}
