import fs from 'node:fs';
import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { ROM as WHERE } from './addresses.js';
import { FIGHTS } from './fights.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { DOOR_WORDS, findOpener, SHUT_AT_TIMES, TOLD_MARKS, TOWN_IS_SHUT } from './locks.js';
import { IN_THE_WAY } from './obstacles.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { AGAIN, exitPins } from './room-pins.js';
import { ROOM_THINGS, roomThings } from './room-things.js';
import { ordersOf, readBlock } from './scripts.js';
import { everyScript } from './scripts.fixtures.js';
import { stateWith } from './story.fixtures.js';
import { THING_NAMES } from './things.js';

/* Each sign of a door against the scripts that make its mark and take it back. */

const ROM = process.env.EB_ROM;
const real = (): Gazetteer =>
    new Gazetteer(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));

const ORDER = { makes: 0x04, takesBack: 0x05, isThing: 0x0b } as const;
const HAS_OR_TAKES: readonly number[] = [0x1d01, 0x1d05, 0x1d0f];
/* in the record of somebody: what is said, and what a thing used on them does */
const PERSON_BYTES = 17;
const USED_ON = 13;
/* the testers' own room and lists, which no player comes to */
const isTesters = (script: number): boolean =>
    (script >= 0xc59000 && script < 0xc5a200) || script === 0xc99edd || script === 0xc99a93;
/* the scripts that only the game's own code begins */
const TOWN_SHUTS = 0xc9ba78;
const THE_END = 0xc9c293;
/* where the list of the telephone has the script of the club in Summers */
const CALL_TO_THE_CLUB = 0xd57b45;

/** Who makes each mark with words of its own, and where they stand: read off the cartridge, and looked at one by one. */
const MADE_BY: ReadonlyArray<readonly [mark: number, who: string]> = [
    ...[190, 191, 192, 193, 194, 195, 196, 197, 40, 362].map(mark => [mark, 'a fight'] as const),
    [541, 'use 479 in Under the Graveyard, further in'],
    [516, 'use 827 in Monkey Caves 21'],
    [664, 'says 872 in Fourside, Monotoli Building 2'],
    [108, 'use 147 in Onett'],
    [633, 'says 44 in Onett, The Minches’ House'],
    [746, 'says 139 in Onett'],
    [115, 'says 229 in Twoson, Chaos Theater'],
    [374, 'says 840 in Fourside, Topolla Theater, stage'],
    [745, 'says 968 in Fourside'],
    [146, 'use 839 in Fourside, Topolla Theater, side room'],
    [58, 'use 908 in Fourside, Museum, exhibition'],
    [142, 'says 951 in Fourside'],
    [435, 'says 1180 in Pyramid 14'],
    [652, 'use 1107 in Dalaam'],
    [153, 'says 1258 in Tenda Village'],
    [649, 'says 1260 in Tenda Village, south-west side'],
    [451, 'says 800 in Monkey Caves 2'],
    [452, 'says 799 in Monkey Caves 2'],
    [453, 'says 804 in Monkey Caves 5'],
    [454, 'says 803 in Monkey Caves 5'],
    [455, 'says 814 in Monkey Caves 6'],
    [456, 'says 813 in Monkey Caves 6'],
    [457, 'says 808 in Monkey Caves 12'],
    [458, 'says 807 in Monkey Caves 12'],
    [459, 'says 823 in Monkey Caves 13'],
    [460, 'says 822 in Monkey Caves 13'],
    [461, 'says 818 in Monkey Caves 14'],
    [462, 'says 817 in Monkey Caves 14'],
    /* nobody is spoken to: the band's bus, a floor switch, and what the great casket holds */
    [211, 'the story'],
    [347, 'the story'],
    [348, 'the story'],
    [337, 'a call'],
];
/** Who takes back the mark that shuts a door, by the same reading. */
const TAKEN_BACK_BY: ReadonlyArray<readonly [mark: number, who: string]> = [
    [632, 'the end'],
    [468, 'says 124 in Onett'],
    [211, 'nobody'],
    [38, 'says 67 in Onett, Police Station'],
    [294, 'says 222 in Twoson, Apple Kid’s House'],
    [761, 'says 697 in Belch’s Base, west side'],
];
/* a door that is shut again and opens as it did before, so its words stay true: the club after the Sanctuaries, a stage after its show */
const OPENS_AS_BEFORE = new Set([337, 374]);

