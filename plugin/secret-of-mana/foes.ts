import type { ActorFacts, ActorNotesFile, ActorNotesReference, Condition } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { foeKey, personKey, pictureId } from './actor-keys.js';
import { ROM } from './addresses.js';
import { isOver } from './been.js';
import {
    BEFORE_THE_SPIRIT,
    CHANGES_ELEMENT,
    FIGHTS,
    FOUGHT,
    metWhen,
    TRICKS,
} from './boss-fights.js';
import { raisedBy } from './events.js';
import { FOE_NAMES } from './foe-names.js';
import { BEEN_THERE_BY, DOUBLES, HOMES, ONLY_DURING, TOLD_FOES } from './foe-places.js';
import { bossTip, ELEMENTS, elementsIn, FOE_BYTES, OF_FOE, tipFor, weakTo } from './foe-tips.js';
import { placeName } from './gazetteer.js';
import type { Maps } from './maps.js';
import { ORB_MARKS, within } from './marks.js';
import { WEAPONS } from './names.js';
import { PEOPLE_KINDS } from './people.js';
import { spritePicture } from './sprites.js';
import { STEPS } from './steps.js';
import { nameIn } from './text.js';
import { itemWith } from './things.js';

/*
 * The list of enemies in Ref, from the player's cartridge: HP and the other numbers, what hurts each
 * and what does little, what it leaves. The game keeps no list of whom they have met, so those of a
 * place are named once they are there.
 */

export const FOES_ASSET = 'enemies';
export const FOES_FILE = `notes/${FOES_ASSET}.json`;
const PLACE_FILTER = 'place';
const WEAK_FILTER = 'weak';
const KIND_FILTER = 'kind';
const BOSS = 'boss';
const EVENT = 0x7ff;

const DROP_BYTES = 5;
const DROP = { chest: 0, rule: 2, first: 3, second: 4 } as const;
const ALWAYS = 0x40;
const IN_64 = 64;
/* a thing's place among the names, behind the weapons' */
const THING_NAMES_FROM = 72;
const ORB = 0x80;

/** What a chest left behind may give: two things, the second in a few of 64 chests. */
export function dropsOf(rom: Cartridge, kind: number): ActorFacts['drops'] {
    const at = ROM.foeDrops + kind * DROP_BYTES;
    const byte = (i: number): number => rom.byte(at + i);
    const chest = byte(DROP.chest) & ALWAYS ? IN_64 : byte(DROP.chest) & 0x3f;
    const seldom = (byte(DROP.rule) >> 3) & 7;
    const isThing = {
        first: [0x40, 0xc0].includes(byte(DROP.rule) & 0xc0),
        second: [0x40, 0x80].includes(byte(DROP.rule) & 0xc0),
    };
    const drop = (which: 'first' | 'second', share: number) => {
        const number = byte(DROP[which]);
        const chance = (chest * share) / (IN_64 * IN_64);
        if (chance === 0) return [];
        if (!isThing[which]) return number === 0 ? [] : [{ item: `${number} GP`, chance }];
        const orb = number >= ORB ? need(WEAPONS[number - ORB], `weapon ${number}`) : undefined;
        const item =
            orb === undefined
                ? nameIn(rom, ROM.thingNames, THING_NAMES_FROM + number)
                : `An orb for the ${orb}`;
        const itemId = itemWith(number);
        return [{ item, ...(itemId === undefined ? {} : { itemId }), chance }];
    };
    const drops = [...drop('first', IN_64 - seldom), ...drop('second', seldom)];
    return drops.length > 0 ? drops : undefined;
}

/** Holds once something of the story was done that can't be done without having been there. */
const beenTo = (place: string): Condition[] =>
    STEPS.filter(step => step.place === place || step.id === BEEN_THERE_BY[place]).flatMap(
        ({ id }) => isOver(id),
    );

