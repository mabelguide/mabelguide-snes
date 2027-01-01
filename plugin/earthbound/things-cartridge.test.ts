import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { PERSON, RAM, ROM as WHERE, SAVE } from './addresses.js';
import { CAST_BY_FIGURE } from './cast.js';
import { drawFigure, figureId } from './figures.js';
import { Gazetteer } from './gazetteer.js';
import { ITEMS } from './held.js';
import { PLACE_NUMBERS } from './hint-places.js';
import { placeId } from './places.js';
import { PEOPLE } from './save.js';
import { ordersOf } from './scripts.js';
import { everyScript } from './scripts.fixtures.js';
import { STEPS } from './steps.js';
import { HEALS, MENDS, RANKS, THING_NOTES } from './thing-notes.js';
import { GIVERS, KEEPERS, openedMark, PRESENTS } from './thing-places.js';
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
const IF_MARKED = 0x06;
/* a mark made for a gift is made beside it */
const NEAR = 12;
/* a figure's record: its kind, and the script of a thing used on it */
const FIGURE = { bytes: 17, usedOn: 13 } as const;
const A_PRESENT = 2;
const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;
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

    it('EB-71, EB-76: whoever gives a thing does, where they stand, and makes the mark of it', () => {
        for (const { id, thing, givenMark, area, place } of GIVERS) {
            const who = `${id} ${THING_NAMES[thing]}`;
            const here = world().floors.filter(f => f.people.some(p => p.id === id));
            expect(here.map(f => `${f.area} ${f.place}`), who).toContain(`${area} ${place}`);
            const person = need(here[0]?.people.find(p => p.id === id), who);
            const orders = [...ordersOf(rom(), person.script)];
            const gives = orders.flatMap((o, i) =>
                GIVES.includes(o.order) && rom().byte(o.at + 1) === thing ? [i] : [],
            );
            expect(gives.length, who).toBeGreaterThan(0);
            const made = orders
                .filter((o, i) => o.order === MAKES_MARK && gives.some(g => Math.abs(i - g) <= NEAR))
                .map(o => rom().word(o.at));
            if (givenMark !== null) {
                expect(made, who).toContain(givenMark);
                continue;
            }
            /* who goes on giving asks about no mark made beside it */
            const asked = new Set(orders.filter(o => o.order === IF_MARKED).map(o => rom().word(o.at)));
            expect(made.filter(mark => asked.has(mark)), who).toEqual([]);
        }
    });

    it('EB-77: what a step asks for is asked for by a script, and the story asks for nothing else', () => {
        const asked = new Set<number>();
        for (const { orders } of everyScript(rom()).values())
            for (const o of orders) if (ASKS.includes(o.order)) asked.add(rom().byte(o.at + 1));
        /* what one of his things is used on has a script of its own, which begins with the things it knows */
        const usedOn = new Set<number>();
        for (const { id } of world().floors.flatMap(f => f.people)) {
            const figure = WHERE.people + id * FIGURE.bytes;
            const script = rom().long(figure + FIGURE.usedOn) & 0xffffff;
            if (script < SCRIPTS.from || script >= SCRIPTS.to || rom().byte(figure) === A_PRESENT) continue;
            const known = [...ordersOf(rom(), script)]
                .slice(0, KNOWN_FIRST)
                .flatMap(o => (o.order === IS_THING ? [rom().byte(o.at)] : []));
            const [first] = known.filter(thing => thing > 0 && !ON_ANYBODY.includes(thing));
            if (first !== undefined) usedOn.add(first);
        }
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