function makersOf(gazetteer: Gazetteer) {
    const { rom } = gazetteer.world;
    const all = everyScript(rom);
    const people = gazetteer.floors.flatMap(floor => floor.people.map(({ id }) => ({ id, floor })));
    const begun = people
        .sort((one, other) => one.id - other.id)
        .flatMap(({ id, floor }) =>
            (['says', 'use'] as const).map(how => ({
                who: `${how} ${id} in ${floor.name}`,
                script: rom.long(WHERE.people + id * PERSON_BYTES + (how === 'use' ? USED_ON : 9)),
            })),
        )
        .filter(({ script }) => all.has(script));
    const marksOf = (order: number, from: number): number[] =>
        readBlock(rom, from)
            .orders.filter(o => o.order === order)
            .map(o => rom.word(o.at));
    /* by the mark: everybody whose words lead to what makes it, or takes it back */
    const whoDoes = (does: number): ReadonlyMap<number, readonly string[]> => {
        const who = new Map<number, string[]>();
        for (const one of begun)
            for (const { order, at } of ordersOf(rom, one.script)) {
                if (order !== does) continue;
                const mark = rom.word(at);
                who.set(mark, [...(who.get(mark) ?? []), one.who]);
            }
        return who;
    };
    const makers = whoDoes(ORDER.makes);
    const takers = whoDoes(ORDER.takesBack);
    const withOrder = (order: number, mark: number): number[] =>
        [...all.keys()].filter(from => !isTesters(from) && marksOf(order, from).includes(mark));
    return { rom, makers, takers, withOrder, marksOf };
}

describe('the words of a door', () => {
    it('EB-92: every row names who or what makes its mark', () => {
        expect(MADE_BY.map(([mark]) => mark).sort((a, b) => a - b)).toEqual(
            [...TOLD_MARKS.opens].sort((a, b) => a - b),
        );
        expect(TAKEN_BACK_BY.map(([mark]) => mark).sort()).toEqual([...TOLD_MARKS.shuts].sort());
        expect(new Set(DOOR_WORDS).size).toBe(DOOR_WORDS.length);
    });

    it.runIf(ROM)('EB-92: one that shuts is opened again by whom its words say', () => {
        const { takers, withOrder } = makersOf(real());
        for (const [mark, who] of TAKEN_BACK_BY) {
            if (who === 'the end') expect(withOrder(ORDER.takesBack, mark)).toEqual([THE_END]);
            else if (who === 'nobody') expect(withOrder(ORDER.takesBack, mark)).toEqual([]);
            else expect(takers.get(mark) ?? [], `${mark}`).toContain(who);
        }
    });

    it.runIf(ROM)('EB-92: opens by whom the cartridge’s scripts say, and by nobody else', () => {
        const { rom, makers, withOrder, marksOf } = makersOf(real());
        for (const [mark, who] of MADE_BY) {
            const says = need(findOpener({ mark, isMade: true }), `no words for ${mark}`);
            const people = makers.get(mark) ?? [];
            if (who === 'a fight') {
                expect(
                    FIGHTS.map(({ won }) => won),
                    says,
                ).toContain(mark);
                expect(says).toMatch(/beaten/);
            } else if (who === 'a call') {
                expect(people).toEqual([]);
                expect(marksOf(ORDER.makes, rom.long(CALL_TO_THE_CLUB))).toContain(mark);
            } else if (who === 'the story') {
                expect(people, says).toEqual([]);
                expect(withOrder(ORDER.makes, mark), says).toHaveLength(1);
            } else expect(people[0], says).toBe(who);
        }
    });

    it.runIf(ROM)('EB-92: is never told of a door that is shut for another reason by then', () => {
        const { withOrder, marksOf } = makersOf(real());
        const shutWithTown = new Set<number>();
        for (const mark of TOLD_MARKS.opens)
            for (const script of withOrder(ORDER.takesBack, mark)) {
                if (script === TOWN_SHUTS) shutWithTown.add(mark);
                else expect([...OPENS_AS_BEFORE], `${mark}`).toContain(mark);
            }
        expect([...shutWithTown].sort((a, b) => a - b)).toEqual([108, 633, 746]);
        /* and what shuts the town is taken back at the end alone */
        expect(withOrder(ORDER.makes, 632)).toEqual([TOWN_SHUTS]);
        expect(withOrder(ORDER.takesBack, 632)).toEqual([THE_END]);
        expect(marksOf(ORDER.takesBack, THE_END)).toContain(468);
        expect(findOpener({ mark: 632, isMade: false })).toBe(TOWN_IS_SHUT);
    });
});

