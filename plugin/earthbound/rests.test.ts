import fs from 'node:fs';
import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { ROM as WHERE } from './addresses.js';
import { DESKS, findDesk } from './desks.js';
import { Gazetteer } from './gazetteer.js';
import { holdsWhen } from './marks.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { RESTS } from './rests.js';
import { pinsOf } from './room-pins.js';
import { ordersOf, readBlock, type Block } from './scripts.js';
import { stateWith } from './story.fixtures.js';

/* Who makes them well, held to what the scripts do: the whole cartridge, whatever room it is in. */

const ROM = process.env.EB_ROM;
const real = (): Gazetteer =>
    new Gazetteer(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));

const ORDER = {
    jumpIfMarked: 0x06,
    call: 0x08,
    choose: 0x09,
    jump: 0x0a,
    jumpIfNot: 0x1b02,
    jumpIf: 0x1b03,
    takesMoney: 0x1d09,
    givesHp: 0x1e00,
    givesPp: 0x1e04,
    chooseAfter: 0x1fc0,
} as const;
const EVERYBODY = 0;
const ALL_OF_IT = 100;
const PERSON_BYTES = 17;
const USED_ON = 13;
const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;
const isScript = (at: number): boolean => at >= SCRIPTS.from && at < SCRIPTS.to;

/* what a script notes only while it talks or while they sleep, and the calls that are dreamt: each way is tried */
const PASSING: ReadonlySet<number> = new Set([2, 10, 383, 634, 635, 636, 124, 696, 608]);

/** Those who make everybody well in one moment of the story alone. */
const ONCE: ReadonlyMap<number, string> = new Map([
    [829, 'once, before he has told all he knows'],
    [1252, 'once, as he is given the book'],
]);

const givesAll = (rom: Cartridge, order: number) => (o: Block['orders'][number]) =>
    o.order === order && rom.byte(o.at) === EVERYBODY && rom.byte(o.at + 1) === ALL_OF_IT;

/** Follows a script as the game would with just these marks made; each answer of his is tried. */
function follow(rom: Cartridge, script: number, made: ReadonlySet<number>) {
    const asked = new Set<number>();
    const seen = new Set<number>();
    const waiting = [script];
    let rests = false;
    const go = (at: number) => waiting.push(rom.long(at));
    for (let from = waiting.pop(); from !== undefined; from = waiting.pop()) {
        if (seen.has(from) || !isScript(from)) continue;
        seen.add(from);
        for (const one of readBlock(rom, from).orders) {
            const { order, at } = one;
            if (givesAll(rom, ORDER.givesHp)(one)) rests = true;
            if (order === ORDER.jumpIfMarked) {
                const mark = rom.word(at);
                if (PASSING.has(mark)) go(at + 2);
                else {
                    asked.add(mark);
                    if (made.has(mark)) {
                        go(at + 2);
                        break;
                    }
                }
            }
            if (order === ORDER.call || order === ORDER.jump) go(at);
            if (order === ORDER.jumpIf || order === ORDER.jumpIfNot) go(at);
            if (order === ORDER.choose || order === ORDER.chooseAfter)
                for (let i = 0; i < rom.byte(at); i++) go(at + 1 + i * 4);
        }
    }
    return { rests, asked };
}

const everyWay = (marks: readonly number[]): number[][] =>
    marks.reduce<number[][]>((ways, mark) => ways.flatMap(way => [way, [...way, mark]]), [[]]);

/** Every mark that the script asks for at any point of the story. */
function marksAsked(rom: Cartridge, script: number): number[] {
    const all = new Set<number>();
    for (let before = -1; before !== all.size;) {
        before = all.size;
        for (const made of [[], ...[...all].map(mark => [mark])])
            for (const mark of follow(rom, script, new Set(made)).asked) all.add(mark);
    }
    return [...all];
}

describe.skipIf(!ROM)('a place to rest', () => {
    it('EB-98, EB-90: whoever gives all of them everything back is marked, in whatever room', () => {
        const { floors, world } = real();
        const { rom } = world;
        const found = { free: new Set<number>(), paid: new Set<number>() };
        for (const { id, present } of floors.flatMap(({ people }) => people)) {
            if (present) continue;
            for (const offset of [9, USED_ON]) {
                const script = rom.long(WHERE.people + id * PERSON_BYTES + offset);
                if (!isScript(script)) continue;
                const orders = [...ordersOf(rom, script)];
                if (!orders.some(givesAll(rom, ORDER.givesHp))) continue;
                expect(orders.some(givesAll(rom, ORDER.givesPp)), `PP from ${id}`).toBe(true);
                const isPaid = orders.some(({ order }) => order === ORDER.takesMoney);
                found[isPaid ? 'paid' : 'free'].add(id);
            }
        }
        const inOrder = (ids: Iterable<number>) => [...ids].sort((one, other) => one - other);
        expect(inOrder(found.paid)).toEqual(inOrder(DESKS.flatMap(({ people }) => people)));
        expect(inOrder(found.free)).toEqual(inOrder([...RESTS.keys(), ...ONCE.keys()]));
    });

    it('EB-98: the mark is there just while the script gives it, at every point of the story', () => {
        const gazetteer = real();
        const { rom } = gazetteer.world;
        const wrong: string[] = [];
        const met = new Set<number>();
        for (const floor of gazetteer.floors) {
            const pins = pinsOf(gazetteer, floor);
            for (const { id, script, thereWhen } of floor.people) {
                if (!RESTS.has(id)) continue;
                met.add(id);
                const marks = pins.filter(
                    pin => pin.category === PIN_CATEGORIES.rests && pin.id.endsWith(`-${id}`),
                );
                const gift = pins.find(pin => pin.id === `gives-${id}`);
                const asked = new Set(marksAsked(rom, script));
                if (thereWhen) asked.add(thereWhen.mark);
                for (const made of everyWay([...asked])) {
                    const state = stateWith(made);
                    const isShown = ({ hiddenWhen }: (typeof pins)[number]) =>
                        hiddenWhen === undefined || evaluate(hiddenWhen, state) !== 'met';
                    if (gift && isShown(gift)) continue;
                    const isThere =
                        thereWhen === null || evaluate(holdsWhen(thereWhen), state) === 'met';
                    const rests = isThere && follow(rom, script, new Set(made)).rests;
                    const shown = marks.filter(isShown).length;
                    if (shown !== (rests ? 1 : 0))
                        wrong.push(`${id} with ${made.join()}: ${shown}`);
                }
            }
        }
        expect(wrong.slice(0, 10)).toEqual([]);
        expect([...met].sort()).toEqual([...RESTS.keys()].sort());
    });

    it('EB-98: one who does it once is the same script with its moment gone, and has no mark', () => {
        const gazetteer = real();
        const { rom } = gazetteer.world;
        const people = gazetteer.floors.flatMap(floor => floor.people);
        const talah = need(
            people.find(({ id }) => id === 829),
            'nobody',
        );
        const TOLD = 554;
        expect(follow(rom, talah.script, new Set()).rests).toBe(true);
        expect(follow(rom, talah.script, new Set([TOLD])).rests).toBe(false);
        expect([...ONCE.keys()].filter(id => RESTS.has(id) || findDesk(id))).toEqual([]);
    });
});
