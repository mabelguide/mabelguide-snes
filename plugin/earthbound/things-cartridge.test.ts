import fs from 'node:fs';
import path from 'node:path';
import { evaluate, type Condition } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { PERSON, RAM, ROM as WHERE, SAVE } from './addresses.js';
import { CAST_BY_FIGURE } from './cast.js';
import { drawFigure, figureId } from './figures.js';
import { Gazetteer, type Floor } from './gazetteer.js';
import { waysTo } from './gift-paths.fixtures.js';
import { ITEMS } from './held.js';
import { PLACE_NUMBERS } from './hint-places.js';
import type { MarkIs } from './marks.js';
import type { Person } from './people.js';
import { placeId } from './places.js';
import { PRESENT_SPOTS } from './present-spots.js';
import { presentSpots } from './present-spots.fixtures.js';
import { PEOPLE } from './save.js';
import { ordersOf } from './scripts.js';
import { everyScript } from './scripts.fixtures.js';
import { STEPS } from './steps.js';
import { stateWith } from './story.fixtures.js';
import { HEALS, MENDS, RANKS, THING_NOTES } from './thing-notes.js';
import { GIVERS, KEEPER_TIMES, KEEPERS, openedMark, PRESENTS, type Times } from './thing-places.js';
import { atTimes } from './thing-reference.js';
import { THING_FIGURES } from './thing-pictures.js';
import { THING_NAMES } from './things.js';

/* What is said of the things, against the cartridge's own table of them and its scripts (.env.local.example). */

const ROM = process.env.EB_ROM;
const RUN = process.env.EB_RUN;

/* in a thing's record: what kind it is, who can use it (a bit each), and how much it does */
const THING = { bytes: 39, kind: 25, users: 28, much: 31, heals: 32, mended: 33 } as const;
const BROKEN = 8;
const LAST_THING = 253;
const HP_EACH = 6;
/* orders of a script: a thing given, or taken or asked for; a mark made, or asked about */
const GIVES: readonly number[] = [0x1d00, 0x1d0e];
const ASKS: readonly number[] = [0x1d01, 0x1d05, 0x1d0d, 0x1d0f];
const MAKES_MARK = 0x04;
const ASKS_MARK: readonly number[] = [0x06, 0x07];
const TAKES: readonly number[] = [0x1d01, 0x1d0f];
const TAKES_MONEY = 0x1d09;
/* marks a script uses while it runs, or from one day to the next, and for many people */
const PASSING: readonly number[] = [2, 10, 522, 523];
/* taken only once what needs it is done, by the mark made with it: the machines of the boy inventor are called for, a
 * librarian has the book back, and the Hawk eye goes with the prince as he leaves. The man with the tower's key then sends word of it to his sister, who hands it over or
 * has it brought once he calls: the next test */
const AFTERWARDS: ReadonlyArray<readonly [thing: number, mark: number]> = [
    [184, 776],
    [139, 142],
    [175, 691],
    [164, 663],
];
const COURIERS = { at: 0xd5f645, count: 10, bytes: 20, waitsFor: 2, script: 10 } as const;
/* a figure's record: its kind, and the script of a thing used on it */
const FIGURE = { bytes: 17, usedOn: 13 } as const;
const A_PRESENT = 2;
const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;
const isScript = (at: number): boolean => at >= SCRIPTS.from && at < SCRIPTS.to;
const IS_THING = 0x0b;
const KNOWN_FIRST = 12;
/* anybody has a word to say of these */
const ON_ANYBODY: readonly number[] = [1, 2, 8];
/* a letter, a cash card, a show's ticket, a lost lens, a thing of no use, a dish for the shy */
const BESIDE_THE_STORY: readonly number[] = [167, 177, 178, 187, 206, 211];
/* a hundred levels for each of the four, four bytes each */
const EXPERIENCE = 0xd58f49;
const LEVELS = 100;
const IMAGE = 0x20000;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));