/** Once they are where it stands, and ever after. */
function seenAt(kind: number, place: string): Condition[] {
    const only = ONLY_DURING.find(one => one.place === place && one.foes.includes(kind));
    /* the doubles are no sooner named than the fight with them is won */
    if (!only) return [...(DOUBLES.includes(kind) ? [] : [{ at: place }]), ...beenTo(place)];
    const there = only.isSprung ? [] : [{ all: [{ at: place }, within(only.during)] }];
    return [...there, ...isOver(only.past)];
}
const seenWhen = (kind: number, places: readonly string[]): Condition => ({
    any: places.flatMap(place => seenAt(kind, place)),
});
/** A place is offered once anybody of it is named, or may be met there. */
function offered({ place, foes }: (typeof HOMES)[number]): Condition {
    const late = ONLY_DURING.flatMap(one => (one.place === place ? one.foes : []));
    const first = foes.find(kind => !late.includes(kind));
    return first === undefined
        ? { any: foes.slice(0, 1).flatMap(kind => seenAt(kind, place)) }
        : { any: [{ at: place }, ...beenTo(place)] };
}

/** The places in the order of the story: those with enemies, and the three where only a boss waits. */
const ONLY_BOSSES: readonly { readonly place: string; readonly after: string }[] = [
    { place: 'potos', after: 'below-the-falls' },
    { place: 'iron-ship', after: 'pandora-ruins' },
    { place: 'sprite-village', after: 'upper-land' },
];
const PLACE_CHOICES = HOMES.flatMap(home => [
    { place: home.place, when: offered(home) },
    ...ONLY_BOSSES.filter(({ after }) => after === home.place).map(({ place }) => ({
        place,
        when: {
            any: FIGHTS.filter(one => one.place === place).map(({ kind }) => metWhen(kind)),
        },
    })),
]);

/** The list, which opens on whoever is where they are. */
export const FOES_REFERENCE: ActorNotesReference = {
    id: 'enemies',
    title: 'Enemies',
    intro: 'What hurts each and what it leaves, from your own cartridge. Those of a place are named here once you have been there, and a boss once the fight is on.',
    filters: [
        {
            id: PLACE_FILTER,
            label: 'Place',
            choices: PLACE_CHOICES.map(({ place, when }) => ({
                id: place,
                label: placeName(place) ?? place,
                locationId: place,
                revealWhen: when,
            })),
            startsOnHere: true,
        },
        { id: KIND_FILTER, label: 'Kind', choices: [{ id: BOSS, label: 'Bosses' }] },
        {
            id: WEAK_FILTER,
            label: 'Weak to',
            /* the last two are nobody's weakness */
            choices: ELEMENTS.slice(0, 6).map(name => ({
                id: name.toLowerCase(),
                label: `Weak to ${name}`,
            })),
        },
    ],
};

function numbersOf(rom: Cartridge, kind: number, places: readonly string[]): ActorFacts {
    const at = ROM.foes + kind * FOE_BYTES;
    const elements = rom.byte(at + OF_FOE.elements);
    const [weak, resists] = [weakTo(elements), elementsIn(elements)];
    const stat = (label: string, value: number) => ({ label, value: String(value) });
    const first = need(places[0], `enemy ${kind} is nowhere`);
    return {
        name: need(FOE_NAMES[kind], `enemy ${kind} has no name`),
        where: [`${placeName(first) ?? first}${places.length > 1 ? ', and later places' : ''}`],
        hp: rom.word(at + OF_FOE.hp),
        stats: [
            stat('Level', rom.byte(at + OF_FOE.level) + 1),
            stat('MP', rom.byte(at + OF_FOE.mp)),
            stat('Strength', rom.byte(at + OF_FOE.strength)),
            stat('Defense', rom.word(at + OF_FOE.defence)),
            stat('Magic Defense', rom.word(at + OF_FOE.magicDefence)),
            stat('EXP', rom.word(at + OF_FOE.exp)),
            stat('GP', rom.word(at + OF_FOE.money)),
        ],
        ...(weak.length > 0 ? { weakTo: weak } : {}),
        ...(resists.length > 0 ? { resists } : {}),
        filters: {
            [PLACE_FILTER]: [...places],
            ...(weak.length > 0 ? { [WEAK_FILTER]: weak.map(name => name.toLowerCase()) } : {}),
        },
    };
}