const onettOf = (gazetteer: Gazetteer): Floor =>
    need(
        gazetteer.floors.find(({ name }) => name === 'Onett'),
        'no first town',
    );

describe('a door of the first town', () => {
    const SHUT = 632;
    const told = (gazetteer: Gazetteer, label: RegExp, marks: readonly number[]): string[] => {
        const state = stateWith(marks);
        return exitPins(gazetteer, onettOf(gazetteer))
            .filter(p => label.test(p.label) && p.context !== undefined)
            .filter(p => !p.hiddenWhen || evaluate(p.hiddenWhen, state) !== 'met')
            .filter(p => !p.contextRevealWhen || evaluate(p.contextRevealWhen, state) === 'met')
            .map(p => p.context ?? '');
    };

    it.runIf(ROM)('EB-92: says why it is shut at each time, and nothing once it is open', () => {
        const gazetteer = real();
        const minches = /Minches/;
        expect(told(gazetteer, minches, [])).toEqual([]);
        expect(told(gazetteer, minches, [468])).toEqual([
            'Opens once you have found the younger of the boys who live here.',
        ]);
        expect(told(gazetteer, minches, [468, SHUT])).toEqual([TOWN_IS_SHUT]);
        const sea = /House by the Sea/;
        expect(told(gazetteer, sea, [])).toEqual(['Opens to whoever buys the house.']);
        expect(told(gazetteer, sea, [746])).toEqual([]);
        expect(told(gazetteer, sea, [SHUT])).toEqual([TOWN_IS_SHUT]);
        expect(told(gazetteer, /Bakery/, [])).toEqual([]);
        expect(told(gazetteer, /Bakery/, [SHUT])).toEqual([TOWN_IS_SHUT]);
        /* a tap on a shut one reads its sign: it doesn't lead in */
        const shut = exitPins(gazetteer, onettOf(gazetteer)).filter(({ id }) => id.endsWith(AGAIN));
        expect(shut.length).toBeGreaterThan(20);
        expect(shut.filter(p => p.opensPlace !== undefined || p.opensFloor)).toEqual([]);
    });

    it.runIf(ROM)(
        'EB-92: the shack’s locked door has its sign, beside the open one behind it',
        () => {
            expect(told(real(), /^To House$/, [])).toContain('Locked. The mayor has the key.');
            expect(told(real(), /^To House$/, [108])).toEqual([]);
            /* ordinary houses are off at first: this is none */
            const shack = exitPins(real(), onettOf(real())).filter(
                ({ context }) => context === 'Locked. The mayor has the key.',
            );
            expect(shack.map(({ category }) => category)).toEqual([PIN_CATEGORIES.ways]);
        },
    );
});