describe.runIf(ROM)('the real cartridge’s things', () => {
    const gazetteer = ROM ? new Gazetteer(read()) : null;
    const world = () => need(gazetteer, 'no cartridge');
    const rom = () => world().world.rom;
    const at = (thing: number, offset: number): number =>
        rom().byte(WHERE.things + thing * THING.bytes + offset);

    it('EB-70: each list of gear goes from the weakest to the strongest', () => {
        for (const { order, what } of RANKS) {
            const much = order.map(things => {
                const each = new Set(things.map(thing => at(thing, THING.much)));
                expect(each.size, `${what}: ${things.join()}`).toBe(1);
                return [...each][0] ?? 0;
            });
            expect(much, what).toEqual([...new Set(much)].sort((a, b) => a - b));
        }
    });

    it('EB-70: food gives back what its band says', () => {
        let from = 0;
        for (const { upTo, things, says } of HEALS) {
            for (const thing of things) {
                const hp = at(thing, THING.heals) * HP_EACH;
                expect(hp, `${THING_NAMES[thing]}: ${says}`).toBeGreaterThan(from);
                expect(hp, `${THING_NAMES[thing]}: ${says}`).toBeLessThanOrEqual(upTo);
            }
            from = upTo;
        }
    });

    it('EB-70: who alone can use a thing, and what a broken one becomes', () => {
        for (const [thing, { only, kind }] of THING_NOTES) {
            /* what is no use but to show or sell has somebody's bit too */
            if (kind === 'other') continue;
            const users = at(thing, THING.users);
            const who = PEOPLE.map((_, i) => i + 1).filter(n => (users >> (n - 1)) & 1);
            expect(only, `${THING_NAMES[thing]} ${who.join()}`).toBe(who.length === 1 ? who[0] : undefined);
        }
        const all = Array.from({ length: LAST_THING }, (_, i) => i + 1);
        expect([...MENDS.keys()]).toEqual(all.filter(i => at(i, THING.kind) === BROKEN));
        for (const [from, to] of MENDS) expect(at(from, THING.mended), `${THING_NAMES[from]}`).toBe(to);
    });

    it('EB-71, EB-73: every present and keeper there is, where they stand and with what', () => {
        const presents = new Map<number, string>();
        const keepers = new Map<number, string>();
        for (const { people, area, place } of world().floors)
            for (const { id, present, script } of people) {
                const where = `${area} ${place}`;
                if (present) {
                    const thing = present.holds.kind === 'thing' ? present.holds.thing : 0;
                    presents.set(id, `${where} ${thing} ${present.openedMark}`);
                    continue;
                }
                const shop = world().shops.get(script);
                if (shop === undefined) continue;
                const sells = [...rom().part(WHERE.shops + shop * 7, 7)].filter(thing => thing !== 0);
                keepers.set(id, `${where} ${sells.join()}`);
            }
        const ours = PRESENTS.flatMap(({ area, place, presents: here }) =>
            here.map(([id, thing]): [number, string] => [id, `${area} ${place} ${thing} ${openedMark(id)}`]),
        );
        expect(new Map(ours)).toEqual(presents);
        expect(
            new Map(KEEPERS.map(({ id, area, place, sells }) => [id, `${area} ${place} ${sells.join()}`])),
        ).toEqual(keepers);
    });

    it('EB-73: each present’s row says the floor and the side of it that it lies on', () => {
        expect(new Map(PRESENT_SPOTS)).toEqual(presentSpots(world().floors));
    });

    /* what one of his things is used on has a script of its own, which begins with the things it knows */
    const usedOnScripts = () =>
        world()
            .floors.flatMap(f => f.people)
            .flatMap(({ id }) => {
                const figure = WHERE.people + id * FIGURE.bytes;
                const script = rom().long(figure + FIGURE.usedOn) & 0xffffff;
                if (!isScript(script) || rom().byte(figure) === A_PRESENT) return [];
                const all = [...ordersOf(rom(), script)]
                    .slice(0, KNOWN_FIRST)
                    .flatMap(o => (o.order === IS_THING ? [rom().byte(o.at)] : []));
                const [known = null] = all.filter(thing => thing > 0 && !ON_ANYBODY.includes(thing));
                return [{ id, script, known, all }];
            });
    /* how somebody's door stands, if every way to them has the same mark */
    const doorOf = (floor: Floor): MarkIs | null => {
        const ways = world().floors.flatMap(f =>
            f === floor ? [] : f.doors.filter(d => world().at(d.toX, d.toY) === floor),
        );
        const [first] = ways;
        const isSame = ways.every(
            w => w.opensWhen?.mark === first?.opensWhen?.mark && w.opensWhen?.isMade === first?.opensWhen?.isMade,
        );
        return isSame ? (first?.opensWhen ?? null) : null;
    };
    const standing = (id: number, area: string, place: string): { person: Person; floor: Floor } => {
        const here = world().floors.filter(f => f.people.some(p => p.id === id));
        expect(here.map(f => `${f.area} ${f.place}`), `${id}`).toContain(`${area} ${place}`);
        const floor = need(here[0], `${id}`);
        return { floor, person: need(floor.people.find(p => p.id === id), `${id}`) };
    };
    /* what the game says and what the pack says of each way the marks can stand */
    const differs = (
        marks: ReadonlySet<number>,
        game: (isMade: (mark: number) => boolean) => boolean,
        ours: Condition[],
    ): string[] => {
        const all = [...marks];
        expect(all.length).toBeLessThan(9);
        return Array.from({ length: 2 ** all.length }, (_, n) => all.filter((_, i) => (n >> i) & 1)).flatMap(made => {
            const holds = evaluate({ all: [{ not: { at: 'menus' } }, ...ours] }, stateWith(made)) === 'met';
            return holds === game(mark => made.includes(mark)) ? [] : [`with ${made.join()}: ours ${holds}`];
        });
    };
    const marksOf = ({ once = [], until = [], unless }: Times): number[] =>
        [...once.flat(), ...until, unless ?? 0].filter(mark => mark > 0);
    const isAt = (is: MarkIs | null, isMade: (mark: number) => boolean): boolean =>
        is === null || isMade(is.mark) === is.isMade;

    it('EB-71, EB-76: whoever gives a thing does, when the marks let them, and makes the mark of it', () => {
        for (const giver of GIVERS) {
            const { id, thing, givenMark, area, place } = giver;
            const who = `${id} ${THING_NAMES[thing]}`;
            const { person, floor } = standing(id, area, place);
            const ways = waysTo(rom(), person.script, GIVES).filter(w => w.thing === thing);
            expect(ways.length, who).toBeGreaterThan(0);
            /* the mark of the gift itself says only that it is given */
            const apart = new Set([...PASSING, givenMark ?? 0]);
            const when = [person.thereWhen, doorOf(floor)].map(is => (is && apart.has(is.mark) ? null : is));
            const asked = ways.map(w => [...w.asked].filter(([mark]) => !apart.has(mark)));
            const marks = new Set([
                ...marksOf(giver),
                ...asked.flat().map(([mark]) => mark),
                ...when.flatMap(is => is?.mark ?? []),
            ]);
            const game = (isMade: (mark: number) => boolean): boolean =>
                when.every(is => isAt(is, isMade)) &&
                asked.some(way => way.every(([mark, is]) => isMade(mark) === is));
            expect(differs(marks, game, atTimes(giver)), who).toEqual([]);
            const orders = [...ordersOf(rom(), person.script)];
            expect(ways.every(w => w.orders.has(TAKES_MONEY)), `${who}: wants money`).toBe(giver.sells ?? false);
            if (givenMark !== null) {
                expect(ways.filter(w => !w.made.has(givenMark)), who).toEqual([]);
                continue;
            }
            /* who goes on giving asks in the whole of their script about no mark that it makes */
            const makes = orders.filter(o => o.order === MAKES_MARK).map(o => rom().word(o.at));
            const asks = orders.filter(o => ASKS_MARK.includes(o.order)).map(o => rom().word(o.at));
            expect(makes.filter(mark => asks.includes(mark) && !PASSING.includes(mark)), who).toEqual([]);
        }
    });

    it('EB-72: a keeper is pointed to only while they stand there and their door is open', () => {
        for (const { id, area, place } of KEEPERS) {
            const { person, floor } = standing(id, area, place);
            const when = [person.thereWhen, doorOf(floor)];
            const times = KEEPER_TIMES.get(id) ?? {};
            const marks = new Set([...marksOf(times), ...when.flatMap(is => is?.mark ?? [])]);
            expect(differs(marks, isMade => when.every(is => isAt(is, isMade)), atTimes(times)), `${id}`).toEqual([]);
        }
        expect([...KEEPER_TIMES.keys()].filter(id => !KEEPERS.some(k => k.id === id))).toEqual([]);
    });

    it('EB-77: nothing takes a thing that a step needs before the step is over', () => {
        const taken: string[] = [];
        const look = (script: number, used: number | null): void => {
            const ways = waysTo(rom(), script, TAKES).map(w => ({ ...w, thing: w.thing === 0 ? used : w.thing }));
            for (const thing of new Set(ways.map(w => w.thing)))
                for (const step of STEPS) {
                    if (thing === null || !(step.needs ?? []).includes(thing)) continue;
                    const later = AFTERWARDS.flatMap(([what, mark]) => (what === thing ? [mark] : []));
                    /* a full bag ends some ways early: one that goes on is enough */
                    const isOver = [...step.over, ...later].some(mark =>
                        ways.some(w => w.thing === thing && w.made.has(mark)),
                    );
                    if (!isOver) taken.push(`${step.id}: ${THING_NAMES[thing]}`);
                }
        };
        let seen = 0;
        for (const [from, { orders }] of everyScript(rom()))
            if (orders.some(o => TAKES.includes(o.order) && rom().byte(o.at + 1) !== 0)) {
                seen++;
                look(from, null);
            }
        for (const { script, known } of usedOnScripts()) look(script, known);
        expect(seen).toBeGreaterThan(15);
        expect([...new Set(taken)]).toEqual([]);
    });

    it('EB-77: the Hawk eye the prince leaves with is his sister’s to give once the key man is spoken to, and his key is needed before the eye', () => {
        const [EYE, TOWER_KEY, KEY_MAN, SISTER] = [175, 192, 1149, 30];
        const [LEFT_WITH_IT, SHE_HAS_IT, ON_ITS_WAY, LIT] = [691, 693, 695, 288];
        const leaves = [...everyScript(rom())].flatMap(([from]) =>
            [...ordersOf(rom(), from)].some(o => o.order === MAKES_MARK && rom().word(o.at) === LEFT_WITH_IT) ? waysTo(rom(), from, TAKES) : [],
        );
        expect([...new Set(leaves.map(w => [w.thing, w.made.has(LEFT_WITH_IT)].join()))]).toEqual([`${EYE},true`]);
        const scriptOf = (id: number) => need(world().floors.flatMap(f => f.people).find(p => p.id === id), `no ${id}`).script;
        const talks = waysTo(rom(), scriptOf(KEY_MAN), [MAKES_MARK]).filter(w => w.asked.get(LEFT_WITH_IT) === true);
        expect(talks.length).toBeGreaterThan(0);
        expect(talks.every(w => w.made.has(SHE_HAS_IT))).toBe(true);
        const hers = waysTo(rom(), scriptOf(SISTER), GIVES).filter(w => w.thing === EYE);
        expect(hers.length).toBeGreaterThan(0);
        expect(hers.every(w => w.asked.get(SHE_HAS_IT) === true)).toBe(true);
        /* who brings things by themselves: 20 bytes each, the mark they wait for, and what is said as they come */
        const couriers = Array.from({ length: COURIERS.count }, (_, i) => COURIERS.at + i * COURIERS.bytes);
        const his = couriers.filter(at => rom().word(at + COURIERS.waitsFor) === ON_ITS_WAY);
        expect(his.flatMap(at => waysTo(rom(), rom().long(at + COURIERS.script), GIVES).map(w => w.thing))).toEqual([EYE]);
        /* his key is needed up the tower, which comes before the dark the eye lights */
        const at = (holdsFor: (step: (typeof STEPS)[number]) => boolean): number => STEPS.findIndex(holdsFor);
        expect(GIVERS.find(({ id }) => id === KEY_MAN)?.thing).toBe(TOWER_KEY);
        expect(at(s => s.needs?.includes(TOWER_KEY) === true)).toBeLessThan(at(s => s.over.includes(LIT)));
        expect(STEPS[at(s => s.over.includes(LIT))]?.needs).toEqual([EYE]);
    });

    it('EB-77: the theater’s owner takes the money only of who has been backstage, and a pass alone opens the way there', () => {
        const [BILLS, PASS] = [180, 125];
        const [WAY_FREE, BEEN_BACKSTAGE] = [549, 319];
        const scriptsOn = (thing: number) => usedOnScripts().filter(s => s.known === thing || s.all.includes(thing));
        const takes = scriptsOn(BILLS).flatMap(({ script }) => waysTo(rom(), script, TAKES));
        expect(takes.length).toBeGreaterThan(0);
        expect(takes.filter(w => w.asked.get(BEEN_BACKSTAGE) !== true)).toEqual([]);
        const makers = world().floors.flatMap(f => f.people).filter(
            p => !p.present && isScript(p.script) && [...ordersOf(rom(), p.script)].some(o => o.order === MAKES_MARK && rom().word(o.at) === WAY_FREE),
        );
        expect(makers.map(p => p.id)).toEqual([]);
        const byPass = scriptsOn(PASS).filter(({ script }) =>
            [...ordersOf(rom(), script)].some(o => o.order === MAKES_MARK && rom().word(o.at) === WAY_FREE),
        );
        expect(byPass.map(({ id }) => id)).toEqual([226]);
    });

    it('EB-77: what a step asks for is asked for by a script, and the story asks for nothing else', () => {
        const asked = new Set<number>();
        for (const { orders } of everyScript(rom()).values())
            for (const o of orders) if (ASKS.includes(o.order)) asked.add(rom().byte(o.at + 1));
        const usedOn = new Set(usedOnScripts().flatMap(({ known }) => known ?? []));
        const needs = new Set(STEPS.flatMap(s => s.needs ?? []));
        expect(needs.size).toBe(20);
        expect([...needs].filter(thing => !asked.has(thing) && !usedOn.has(thing))).toEqual([]);
        expect([...usedOn].filter(thing => !needs.has(thing)).sort((a, b) => a - b)).toEqual(
            BESIDE_THE_STORY,
        );
    });

    it('EB-78: a thing with a picture has it drawn, and the pack asks for no other', () => {
        for (const [thing, figure] of THING_FIGURES) {
            const { pixels, width, height } = drawFigure(rom(), figure);
            const drawn = pixels.filter((alpha, i) => i % 4 === 3 && alpha > 0).length;
            /* the lost lens is one dot, and the truffle nothing at all */
            expect(drawn / (width * height), THING_NAMES[thing]).toBeGreaterThan(0.1);
        }
        const icons = ITEMS.flatMap(({ id, icon }) => (icon === undefined ? [] : [`${id} ${icon}`]));
        expect(icons).toEqual([...THING_FIGURES].map(([thing, figure]) => `thing_${thing} ${figureId(figure)}`));
    });

    it('EB-82: a hint answers in every place there is', () => {
        const places = new Set(world().floors.map(f => f.place));
        expect(new Set(PLACE_NUMBERS.map(placeId))).toEqual(places);
    });

    it('EB-75: whoever is named on the Map stands somewhere', () => {
        const looks = new Set(world().floors.flatMap(f => f.people.map(p => p.looks)));
        const nowhere = [...CAST_BY_FIGURE].filter(([figure]) => !looks.has(figure));
        expect(nowhere.map(([, { name }]) => name)).toEqual([]);
    });

    it.runIf(RUN)('EB-74: on recorded runs each one’s experience fits their level by the game’s own table', () => {
        const from = (who: number, level: number): number =>
            rom().word(EXPERIENCE + ((who - 1) * LEVELS + level) * 4) +
            rom().word(EXPERIENCE + ((who - 1) * LEVELS + level) * 4 + 2) * 0x10000;
        const folder = RUN ?? '';
        const seen = new Set<string>();
        for (const name of fs.readdirSync(folder).filter(n => n.endsWith('.ram'))) {
            const bytes = fs.readFileSync(path.join(folder, name));
            for (let image = 0; image + IMAGE <= bytes.length; image += IMAGE)
                for (const [i, person] of PEOPLE.entries()) {
                    const record = image + RAM.save + SAVE.people + i * PERSON.bytes;
                    const level = bytes.readUInt8(record + PERSON.level);
                    const experience = bytes.readUInt32LE(record + PERSON.experience);
                    if (level < 2 || level >= LEVELS - 1) continue;
                    const key = `${name}: ${person} ${level} ${experience}`;
                    if (seen.has(key)) continue;
                    seen.add(key);
                    expect(experience, key).toBeGreaterThanOrEqual(from(i + 1, level));
                    expect(experience, key).toBeLessThan(from(i + 1, level + 1));
                }
        }
        expect(seen.size).toBeGreaterThan(5);
    });
});
