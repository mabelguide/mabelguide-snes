import fs from 'node:fs';
import path from 'node:path';
import { ActorNotesFileSchema, createEvaluationContext, evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { BEING, LIVING, RAM, ROM as TABLES, ROUTINE } from './addresses.js';
import { BOSSES } from './bosses.js';
import { CARTRIDGE, realCartridge } from './cartridge.fixtures.js';
import { ENEMIES, type Enemy } from './enemy-list.js';
import { enemyOutputs } from './enemy-notes.js';
import { homesOf, type Home } from './enemy-places.js';
import { isThere } from './enemy-signs.js';
import { DARK } from './overworld-size.js';
import { areasOf, loadArea } from './overworld.js';
import { pack } from './pack.js';
import { PALACES } from './palaces.js';
import { FakeGame } from './running.fixtures.js';
import { worldDoorsOf } from './world-doors.js';

/*
 * The list of enemies against the real cartridge, and who the plugin says is near against work RAM of
 * the game as it ran (.env.local.example says how to make some).
 */

const SNAPSHOTS = process.env.ALTTP_SNAPSHOTS;
const RUN = process.env.ALTTP_RUN;
/* every enemy's place is loaded and drawn, or every file of a run read: no time budget is under test */
const LONG_MS = 300_000;

const filesIn = (dir: string) =>
    fs
        .readdirSync(dir)
        .filter(f => f.endsWith('.ram'))
        .sort()
        .map(name => ({ name, ram: fs.readFileSync(path.join(dir, name)) }));

/* how hard each one's touch is, as the game keeps it: the low half */
const TOUCH_NOW = 0xcd2;

/** The health the game itself gives one of a kind as it wakes where it lives, and how hard its touch is. */
function wakes(machine: Machine, { kind, at, x, y, enemy }: Home, isDark: boolean): { health: number; touch: number } {
    const { wram } = machine;
    /* one that comes out of another, a hole say, has what the game's list gives its kind */
    if (enemy.look?.like !== undefined)
        return { health: machine.read(TABLES.healths + kind), touch: machine.read(TABLES.touches + kind) & 0x0f };
    wram.fill(0, 0, 0x2000);
    const isOpen = 'area' in at;
    wram[RAM.module] = isOpen ? 0x09 : 0x07;
    wram[RAM.indoors] = isOpen ? 0 : 1;
    if (isOpen) {
        wram[RAM.area] = at.area.index;
    } else wram.set([at.room.id & 0xff, at.room.id >> 8], RAM.room);
    /* the game's own sign that he is in the dark world, which goes with him under a roof */
    wram[0xfff] = isDark ? 1 : 0;
    wram[BEING.state] = 8;
    wram[BEING.kind] = kind;
    const [left, top] = [x - 8, y - 8];
    wram[BEING.xLow] = left & 0xff;
    wram[BEING.xHigh] = left >> 8;
    wram[BEING.yLow] = top & 0xff;
    wram[BEING.yHigh] = top >> 8;
    machine.run(ROUTINE.oneBeing, { x: 0, bank: 6 });
    return { health: wram[BEING.health] ?? 0, touch: (wram[TOUCH_NOW] ?? 0) & 0x0f };
}

/* the routine by which a villager calls a guard, whom no list of places has */
const CALL_A_GUARD = 0x09c02f;

/** The health the game gives the guard a villager calls. */
function calledGuard(rom: Uint8Array): number {
    const machine = new Machine(rom);
    const { wram } = machine;
    const villager = 5;
    wram[BEING.state + villager] = 9;
    wram[BEING.kind + villager] = 0x3d;
    machine.run(CALL_A_GUARD, { x: villager, bank: 9 });
    const slot = [...wram.subarray(BEING.kind, BEING.kind + 16)].indexOf(0x45);
    expect(slot, 'nobody came').toBeGreaterThanOrEqual(0);
    return wram[BEING.health + slot] ?? 0;
}

describe.runIf(CARTRIDGE)('the enemies of the real cartridge', () => {
    it(
        'ALTTP-90, ALTTP-92: every enemy on the list lives somewhere, and has its card and picture',
        () => {
            const rom = realCartridge();
            const outputs = enemyOutputs(rom);
            const pictures = outputs.flatMap(o => (o.kind === 'image' ? [o.id] : []));
            expect(pictures.sort()).toEqual(ENEMIES.map(e => e.key).sort());
            const homes = homesOf(rom, new Machine(rom));
            const homeless = ENEMIES.filter(e => !homes.some(h => h.enemy === e));
            expect(homeless.map(e => e.key)).toEqual([]);
            const notes = outputs.flatMap(o => (o.kind === 'notes' ? [o.json] : []));
            const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.join('')));
            expect(ENEMIES.filter(e => actors[e.key]?.picture !== e.key).map(e => e.key)).toEqual([]);
        },
        LONG_MS,
    );

    it(
        'ALTTP-85, ALTTP-88, ALTTP-98: what each can take is what the game gives it, wherever it lives',
        () => {
            const rom = realCartridge();
            const machine = new Machine(rom);
            const given = new Map<Enemy, Set<number>>();
            const ways = worldDoorsOf(new Machine(rom), areasOf(rom, DARK)).map(d => d.into);
            const isDark = ({ at }: Home) =>
                'area' in at
                    ? (at.area.index & DARK) !== 0
                    : ways.some(({ room, palace }) => room === at.room.id || palace === at.room.palace?.number);
            const touches = new Set<string>();
            const known = ENEMIES.filter(e => e.health.length > 0);
            for (const home of homesOf(rom, machine).filter(h => known.includes(h.enemy))) {
                const all = given.get(home.enemy) ?? new Set<number>();
                const { health, touch } = wakes(machine, home, isDark(home));
                given.set(home.enemy, all.add(health));
                /* the card says no touch for one of two strengths */
                const said = home.enemy.touch ?? machine.read(TABLES.touches + home.enemy.kinds[0]) & 0x0f;
                if (home.enemy.health.length === 1 && touch !== said)
                    touches.add(`${home.enemy.key}: ${touch}, and we say ${said}`);
            }
            given.get(need(ENEMIES.find(e => e.key === 'soldier-hunting'), 'no guard'))?.add(calledGuard(rom));
            const said = (list: Iterable<number>) => [...list].sort((a, b) => a - b).join(' or ');
            const wrong = known
                .map(e => [e.key, said(e.health), said(given.get(e) ?? [])])
                .filter(([, ours, its]) => ours !== its);
            expect(wrong).toEqual([]);
            expect([...touches]).toEqual([]);
            for (const { name, kind, health } of BOSSES)
                if (health !== undefined) expect(machine.read(TABLES.healths + kind), name).toBe(health);
        },
        LONG_MS,
    );

    it(
        'ALTTP-99: whoever is drawn on the Map of a room is one Ref tells of by then',
        () => {
            const rom = realCartridge();
            const notes = enemyOutputs(rom).flatMap(o => (o.kind === 'notes' ? [o.json] : []));
            const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.join('')));
            const early = new Set<string>();
            let marked = 0;
            for (const { at, kind, x, y, enemy } of homesOf(rom, new Machine(rom))) {
                /* a house is no place of the Map */
                if ('area' in at || !at.room.palace) continue;
                const { id, palace } = at.room;
                const seen = 0x08 >> at.quarter;
                const game = new FakeGame({
                    module: 0x07,
                    indoors: true,
                    room: id,
                    quarters: seen,
                    rooms: { [id]: seen },
                    palace: palace.number,
                    x: x - 24,
                    y,
                });
                game.ram[BEING.kind] = kind;
                game.ram[BEING.state] = 9;
                game.ram[BEING.xLow] = (x - 8) & 0xff;
                game.ram[BEING.xHigh] = (x - 8) >> 8;
                game.ram[BEING.yLow] = (y - 8) & 0xff;
                game.ram[BEING.yHigh] = (y - 8) >> 8;
                /* off his screen, where only the save's word for the room tells; what hides wakes near him, on it */
                game.word(RAM.screenX, enemy.isDisguised ? Math.max(0, x - 128) : x + 64);
                game.word(RAM.screenY, Math.max(0, y - 112));
                const state = need(game.state(), 'no state');
                for (const { notes: key } of state.enemies ?? []) {
                    if (key === undefined) continue;
                    marked++;
                    const seenWhen = need(actors[key]?.seenWhen, key);
                    if (evaluate(seenWhen, state, createEvaluationContext(pack.catalogue, state)) !== 'met')
                        early.add(`${key} in ${id}`);
                }
            }
            expect([...early]).toEqual([]);
            expect(marked).toBeGreaterThan(500);
        },
        LONG_MS,
    );

    it('ALTTP-90: a dungeon has been seen once he has been in a room its ways in lead to', () => {
        const rom = realCartridge();
        const doors = ([0, DARK] as const).flatMap(world =>
            worldDoorsOf(new Machine(rom), areasOf(rom, world)),
        );
        for (const { name, number, firstRooms } of PALACES) {
            const rooms = doors.filter(d => d.into.palace === number).map(d => d.into.room);
            expect([...new Set(rooms)].sort((a, b) => a - b), name).toEqual([...firstRooms]);
        }
    });
});