function enemyFacts(rom: Cartridge, kind: number, places: readonly string[]): ActorFacts {
    const drops = dropsOf(rom, kind);
    return {
        ...numbersOf(rom, kind, places),
        seenWhen: seenWhen(kind, places),
        tip: tipFor(rom, ROM.foes + kind * FOE_BYTES),
        ...(drops ? { drops } : {}),
    };
}

/** The orb the event at the end of a fight gives: none for one who is not the boss of it, or the last ones. */
function orbsOf(maps: Maps, kind: number): ActorFacts['drops'] {
    /* who turns into another isn't the end of it */
    if (FIGHTS.some(({ isFrom }) => isFrom === kind)) return undefined;
    const one = FIGHTS.find(boss => boss.kind === kind);
    const stands = one && maps.things(one.map).find(thing => thing.kind === (one.isFrom ?? kind));
    if (!stands) return undefined;
    const orbs = raisedBy(maps.rom, stands.event & EVENT).flatMap(mark => {
        const weapon = WEAPONS[ORB_MARKS.findIndex(orb => orb === mark)];
        return weapon === undefined ? [] : [{ item: `An orb for the ${weapon}`, chance: 1 }];
    });
    return orbs.length > 0 ? orbs : undefined;
}

function bossFacts(maps: Maps, kind: number, places: readonly string[]): ActorFacts {
    const { weakTo: weak, resists, filters, ...facts } = numbersOf(maps.rom, kind, places);
    const drops = orbsOf(maps, kind);
    const isBoss = FIGHTS.some(boss => boss.kind === kind);
    const isSettled = kind !== CHANGES_ELEMENT;
    const trick = TRICKS.get(kind);
    return {
        ...facts,
        seenWhen: metWhen(kind),
        ...(isSettled && weak ? { weakTo: weak } : {}),
        ...(isSettled && resists ? { resists } : {}),
        tip: isSettled
            ? bossTip(maps.rom, ROM.foes + kind * FOE_BYTES, {
                  trick,
                  isTooSoon: BEFORE_THE_SPIRIT.includes(kind),
                  isAgain: FIGHTS.some(one => one.kind === kind && one.again !== undefined),
              })
            : trick,
        ...(drops ? { drops } : {}),
        filters: {
            ...(isSettled ? filters : { [PLACE_FILTER]: [...places] }),
            ...(isBoss ? { [KIND_FILTER]: [BOSS] } : {}),
        },
    };
}

/** Nothing for one the cartridge has no drawing of. */
const pictureFor = (rom: Cartridge, key: string, kind: number): Pick<ActorFacts, 'picture'> =>
    spritePicture(rom, kind) === null ? {} : { picture: pictureId(key) };

export function foeNotes(maps: Maps): ActorNotesFile {
    const { rom } = maps;
    const actors: ActorNotesFile['actors'] = {};
    for (const [kind, places] of TOLD_FOES) {
        const key = foeKey(kind);
        actors[key] = { ...enemyFacts(rom, kind, places), ...pictureFor(rom, key, kind) };
    }
    for (const [kind, places] of FOUGHT) {
        const key = foeKey(kind);
        actors[key] = { ...bossFacts(maps, kind, places), picture: pictureId(key) };
    }
    /* a person has a picture on the card and no words of ours: Ref lists only those with a name */
    for (const kind of PEOPLE_KINDS)
        actors[personKey(kind)] = pictureFor(rom, personKey(kind), kind);
    return { actors };
}
