import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { PLACED } from './addresses.js';
import { BEHAVES, BLOCK_PX, blockAt, doorsAt, doorsNamed, SCREEN_BLOCKS } from './blocks.js';
import { CAVE, fakeCartridge, FIRST, STATION } from './cartridge.fixtures.js';
import { ITEMS } from './items.js';
import { namesItem } from './lists.fixtures.js';
import { Rom } from './rom.js';
import { findRooms, placedIn, readLevel, type Room } from './rooms.js';
import { STEPS, WALKTHROUGH } from './walkthrough.js';
import { WANTS } from './wants.js';

const ROM = process.env.SUPER_METROID_ROM;

/* she has all she needs by the time she is sent there, or needs nothing */
const ASKS_NOTHING = ['station', 'lift', 'ball', 'varia', 'gravity', 'space', 'screw', 'home'];
/* the step's own words say it */
const SAYS_IT: ReadonlyArray<readonly [step: string, words: RegExp]> = [
    ['missiles', /as a ball/],
    ['tube', /Lay a power bomb/],
    ['gold', /super missile/],
    ['cold', /only be killed frozen/],
    ['metroids', /Freeze one.*super missile or five missiles/],
];

describe('what a step asks for', () => {
    it('SMETROID-39: every step says what she’ll want, but those that ask for nothing', () => {
        const without = STEPS.map(s => s.id).filter(id => WANTS[id] === undefined);
        expect([...without].sort()).toEqual([...ASKS_NOTHING, ...SAYS_IT.map(([id]) => id)].sort());
        for (const [id, words] of SAYS_IT) expect(STEPS.find(s => s.id === id)?.text).toMatch(words);
        expect(Object.keys(WANTS).filter(id => !STEPS.some(s => s.id === id))).toEqual([]);
        for (const { id, text } of WALKTHROUGH.chapters.flatMap(c => c.steps)) {
            const want = WANTS[id];
            /* help, not a wall: many get there another way */
            expect([id, text.endsWith(`You’ll want ${want}.`)]).toEqual([id, want !== undefined]);
        }
    });

    it('SMETROID-39: no step names a thing that a later one is for', () => {
        const steps = WALKTHROUGH.chapters.flatMap(c => c.steps);
        const givenAt = new Map(ITEMS.map(({ label }) => [label, steps.findIndex(s => s.title.endsWith(label))]));
        /* those with a step of their own, or this would look at nothing */
        expect([...givenAt.values()].filter(at => at >= 0).length).toBeGreaterThan(10);
        const early = steps.flatMap(({ id, title, text }, at) =>
            [...givenAt].flatMap(([label, given]) =>
                given > at && namesItem(`${title} ${text}`, label) ? [`${id}: ${label}`] : [],
            ),
        );
        expect(early).toEqual([]);
    });
});

/* the coloured doors on a step's way, each from the room before to the room behind, and what the step's words say of it */
const [RED, GREEN, YELLOW, EYE] = [PLACED.redDoor, PLACED.greenDoor, PLACED.yellowDoor, 0];
const SAYS = new Map([
    [RED, /missiles/],
    [GREEN, /super missile/],
    [YELLOW, /power bomb/],
    [EYE, /missiles/],
]);
const DOORS: ReadonlyArray<readonly [step: string, from: number, to: number, colour: number]> = [
    ['bombs', 0x9879, 0x9804, RED],
    ['charge', 0x9ad9, 0x9cb3, RED],
    ['plant', 0x9d19, 0x9d9c, RED],
    ['boots', 0x9d19, 0x9e52, GREEN],
    ['boots', 0x9fba, 0xa253, GREEN],
    ['boots', 0xa7de, 0xaa41, RED],
    ['giant', 0xa56b, 0xa59f, EYE],
    ['speed', 0xa7b3, 0xa788, RED],
    ['speed', 0xa788, 0xafa3, GREEN],
    ['speed', 0xacb3, 0xb07a, GREEN],
    ['speed', 0xacf0, 0xad1b, RED],
    ['ice', 0xa7de, 0xa815, GREEN],
    ['power-bombs', 0xa322, 0xa3ae, GREEN],
    ['big-red', 0xa923, 0xa98d, GREEN],
    ['wave', 0xad5e, 0xadad, RED],
    ['wave', 0xadad, 0xadde, RED],
    ['ghost', 0x91f8, 0x95d4, GREEN],
    ['ghost', 0x948c, 0x95ff, YELLOW],
    ['ghost', 0x93fe, 0xca08, GREEN],
    ['snake', 0xd1a3, 0xd5a7, GREEN],
    ['sea', 0xd72a, 0xd78f, GREEN],
    ['sea', 0xd78f, 0xda60, EYE],
    ['acid', 0xae74, 0xaf14, YELLOW],
    ['thief', 0xb585, 0xb5d5, YELLOW],
    ['thief', 0xb5d5, 0xb62b, GREEN],
    ['thief', 0xb37a, 0xb32e, EYE],
    ['statues', 0x99bd, 0xa5ed, RED],
    ['brain', 0xdcff, 0xddc4, RED],
    ['brain', 0xddc4, 0xddf3, EYE],
    ['brain', 0xddf3, 0xdd58, RED],
];
/* a door's shutter stands a block or two from the way through it, on the same screen's edge */
const NEAR_PX = 80;
const WAYS_BYTES = 24;
const colourOf = (id: number): number | undefined =>
    id === PLACED.eyeDoorLeft || id === PLACED.eyeDoorRight
        ? EYE
        : [RED, GREEN, YELLOW].find(first => id >= first && id < first + WAYS_BYTES);