describe.runIf(CARTRIDGE && SNAPSHOTS)('the colours of the beings of an area', () => {
    it('ALTTP-92: are those a recorded game had there', () => {
        const rom = realCartridge();
        let compared = 0;
        for (const { name, ram } of filesIn(need(SNAPSHOTS, 'no snapshots'))) {
            const area = ram[RAM.area] ?? 0;
            if (ram[RAM.indoors] !== 0 || area >= 0x80) continue;
            const machine = loadArea(rom, area);
            /* only in play: the game's end fades them */
            if (ram[RAM.module] !== 0x09) continue;
            /* one that has no colours of its own keeps those of the area before */
            if (machine.wram[RAM.beingColours + area] === 0) continue;
            /* the seven colours of each of six lists that go by the area, and not by what he holds */
            for (let list = 9; list < 15; list++) {
                const from = RAM.colours + (list * 16 + 1) * 2;
                expect([...machine.wram.subarray(from, from + 14)], `${name}, list ${list}`).toEqual([
                    ...ram.subarray(from, from + 14),
                ]);
            }
            compared++;
        }
        expect(compared).toBeGreaterThan(0);
    });
});

describe.runIf(CARTRIDGE && RUN)('the real game as it ran', () => {
    it(
        'ALTTP-85, ALTTP-86: each enemy is one the cartridge puts there, no more of them, and none with more health than it has',
        () => {
            const rom = realCartridge();
            const homes = homesOf(rom, new Machine(rom));
            const wrong: string[] = [];
            const kinds = new Set(ENEMIES.flatMap(e => e.kinds));
            const met = new Set<string>();
            /* what has an enemy's number and is none, or isn't to be seen */
            const others = new Map<number, number>();
            for (const { name, ram } of filesIn(need(RUN, 'no run'))) {
                const game = new FakeGame();
                game.ram.set(ram);
                const [area, room] = [ram[RAM.area], ram.readUInt16LE(RAM.room)];
                const isIndoors = ram[RAM.indoors] !== 0;
                const here = homes.filter(({ at }) =>
                    'area' in at
                        ? !isIndoors && at.area.index === area
                        : isIndoors && at.room.id === room,
                );
                for (let slot = 0; slot < 16; slot++) {
                    const byte = (offset: number) => ram[offset + slot] ?? 0;
                    const kind = byte(BEING.kind);
                    if (LIVING.has(byte(BEING.state)) && kinds.has(kind) && !isThere(kind, byte))
                        others.set(kind, (others.get(kind) ?? 0) + 1);
                }
                const near = (game.state()?.enemies ?? []).filter(e => e.notes !== undefined);
                for (const enemy of ENEMIES) {
                    const those = near.filter(e => e.notes === enemy.key);
                    if (those.length === 0) continue;
                    met.add(enemy.key);
                    const placed = here.filter(h => h.enemy === enemy).length;
                    if (those.length > placed)
                        wrong.push(`${name}: ${those.length} of ${enemy.key}, where there are ${placed}`);
                    const most = Math.max(0, ...enemy.health);
                    if (those.some(e => (e.health?.left ?? 0) > most))
                        wrong.push(`${name}: ${enemy.key} has more health than its kind`);
                }
            }
            expect(wrong).toEqual([]);
            /* a run that met nobody would have shown nothing */
            expect(met.size).toBeGreaterThan(0);
            /* the eyes of soldiers, in flight in many of them, and a Zol still under the floor */
            expect(others.get(0x41)).toBeGreaterThan(10);
            expect(others.get(0x8f)).toBeGreaterThan(0);
        },
        LONG_MS,
    );
});