describe('a door, for the chat', () => {
    it.runIf(ROM)(
        'EB-95: is told beside it with its sign’s words, shut or open as the save has it',
        () => {
            const gazetteer = real();
            const kinds = new Map(ROOM_THINGS.map(kind => [kind.id, kind]));
            const wordsOf = (kind: string): string => need(kinds.get(kind)?.workedBy, `no ${kind}`);
            const doorsOf = (floor: Floor) =>
                roomThings(gazetteer, floor).filter(({ kind }) => kinds.get(kind)?.name === 'Door');
            let told = 0;
            for (const floor of gazetteer.floors) {
                const signs = exitPins(gazetteer, floor).filter(p => p.context !== undefined);
                const doors = doorsOf(floor);
                for (const { id, context } of signs) {
                    const mine = doors.filter(
                        door =>
                            door.id.startsWith(`${id}-`) &&
                            !door.id.slice(id.length).startsWith(AGAIN),
                    );
                    expect(mine.length, id).toBeGreaterThan(0);
                    for (const { kind } of mine) expect(wordsOf(kind)).toBe(context);
                    told++;
                }
                expect(new Set(doors.map(({ id }) => id)).size).toBe(doors.length);
            }
            expect(told).toBeGreaterThan(70);
            const caves = need(
                gazetteer.floors.find(({ name }) => name === 'Monkey Caves 2'),
                'no caves',
            );
            const lunch = need(
                doorsOf(caves).find(({ kind }) => /Picnic lunch/.test(wordsOf(kind))),
                'no door for a lunch',
            );
            const isTold = need(lunch.when, 'always told');
            expect([evaluate(isTold, stateWith([])), evaluate(isTold, stateWith([452]))]).toEqual([
                'met',
                'unmet',
            ]);
            /* and why the town is shut, not before it is */
            const late = doorsOf(onettOf(gazetteer)).filter(
                ({ kind }) => wordsOf(kind) === TOWN_IS_SHUT,
            );
            expect(late.length).toBeGreaterThan(20);
            const early = stateWith([468]);
            expect(late.filter(({ when }) => !when || evaluate(when, early) !== 'unmet')).toEqual(
                [],
            );
            expect(DOOR_WORDS).toContain(SHUT_AT_TIMES);
        },
    );
});

describe('who lets him by for a thing', () => {
    /* who wants a thing of him and bars no way, by why */
    const NO_WAY: Readonly<Record<string, string>> = {
        'ATM card': 'a shop or a cash machine',
        'Exit mouse': 'gives one',
        'Shyness book': 'a library, and the village, told under its stone',
        Bicycle: 'hires it out',
        'Town map': 'gives one',
        'Insignificant item': 'somebody who wonders at it',
        'Wad of bills': 'pays a debt',
        'Franklin badge': 'a fight',
        'Jar of Fly Honey': 'a fight',
        'Contact lens': 'who lost it',
        'Meteorite piece': 'for the machine',
        'Letter from Tony': 'whom it is for',
        'Key to the locker': 'a locker',
        'Broken air gun': 'a locker',
        'Pop gun': 'a locker',
        'Holmes hat': 'a locker',
        'Broken spray can': 'a locker',
        'Teddy bear': 'another thing of the same talk',
        'Broken machine': 'another thing of the same talk',
        Tendakraut: 'a joke',
        'Sound Stone': 'the last melody',
    };

    it.runIf(ROM)('EB-97: has a row in Ref, each and every one', () => {
        const gazetteer = real();
        const { rom } = gazetteer.world;
        const told = new Set(IN_THE_WAY.flatMap(({ things = [] }) => things));
        const wanted = new Set<string>();
        for (const { id, script, present } of gazetteer.floors.flatMap(f => f.people)) {
            if (present) continue;
            const used = rom.long(WHERE.people + id * PERSON_BYTES + USED_ON);
            for (const from of [script, used]) {
                if (from < 0xc50000 || from >= 0xf00000) continue;
                const names = [...ordersOf(rom, from)]
                    .flatMap(({ order, at }) => {
                        if (HAS_OR_TAKES.includes(order)) return [rom.byte(at + 1)];
                        return from === used && order === ORDER.isThing ? [rom.byte(at)] : [];
                    })
                    .map(thing => THING_NAMES[thing] ?? '')
                    .filter(name => name !== '' && name !== 'Null');
                /* a talk that asks after many things is a shop's, or about things at large */
                if (new Set(names).size < 4) for (const name of names) wanted.add(name);
            }
        }
        expect(wanted.size).toBeGreaterThan(20);
        expect([...wanted].filter(name => !told.has(name) && !(name in NO_WAY))).toEqual([]);
        expect([...wanted]).toEqual(expect.arrayContaining(['Yogurt dispenser', 'Show ticket']));
    });
});