/** How many shutters of a colour stand before a room's way to another. */
function shutters(rom: Rom, room: Room, { to, colour }: { to: number; colour: number }): number {
    const ways = doorsAt(readLevel(rom, room.state.level), room.width * SCREEN_BLOCKS).filter(
        w => room.doors[w.number]?.to === to,
    );
    return placedIn(rom, room.state).filter(
        p => colourOf(p.id) === colour && ways.some(w => Math.hypot(w.x - p.x * BLOCK_PX, w.y - p.y * BLOCK_PX) < NEAR_PX),
    ).length;
}
const roomIn = (rooms: readonly Room[], id: number): Room => need(rooms.find(r => r.id === id), `no room ${id}`);

it('SMETROID-39: a door is found by its colour and where it leads, in made-up rooms', () => {
    const rom = new Rom(fakeCartridge());
    const rooms = findRooms(rom, doorsNamed);
    const first = roomIn(rooms, FIRST);
    expect(shutters(rom, first, { to: CAVE, colour: RED })).toBe(1);
    expect(shutters(rom, first, { to: CAVE, colour: GREEN })).toBe(0);
    expect(shutters(rom, first, { to: STATION, colour: RED })).toBe(0);
    expect(shutters(rom, roomIn(rooms, CAVE), { to: FIRST, colour: RED })).toBe(0);
});

it.runIf(ROM)('SMETROID-39: the doors a step speaks of are on its way, in the cartridge', () => {
    const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
    const rooms = findRooms(rom, doorsNamed);
    for (const [step, from, to, colour] of DOORS) {
        const shut = shutters(rom, roomIn(rooms, from), { to, colour });
        expect([step, from.toString(16), shut]).toEqual([step, from.toString(16), 1]);
        expect(WANTS[step]).toMatch(need(SAYS.get(colour), 'no such colour'));
    }
});

it.runIf(ROM)('SMETROID-39: the way to the Wave Beam has spikes below and hooks above, as its step says', () => {
    const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
    const room = roomIn(findRooms(rom, doorsNamed), 0xadad);
    const level = readLevel(rom, room.state.level);
    const across = room.width * SCREEN_BLOCKS;
    const columnsOf = (behaves: number) =>
        new Set(Array.from(level.blocks, (_, i) => i).filter(i => blockAt(level, across, i).behaves === behaves).map(i => i % across));
    const spikes = columnsOf(BEHAVES.spike);
    const hooks = [...columnsOf(BEHAVES.grapple)];
    expect(hooks.length).toBeGreaterThan(10);
    expect(hooks.filter(column => spikes.has(column)).length).toBeGreaterThan(5);
    const { text } = need(STEPS.find(s => s.id === 'wave'), 'no such step');
    expect(text).toContain('swing over the spikes');
    expect(text).not.toMatch(/lava|acid|water/);
});
