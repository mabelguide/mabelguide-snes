import fs from 'node:fs';
import {
    actorFilterEntryProblems,
    ActorNotesFileSchema,
    findPinIconAt,
    isValidAssetOutput,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { BOSSES } from './bosses.js';
import { ROM as WHERE } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
import { earthboundExtractor } from './extractor.js';
import { CAST_FIGURES } from './cast.js';
import { DESKS } from './desks.js';
import { LEFT_BY } from './drops.js';
import { figureId } from './figures.js';
import { FIGHTS, findFightAt } from './fights.js';
import { FOE_AREAS } from './foe-areas.js';
import { FOE_NAMES } from './foe-names.js';
import { foeOutputs } from './foe-notes.js';
import { FOES_REFERENCE } from './foe-reference.js';
import { foeRecord, foesInFight, homesOf } from './foe-table.js';
import { HARMLESS, STARTS_WITH, WARNINGS } from './foe-tips.js';
import { FOES, foeName, isFoe, UNUSED, withDoubles } from './foes.js';
import { US_BUILD } from './game-id.js';
import { STORY_SET } from './marks.js';
import { BEEN_THERE } from './names.js';
import { pack } from './pack.js';
import { TAKEN_BACK } from './guide.js';
import { Gazetteer } from './gazetteer.js';
import { WEARABLE } from './held.js';
import { WORN_PLACES } from './save.js';
import { ordersOf } from './scripts.js';
import { everyScript } from './scripts.fixtures.js';
import { PSI, STRENGTHS } from './psi.js';
import { pinsOf } from './room-pins.js';
import { pictureOf } from './goals.js';
import { spotPictures } from './spot-pictures.js';
import { STEPS } from './steps.js';
import { THING_NAMES } from './things.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.EB_ROM;
/* some 380 rooms are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;
/* 39 bytes for each thing: 25 for its name, then what kind of thing it is */
const THINGS = 0xd55000;
const THING_BYTES = 39;
const NAME_BYTES = 25;
/* and as many for each enemy, its name after one byte */
const FOES_AT = 0xd59589;
const FOE_BYTES = 0x5e;
/* orders of a script */
const STARTS_FIGHT = 0x1f23;
const MAKES_MARK = 0x04;
/* what can be done in a fight: twelve bytes each, whose side it is done to, and its routine */
const DEEDS = 0xd57b68;
const DEED_BYTES = 12;
const DEED_ROUTINE = 8;
const AGAINST_HIM = 0;
/* where a fight begins: four times `cmp #start; beq`, and there `ldx #kind` */
const STARTS_SHIELDED = 0xc2b8c0;
/* five deeds an enemy has, and a byte beside each that says with what or to whom */
const DEEDS_OF_FOE = 5;
const WITH_AT = 80;
const GOES_OVER = 245;
const CALLS: readonly number[] = [62, 63];
/* the testers' own list of the story: it makes its marks one after another, as far as one asks */
const TESTERS = { from: 0xc59074, to: 0xc5a000 } as const;
const TAKES_MARK_BACK = 0x05;
const SPEECH = { from: 0xc50000, to: 0xca0000 } as const;

/* kinds of one such row are what can be worn: where, in the four places' order */
const KIND_WORN = 1;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
/** Every mark of the story that any condition in it asks for. */
function marksIn(of: unknown): Set<number> {
    const marks = new Set<number>();
    const asks = z.object({ set: z.literal(STORY_SET), index: z.number(), mask: z.number() });
    JSON.stringify(of, (_, value: unknown) => {
        const asked = asks.safeParse(value);
        if (asked.success) marks.add(asked.data.index * 8 + Math.log2(asked.data.mask) + 1);
        return value;
    });
    return marks;
}
/** The game's letters are the usual ones, 48 further on. */
const lettersOf = (bytes: Uint8Array): string =>
    [...bytes.subarray(0, Math.max(0, bytes.indexOf(0)))]
        .map(c => String.fromCharCode(c - 0x30))
        .join('');

describe.runIf(ROM)('the real cartridge', () => {
    it('EB-06: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('EB-31: things have the cartridge’s own names, by the same numbers', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (name: string): string => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        const named = THING_NAMES.map((_, i) =>
            plain(lettersOf(rom.part(THINGS + i * THING_BYTES, NAME_BYTES))),
        );
        expect(THING_NAMES.slice(1).map(plain)).toEqual(named.slice(1));
    });

    it('EB-30: what can be worn where is what the cartridge says', () => {
        const rom = new Cartridge(read(), hirom);
        const isWorn = (thing: number, place: (typeof WORN_PLACES)[number]): boolean =>
            WEARABLE[place].some(([from, to]) => thing >= from && thing <= to);
        for (let thing = 1; thing < THING_NAMES.length; thing++) {
            const kind = rom.byte(THINGS + thing * THING_BYTES + NAME_BYTES);
            const place = kind >> 4 === KIND_WORN ? WORN_PLACES[(kind >> 2) & 3] : undefined;
            expect(
                WORN_PLACES.filter(p => isWorn(thing, p)),
                `thing ${thing}`,
            ).toEqual(place === undefined ? [] : [place]);
        }
    });

    it('EB-50, EB-56: enemies have the cartridge’s own names, by the same numbers', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (name: string): string => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        /* where the player's own name goes the cartridge has a sign */
        const named = FOE_NAMES.map((_, i) =>
            lettersOf(rom.part(FOES_AT + i * FOE_BYTES + 1, NAME_BYTES)).replace('|', 'Ness'),
        );
        expect(FOE_NAMES.slice(1).map(plain)).toEqual(named.slice(1).map(plain));
        /* and the two that differ only in how loud they are */
        const loud = (name: string): string => name.replace(/[^!]/g, '');
        expect(FOE_NAMES.slice(1).map(loud)).toEqual(named.slice(1).map(loud));
        /* two under one card are as strong, but for the last of all, who changes */
        for (const { name, numbers } of FOES.filter(f => f.numbers.length > 1)) {
            const hps = new Set(numbers.map(n => foeRecord(rom, n).hp));
            if (hps.size > 1) expect(['Giygas', 'Heavily Armed Pokey'], name).toContain(name);
        }
    });

    const foesOf = (rom: Cartridge) =>
        [...FOE_NAMES.keys()].filter(isFoe).flatMap(foe =>
            Array.from({ length: DEEDS_OF_FOE }, (_, i) => {
                const at = WHERE.foes + foe * FOE_BYTES;
                return { foe, deed: rom.word(at + 70 + i * 2), beside: rom.byte(at + WITH_AT + i) };
            }),
        );

    it('EB-53, EB-56: whoever an enemy turns into or calls in a fight is one too, and a double has its name', () => {
        const rom = new Cartridge(read(), hirom);
        const deeds = foesOf(rom);
        const over = deeds.filter(d => d.deed === GOES_OVER);
        /* some thirty have a second half, and nearly each goes back from it */
        expect(over.length).toBeGreaterThan(55);
        for (const { foe, beside } of over) {
            expect(isFoe(beside), `${foe} to ${beside}`).toBe(true);
            expect(foeName(beside), `${foe} to ${beside}`).toBe(foeName(foe));
        }
        const called = deeds.filter(d => CALLS.includes(d.deed));
        expect(called.length).toBeGreaterThan(20);
        for (const { foe, beside } of called)
            expect(isFoe(beside), `${foe} calls ${beside}`).toBe(true);
        /* and who is left out is reached by nobody, and in no fight */
        const FIGHTS_COUNT = 484;
        const met = new Set([
            ...[...over, ...called].map(d => d.beside),
            ...Array.from({ length: FIGHTS_COUNT }, (_, i) => foesInFight(rom, i)).flat(),
        ]);
        expect([...UNUSED].filter(foe => met.has(foe))).toEqual([]);
    });

    /* what a routine leaves somebody with: the game's own group and number of it */
    const LEAVES: Readonly<Record<string, RegExp>> = {
        '0 2': /diamond/,
        '0 3': /numb/,
        '0 4': /sick/,
        '0 5': /poison/,
        '0 7': /cold/,
        '1 1': /mushroom/,
        '1 2': /ghost/,
        '2 1': /sleep/,
        '2 2': /crying/,
        '2 3': /hold/,
        '2 4': /hold/,
        '3 1': /your own side/,
    };
    /* `ldy #number`, then `ldx #group` or, where the two are one, `tyx`; `lda target`, `jsr leave` */
    function leftWith(rom: Cartridge, routine: number): string[] {
        const LONG = 130;
        const isCall = (at: number): boolean =>
            rom.byte(at) === 0xad && rom.byte(at + 3) === 0x20 && rom.word(at + 4) === 0x724a;
        /* one that only hands on to another: `rep #$31`, `jsl` */
        const at = rom.byte(routine + 2) === 0x22 ? rom.long(routine + 3) & 0xffffff : routine;
        /* `rtl`, and the next one's `rep #$31` */
        const ends = Array.from({ length: LONG }, (_, i) => at + i).findIndex(
            here => rom.byte(here) === 0x6b && rom.word(here + 1) === 0x31c2,
        );
        return Array.from({ length: ends < 0 ? LONG : ends }, (_, i) => at + i).flatMap(here => {
            if (rom.byte(here) !== 0xa0) return [];
            const number = rom.word(here + 1);
            if (rom.byte(here + 3) === 0xbb && isCall(here + 4)) return [`${number} ${number}`];
            if (rom.byte(here + 3) === 0xa2 && isCall(here + 6))
                return [`${rom.word(here + 4)} ${number}`];
            return [];
        });
    }
    it('EB-57: what an enemy’s advice warns of is what the routine of it does', () => {
        const rom = new Cartridge(read(), hirom);
        const deeds = [...new Set(foesOf(rom).map(d => d.deed))].filter(deed => deed !== 0);
        const saysOf = (deed: number): string[] =>
            WARNINGS.filter(w => w.does.has(deed)).map(w => w.says);
        const byRoutine = new Map<number, number[]>();
        for (const deed of deeds) {
            const routine = rom.long(DEEDS + deed * DEED_BYTES + DEED_ROUTINE) & 0xffffff;
            byRoutine.set(routine, [...(byRoutine.get(routine) ?? []), deed]);
        }
        const held = new Set<string>();
        for (const [routine, same] of byRoutine) {
            /* each is warned of or known to need no word, and all that run one routine alike; what goes off as it falls has its own word */
            const words = same.filter(deed => deed !== 64 && deed !== 65).map(saysOf);
            for (const [i, says] of words.entries()) {
                expect(says, `${same.join()}`).toEqual(words[0]);
                expect(says.length > 0 || HARMLESS.has(same[i] ?? 0), `${same[i]}`).toBe(true);
            }
            const isHis = same.every(deed => rom.byte(DEEDS + deed * DEED_BYTES) === AGAINST_HIM);
            const left = isHis ? leftWith(rom, routine) : [];
            for (const what of left) held.add(what);
            const said = (words[0] ?? []).join(' ');
            for (const what of left)
                expect(said, `${same.join()} leaves ${what}`).toMatch(need(LEAVES[what], what));
            /* and nothing is said that it doesn't do; flashes have theirs further in */
            if (left.length === 0 && !/flashes/.test(said))
                for (const word of Object.values(LEAVES))
                    expect(said, `${same.join()}`).not.toMatch(word);
        }
        expect([...held].sort()).toEqual(Object.keys(LEAVES).sort());
        expect(WARNINGS.flatMap(w => [...w.does]).filter(deed => HARMLESS.has(deed))).toEqual([]);
    });

    it('EB-53, EB-57: a shield is told by the kind its routine puts up, in the tips and for each boss', () => {
        const rom = new Cartridge(read(), hirom);
        /* what one starts a fight with has a number of its own, and the game puts up its kind for it: compare, go, load */
        const startOf = new Map(
            [0, 1, 2, 3].map((i): [number, number] => {
                const at = STARTS_SHIELDED + i * 5;
                expect([rom.byte(at), rom.byte(at + 3)]).toEqual([0xc9, 0xf0]);
                return [rom.byte(at + 5 + rom.byte(at + 4) + 1), rom.byte(at + 1)];
            }),
        );
        expect([...startOf.keys()].sort()).toEqual([1, 2, 3, 4]);
        /* `ldx #kind`, and the call that puts a shield of it up; some are another's routine, called */
        const kindIn = (routine: number): number | null => {
            for (let at = routine; at < routine + 40; at++) {
                if (rom.byte(at) === 0x22 && at < routine + 4) return kindIn(rom.long(at + 1));
                if (rom.byte(at) === 0xa2 && rom.long(at + 6) === 0x9cdc20) return rom.byte(at + 1);
            }
            return null;
        };
        /* each by the number one starts with, and the words of each that none of the others has */
        const SAYS = [
            [1, /PSI does nothing/],
            [2, /throws PSI back|PSI comes back/],
            [3, /halves your blows/],
            [4, /[Hh]alf of each blow (?:back|comes back)|gives back half of each blow/],
        ] as const;
        const told = (text: string): number[] =>
            SAYS.flatMap(([kind, says]) => (says.test(text) ? [kind] : []));
        for (const [kind, text] of STARTS_WITH)
            if (kind <= 4) expect(told(text), text).toEqual([kind]);
        const shields = new Map<number, number>();
        for (const deed of new Set(foesOf(rom).map(d => d.deed))) {
            const kind = kindIn(rom.long(DEEDS + deed * DEED_BYTES + DEED_ROUTINE) & 0xffffff);
            if (kind !== null) shields.set(deed, need(startOf.get(kind), `no kind ${kind}`));
        }
        expect(new Set(shields.values())).toEqual(new Set([1, 2, 3, 4]));
        for (const [deed, kind] of shields) {
            const says = WARNINGS.filter(w => w.does.has(deed)).map(w => w.says);
            expect(says.map(told), `${deed}`).toEqual([[kind]]);
        }
        let asked = 0;
        for (const { numbers, how } of BOSSES) {
            const all = withDoubles(numbers).map(number => foeRecord(rom, number));
            const kinds = all.flatMap(({ does, startsWith }) => [
                startsWith,
                ...does.flatMap(deed => shields.get(deed) ?? []),
            ]);
            for (const kind of told(how)) {
                expect(kinds, how).toContain(kind);
                asked++;
            }
        }
        expect(asked).toBeGreaterThan(5);
    });

    it('EB-40, EB-55: every mark the pack rests on is one the game makes in play, and not its testers alone', () => {
        const rom = new Cartridge(read(), hirom);
        const scripts = everyScript(rom);
        const made = new Set<number>();
        for (const [from, { orders }] of scripts)
            if (from < TESTERS.from || from >= TESTERS.to)
                for (const { order, at } of orders)
                    if (order === MAKES_MARK) made.add(rom.word(at));
        /* a present's own mark is made by the game's code as it is opened, and stands in its record */
        for (const { present } of new Gazetteer(read()).floors.flatMap(f => f.people))
            if (present) made.add(present.openedMark);
        const resting = marksIn([pack.catalogue, [...FOE_AREAS.values()]]);
        for (const mark of BEEN_THERE.values()) resting.add(mark);
        for (const { won } of FIGHTS) resting.add(won);
        for (const { beaten } of BOSSES) if (beaten !== undefined) resting.add(beaten);
        expect(resting.size).toBeGreaterThan(150);
        expect([...resting].filter(mark => !made.has(mark))).toEqual([]);
        /* the one that was waited for in vain: the testers' list has it, and nothing else */
        expect(made.has(596)).toBe(false);
    });

    it('EB-40: each step’s mark comes after the one before it in the game’s own order', () => {
        const rom = new Cartridge(read(), hirom);
        const order: number[] = [];
        for (let at = TESTERS.from; at < TESTERS.to; at++)
            if (rom.byte(at) === MAKES_MARK) order.push(rom.word(at + 1));
        const placed = STEPS.filter(s => s.over.length > 0).flatMap(({ id, over }) => {
            const at = over.map(mark => order.indexOf(mark)).filter(i => i >= 0);
            return at.length > 0 ? [{ id, at: Math.min(...at) }] : [];
        });
        /* all but the last, which has no mark */
        expect(placed).toHaveLength(STEPS.length - 1);
        expect(placed.map(s => s.id)).toEqual(
            [...placed].sort((a, b) => a.at - b.at).map(s => s.id),
        );
    });

    it('EB-62: which of the steps’ marks the game takes back is what its scripts do', () => {
        const rom = new Cartridge(read(), hirom);
        const back = new Set<number>();
        for (let at = SPEECH.from; at < SPEECH.to; at++)
            if (rom.byte(at) === TAKES_MARK_BACK && (at < TESTERS.from || at >= TESTERS.to))
                back.add(rom.word(at + 1));
        const marks = STEPS.filter(s => !s.pin?.startsWith('sanctuary-')).flatMap(s => s.over);
        expect(marks.filter(mark => back.has(mark)).sort((a, b) => a - b)).toEqual(
            [...TAKEN_BACK].sort((a, b) => a - b),
        );
    });

    it('EB-52: who stands and fights, and the mark of it, are as their own scripts have it', () => {
        const gazetteer = new Gazetteer(read());
        const { rom } = gazetteer.world;
        const found = new Map<number, { foes: Set<number>; marks: Set<number>; until: number }>();
        for (const { id, script, thereWhen } of gazetteer.floors.flatMap(f => f.people)) {
            if (script < 0xc50000 || script >= 0xf00000) continue;
            const foes = new Set<number>();
            const marks = new Set<number>();
            for (const { order, at } of ordersOf(rom, script)) {
                if (order === STARTS_FIGHT)
                    for (const foe of foesInFight(rom, rom.word(at))) foes.add(foe);
                if (order === MAKES_MARK) marks.add(rom.word(at));
            }
            if (foes.size > 0) found.set(id, { foes, marks, until: thereWhen?.mark ?? 0 });
        }
        for (const { person, foe, won } of FIGHTS) {
            const is = need(found.get(person), `${person} fights nobody`);
            expect([...is.foes], `${person}`).toContain(foe);
            expect(is.marks.has(won) || is.until === won, `${person}: mark ${won}`).toBe(true);
        }
        /* the officer a second time, one met at another place than his house, one who sends others, and a sailor */
        const listed = new Set(FIGHTS.map(f => f.person));
        expect([...found.keys()].filter(id => !listed.has(id)).sort()).toEqual([
            1065, 254, 439, 71,
        ]);
    });

    /* what the bosses' advice may claim of PSI, and the byte of the enemy's record each is held to */
    const CLAIMS: ReadonlyArray<
        readonly [says: RegExp, which: readonly number[], is: readonly number[]]
    > = [
        [/PSI Fire (?:and PSI Freeze )?do(?:es)? all/, [0], [0]],
        [/PSI Freeze do all/, [1], [0]],
        [/PSI Fire does next to nothing/, [0], [3]],
        [/ice (?:only a )?little|ice not much/i, [1], [2, 3]],
        [/Ice does next to nothing/, [1], [3]],
        [/PSI does little/, [0, 1], [2]],
        [/[Ff]lashes nearly always/, [2], [0]],
        [/Paralysis and flashes nearly always/, [2, 3], [0]],
        [/paralysis works half the time/, [3], [1]],
        [/[Pp]aralysis and hypnosis work half the time/, [3, 4], [1]],
        [/Paralysis and hypnosis seldom/, [3, 4], [2, 3]],
        [/Paralysis works one time in ten/, [3], [2]],
        [/\bparalysis nearly always/, [3], [0]],
    ];
    it('EB-89: what each enemy leaves is in its own record, and nothing is left out', () => {
        const { rom } = new Gazetteer(read()).world;
        const left = new Map<number, Set<string>>();
        for (const { name, numbers } of FOES)
            for (const number of numbers) {
                const { drop } = foeRecord(rom, number);
                if (drop) left.set(drop.thing, (left.get(drop.thing) ?? new Set()).add(name));
            }
        const sorted = (names: Iterable<string>): string[] => [...names].sort();
        expect([...LEFT_BY.keys()].sort()).toEqual([...left.keys()].sort());
        for (const [thing, foes] of LEFT_BY)
            expect(sorted(foes.map(foeName)), `${thing}`).toEqual(sorted(left.get(thing) ?? []));
    });

    it('EB-86: who is said to live in one place is called in nowhere else', () => {
        const gazetteer = new Gazetteer(read());
        const areas = new Map<number, Set<string>>();
        const livesAt = (foe: number, area: string): void => {
            for (const number of withDoubles([foe]))
                areas.set(number, (areas.get(number) ?? new Set()).add(area));
        };
        for (const { foe, area } of homesOf(gazetteer)) livesAt(foe, area);
        for (const { people, area } of gazetteer.floors)
            for (const { id } of people) {
                const fight = findFightAt(id);
                if (fight) livesAt(fight.foe, area);
            }
        const called = foesOf(gazetteer.world.rom).filter(({ deed }) => CALLS.includes(deed));
        const astray = called.flatMap(({ foe, beside }) => {
            const [home, ...more] = areas.get(beside) ?? [];
            if (home === undefined || more.length > 0) return [];
            return [...(areas.get(foe) ?? [])]
                .filter(area => area !== home)
                .map(area => `${foeName(beside)} in ${area}`);
        });
        expect([...new Set(astray)]).toEqual([]);
    });

    const ROOMS_OF: ReadonlyMap<string, RegExp> = new Map([
        ['Hotel desk', /hotel/i],
        ['Hospital desk', /hospital/i],
    ]);
    it('EB-90: who stands at a desk is in a hotel or a hospital, and each of them has one', () => {
        const { floors } = new Gazetteer(read());
        /* the others stand elsewhere: rests.test.ts holds every one of them to what they do */
        for (const [name, kind] of ROOMS_OF) {
            const { people } = need(
                DESKS.find(({ label }) => label === name),
                `no ${name}`,
            );
            const rooms = people.map(person =>
                need(
                    floors.find(f => f.people.some(({ id }) => id === person)),
                    `no ${person}`,
                ),
            );
            expect(rooms.filter(({ name }) => !kind.test(name)).map(({ name }) => name)).toEqual(
                [],
            );
            const towns = floors
                .filter(({ part }) => part !== null && kind.test(part))
                .map(({ area }) => area);
            expect([...new Set(rooms.map(({ area }) => area))].sort()).toEqual(
                [...new Set(towns)].sort(),
            );
        }
    });

    it('EB-91: each present is drawn on the Map as it stands there', () => {
        const gazetteer = new Gazetteer(read());
        const presents = gazetteer.floors.flatMap(floor =>
            floor.people.flatMap(({ id, looks, present }) =>
                present ? [{ id, looks, floor }] : [],
            ),
        );
        expect(presents.length).toBeGreaterThan(170);
        for (const { id, looks, floor } of presents) {
            const pin = need(
                pinsOf(gazetteer, floor).find(p => p.id === `present-${id}`),
                `no ${id}`,
            );
            expect(findPinIconAt(pin, pack.catalogue.pinRules ?? [], floor.place), `${id}`).toBe(
                figureId(looks),
            );
        }
    });

    it('EB-88: each step has the picture of its spot, cut from the sheet', () => {
        const pictures = spotPictures(new Gazetteer(read()));
        expect(pictures.map(({ id }) => id)).toEqual(STEPS.map(pictureOf));
        for (const picture of pictures) {
            expect(isValidAssetOutput(picture), picture.id).toBe(true);
            if (picture.kind !== 'image') throw new Error(`${picture.id} is no picture`);
            const colours = new Set(new Uint32Array(picture.pixels.slice().buffer));
            expect(colours.size, picture.id).toBeGreaterThan(4);
        }
    });

    it('EB-57: what a boss’s advice says of PSI is what the cartridge has', () => {
        const rom = new Cartridge(read(), hirom);
        const held = new Set<RegExp>();
        for (const { numbers, how } of BOSSES) {
            const { resists, startsWith } = foeRecord(rom, numbers[0]);
            for (const [says, which, is] of CLAIMS) {
                if (!says.test(how)) continue;
                held.add(says);
                for (const i of which) expect(is, how).toContain(resists[i]);
            }
            /* a shield that PSI breaks on, and one that throws blows back */
            if (/PSI (?:does nothing (?:until|to it while)|comes back)/.test(how))
                expect([1, 2], how).toContain(startsWith);
            if (/^Half of each blow/.test(how)) expect(startsWith, how).toBe(4);
        }
        expect(held.size).toBeGreaterThan(9);
    });

    it('EB-63: who learns which PSI, and at which level, is the cartridge’s', () => {
        const rom = new Cartridge(read(), hirom);
        const PSI_KINDS = 52;
        const levels = (who: 1 | 2 | 4): string[] =>
            Array.from({ length: PSI_KINDS }, (_, i) => {
                const at = WHERE.psi + (i + 1) * 15;
                const level = rom.byte(at + { 1: 6, 2: 7, 4: 8 }[who]);
                return level === 0
                    ? ''
                    : `${rom.byte(at)} ${STRENGTHS[rom.byte(at + 1) - 1]} ${level}`;
            })
                /* the one Poo learns by level to go about with is Ness's too: how is told apart */
                .filter(line => line !== '' && !line.startsWith('17 '));
        for (const who of [1, 2, 4] as const) {
            const ours = PSI.flatMap(({ number, learnt }) =>
                (learnt[who] ?? []).map(([strength, level]) => `${number} ${strength} ${level}`),
            );
            expect(ours.sort(), `${who}`).toEqual(levels(who).sort());
        }
    });

    it('EB-62: everybody who has a picture stands somewhere in the game with it, by the game’s name', () => {
        const { rom } = new Gazetteer(read()).world;
        /* some are with him, in a scene, or the prince himself: nobody stands for them */
        const PEOPLE_COUNT = 1584;
        const figures = Array.from({ length: PEOPLE_COUNT }, (_, i) =>
            rom.word(WHERE.people + i * 17 + 1),
        );
        expect(CAST_FIGURES.filter(figure => !figures.includes(figure))).toEqual([]);
        /* whom a step is done with wears the figure this page gives them */
        const AT: ReadonlyArray<readonly [person: number, figure: number]> = [
            [86, 154],
            [221, 176],
            [376, 159],
        ];
        for (const [person, figure] of AT) expect(figures[person], `${person}`).toBe(figure);
    });

    it('EB-57, EB-59: every enemy has a card the app takes, with its picture but for who is never drawn', () => {
        const gazetteer = new Gazetteer(read());
        const outputs = foeOutputs(gazetteer);
        for (const output of outputs) expect(isValidAssetOutput(output), output.id).toBe(true);
        const notes = need(
            outputs.find(o => o.kind === 'notes'),
            'no cards',
        );
        const { actors } = ActorNotesFileSchema.parse(
            JSON.parse(notes.kind === 'notes' ? notes.json : ''),
        );
        expect(Object.keys(actors)).toHaveLength(FOES.length + 1);
        expect(actorFilterEntryProblems(FOES_REFERENCE.filters, { actors })).toEqual([]);
        const unseen = Object.values(actors).filter(a => a.picture === undefined);
        expect(unseen.map(a => a.name)).toEqual(['Magic Butterfly']);
        const pictures = outputs.flatMap(o => (o.kind === 'image' ? [o] : []));
        /* EB-84: under the key that its mark on the Map names */
        expect(pictures.map(({ id }) => id).sort()).toEqual(FOES.map(({ key }) => key).sort());
        expect(FOES.filter(({ key }) => actors[key]?.picture !== key)).toEqual([]);
        for (const { id, pixels } of pictures) {
            const painted = pixels.filter((value, i) => i % 4 === 3 && value !== 0).length;
            expect(painted, id).toBeGreaterThan(80);
        }
        /* the dog has a double of a far higher level: no one number says when either runs */
        const runs = (key: string) =>
            need(actors[key], key).stats?.find(s => s.label === 'Runs from you');
        expect([runs('runaway_dog'), runs('coil_snake')?.value]).toEqual([
            undefined,
            expect.stringContaining('at the latest'),
        ]);
        /* each that walks about is listed by a place */
        const homes = homesOf(gazetteer);
        expect(homes.length).toBeGreaterThan(150);
        const unlisted = homes.filter(h => !FOE_AREAS.has(h.area)).map(h => h.area);
        expect([...new Set(unlisted)]).toEqual([]);
        for (const { foe } of homes) {
            const key = FOES.find(f => f.numbers.includes(foe))?.key ?? 'magic_butterfly';
            expect(actors[key]?.filters?.area, `${foe}`).toBeDefined();
        }
    });

    it(
        'EB-01, EB-07, EB-10, EB-14: every place is built, each door leads on, and each step has its pin',
        () => {
            const file = fileOf(read());
            const extractor = earthboundExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            expect(assets.length).toBeGreaterThan(140);
            const pins = new Map<string, MapLandmark[]>();
            const floors: string[] = [];
            for (const { id } of assets.filter(a => a.id.startsWith('place-')))
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), id).toBe(true);
                    if (output.kind !== 'location') continue;
                    const layers = output.location.map?.layers ?? [];
                    pins.set(
                        id,
                        layers.flatMap(l => l.landmarks),
                    );
                    floors.push(...layers.map(l => l.name));
                }
            /* a number of ours is left only where rooms in a row or a maze have nothing to tell them apart */
            const numbered = floors.flatMap(name => /^(.*) \d+$/.exec(name)?.[1] ?? []);
            expect([...new Set(numbered)].sort()).toEqual([
                'A Memory',
                'A Scene of the Story',
                'Fourside, Monotoli Building',
                'Monkey Caves',
                'Pyramid',
                'Stonehenge Base',
            ]);
            const all = [...pins.values()].flat();
            const opened = all.flatMap(p => p.opensPlace ?? []);
            expect(opened.length).toBeGreaterThan(300);
            expect(opened.filter(id => !pins.has(id))).toEqual([]);
            const heard = all.filter(p => p.id.startsWith('sanctuary-'));
            expect(heard.map(p => p.id).sort()).toHaveLength(8);
            for (const { id, place, pin } of STEPS) {
                const there = need(pins.get(place), `${id}: no ${place}`);
                if (pin !== undefined)
                    expect(
                        there.map(p => p.id),
                        id,
                    ).toContain(pin);
            }
        },
        ALL_MS,
    );
});
