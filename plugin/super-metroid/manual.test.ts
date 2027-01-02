import { createEvaluationContext, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { exploredBit } from './addresses.js';
import { BOSSES, metBoss, saidInRoom } from './foes.js';
import { ABILITIES, BEAMS, ITEMS, SUITS } from './items.js';
import { namesItem } from './lists.fixtures.js';
import { MANUAL, REFERENCE } from './manual.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const isMet = (condition: Condition | undefined, state: GameState) =>
    !condition ||
    evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
const section = (id: string) =>
    need(
        REFERENCE.find(r => r.id === id),
        `no ${id}`,
    );
const named = (id: string, options: FakeGameOptions = {}): string[] => {
    const state = need(new FakeGame(options).state(), 'no state');
    return section(id)
        .entries.filter(e => isMet(e.done ?? e.revealWhen, state))
        .map(e => e.id);
};

/* once she wears it, or as a change to the shot she fires anyway */
const WORKS_BY_ITSELF = [
    'about-varia-suit',
    'about-gravity-suit',
    'about-ice-beam',
    'about-wave-beam',
    'about-spazer',
    'about-plasma-beam',
];

describe('the manual', () => {
    it('SMETROID-33: has a page for each of its parts', () => {
        expect(MANUAL.sections.map(s => s.title)).toEqual([
            'Story',
            'Who is who',
            'Controls',
            'On screen',
            'How to play',
            'Doors',
            'Moves',
            'Items',
            'Beams',
            'Enemies',
        ]);
    });

    it('SMETROID-33: says what each thing she can find is for, once', () => {
        const about = ['worn', 'beams'].flatMap(id => section(id).entries.map(e => e.item));
        expect([...about].sort()).toEqual(ITEMS.map(i => i.id).sort());
        expect(named('worn')).toEqual([]);
        expect(named('worn', { words: { 0x9a4: 0x0005 } })).toEqual([
            'about-varia-suit',
            'about-morph-ball',
        ]);
    });

    it('SMETROID-33: each thing she can find says what it does and where it lies', () => {
        const about = ['worn', 'beams'].flatMap(id => section(id).entries);
        expect(about).toHaveLength(ITEMS.length);
        expect(about.filter(e => !e.summary || !e.where).map(e => e.id)).toEqual([]);
    });

    it('SMETROID-33: four of the rules and all that came before are told from the start', () => {
        expect(named('how-to-play')).toEqual(['energy', 'saving', 'hidden', 'wearing']);
        expect(named('backstory')).toEqual(['metroids', 'hatchling', 'call']);
        const told = ['how-to-play', 'backstory'].flatMap(id => section(id).entries);
        expect(told.filter(e => !e.summary).map(e => e.id)).toEqual([]);
    });

    it('SMETROID-38: each thing she can find opens its own place on the Map', () => {
        const at = ['worn', 'beams'].flatMap(id => section(id).entries.map(e => e.pinId));
        expect(at.filter(pin => pin === undefined)).toEqual([]);
        expect(new Set(at).size).toBe(ITEMS.length);
    });

    it('SMETROID-34: a boss is told of once she has stood in its room, or has beaten it', () => {
        const namedBosses = (options: FakeGameOptions = {}): string[] => {
            const state = need(new FakeGame(options).state(), 'no state');
            return BOSSES.filter(boss => isMet(metBoss(boss), state)).map(b => b.id);
        };
        expect(namedBosses()).toEqual([]);
        expect(namedBosses({ room: 0x9804, at: [25, 6] })).toEqual(['bomb-torizo']);
        /* the square of the ghost's room, on the map of the area she is in */
        const { index, mask } = exploredBit(19, 19);
        expect(namedBosses({ area: 3, room: 0xcc6f, bytes: { [0x7f7 + index]: mask } })).toEqual([
            'phantoon',
        ]);
        /* each area's own bits, whatever else is known */
        const beaten: ReadonlyArray<readonly [number, number, string]> = [
            [0, 4, 'bomb-torizo'],
            [1, 2, 'spore-spawn'],
            [1, 1, 'kraid'],
            [2, 2, 'crocomire'],
            [3, 1, 'phantoon'],
            [4, 2, 'botwoon'],
            [4, 1, 'draygon'],
            [2, 4, 'golden-torizo'],
            [2, 1, 'ridley'],
            [5, 2, 'mother-brain'],
        ];
        for (const [area, bit, id] of beaten)
            expect(namedBosses({ bytes: { [0xd828 + area]: bit } }), id).toEqual([id]);
        expect(beaten).toHaveLength(BOSSES.length);
    });

    it('SMETROID-40: a boss’s mark leaves the rest to its page, and says on the station that nobody wins', () => {
        const rooms = [
            0x9804, 0x9dc7, 0xa59f, 0xa98d, 0xcd13, 0xd95e, 0xda60, 0xb283, 0xb32e, 0xdd58,
        ];
        expect(BOSSES.map(b => b.room.id)).toEqual(rooms);
        /* its card shows the page beside this, so what both said would be there twice */
        expect(rooms.flatMap(room => saidInRoom(room) ?? [])).toEqual([]);
        expect(saidInRoom(0xe0b5)).toMatch(/Nobody wins/);
    });

    it('SMETROID-54: whom the game can show is drawn beside their name', () => {
        const drawn = section('who').entries.filter(e => e.icon);
        expect(section('who').entries.filter(e => !e.icon).map(e => e.id)).toEqual([
            'who-samus',
            'who-scientists',
            'who-guards',
        ]);
        expect(drawn.length).toBeGreaterThan(0);
    });

    it('SMETROID-35: the story goes no further than she has', () => {
        const events = (...all: number[]) => {
            const bytes: Record<number, number> = {};
            for (const e of all) bytes[0xd820 + (e >> 3)] = (bytes[0xd820 + (e >> 3)] ?? 0) | (1 << (e & 7));
            return { bytes };
        };
        expect(named('so-far', { area: 6 })).toEqual([]);
        expect(named('so-far')).toEqual(['taken']);
        expect(named('so-far', events(0))).toEqual(['taken', 'awake']);
        expect(named('so-far', events(0, 0x0b))).toEqual(['taken', 'awake', 'tube']);
        expect(named('so-far', events(0, 0x0a, 0x0b))).toEqual(['taken', 'awake', 'tube', 'four']);
        expect(named('so-far', events(0, 0x0a, 0x0b, 0x0e))).toHaveLength(
            section('so-far').entries.length,
        );
    });

    it('SMETROID-42: nobody is told of before the game has shown them', () => {
        const start = ['who-samus', 'who-hatchling', 'who-chozo'];
        const landed = ['who-scientists', 'who-pirates', 'who-leader'];
        /* on the station: as she comes in, where they lie, and where he waits */
        expect(named('who', { area: 6, room: 0xdf45, at: [12, 13] })).toEqual(start);
        expect(named('who', { area: 6, room: 0xe021, at: [16, 16] })).toEqual([...start, 'who-scientists']);
        expect(named('who', { area: 6, room: 0xe0b5, at: [20, 16] })).toEqual([
            ...start,
            'who-scientists',
            'who-leader',
        ]);
        /* and still on the way back, though the game marks no map in that room */
        const back = { area: 6, room: 0xe06b, at: [18, 16], bytes: { [0xd82e]: 1 } } as const;
        expect(named('who', back)).toContain('who-leader');
        expect(named('who')).toEqual([...start, ...landed]);
        const met: ReadonlyArray<readonly [area: number, room: number, at: [number, number], id: string]> = [
            [1, 0x9ad9, [11, 11], 'climbers'],
            [1, 0x9cb3, [10, 12], 'runner'],
            [0, 0xa66a, [17, 9], 'guards'],
            [5, 0xdd58, [14, 18], 'brain'],
        ];
        for (const [area, , at, id] of met) {
            /* the square alone, from another room of the area */
            const { index, mask } = exploredBit(...at);
            const bytes = { [0x7f7 + index]: mask };
            expect(named('who', { area, room: 0x91f8, bytes }), id).toEqual([...start, ...landed, `who-${id}`]);
        }
        /* one of the four beaten is one of them met */
        expect(named('who', { bytes: { [0xd829]: 1 } })).toContain('who-guards');
        expect(named('who', { bytes: { [0xd829]: 1 } })).not.toContain('who-saved');
        /* and on the way out, all of them */
        expect(named('who', { bytes: { [0xd821]: 0x40 } })).toEqual(
            section('who').entries.map(e => e.id).filter(id => id !== 'who-guards'),
        );
    });

    it('SMETROID-35, SMETROID-42: no entry names a thing she hasn’t got', () => {
        const everything = Object.fromEntries([
            ...Array.from({ length: 0x100 }, (_, i) => [0xd820 + i, 0xff] as const),
            ...Array.from({ length: 0x100 }, (_, i) => [0x7f7 + i, 0xff] as const),
            /* and every other area walked through */
            ...Array.from({ length: 0x700 }, (_, i) => [0xcd52 + i, 0xff] as const),
        ]);
        const entries = REFERENCE.flatMap(r => r.entries);
        const opened = new Set<string>();
        const isBeam = (id: string) => BEAMS.some(b => b.id === id);
        const all = [...SUITS, ...ABILITIES, ...BEAMS];
        const named = all.flatMap(({ id, label, bit }) => {
            const words = {
                0x9a4: 0xf32f & (isBeam(id) ? 0xffff : ~bit),
                0x9a8: 0x100f & (isBeam(id) ? ~bit : 0xffff),
                0x9d0: 10,
            };
            const state = need(new FakeGame({ bytes: everything, words }).state(), 'no state');
            /* all but that one */
            expect(all.filter(i => !isMet({ has: i.id }, state)).map(i => i.id)).toEqual([id]);
            const open = entries.filter(e => isMet(e.done ?? e.revealWhen, state));
            for (const { id: entry } of open) opened.add(entry);
            return open
                .filter(e => namesItem(JSON.stringify(e), label))
                .map(e => `${e.id}: ${label}`);
        });
        expect(named).toEqual([]);
        /* one that never opened was never read */
        expect(entries.map(e => e.id).filter(id => !opened.has(id))).toEqual([]);
    });

    it('SMETROID-48: every button of the pad is told of, and each move and thing says which it takes', () => {
        const rows = section('controls').entries.flatMap(e => e.rows ?? []);
        const told = new Set(rows.flatMap(r => r.label.split(', ')));
        const pad = ['Up', 'Down', 'Left', 'Right', 'A', 'B', 'X', 'Y', 'L', 'R', 'Start', 'Select'];
        expect([...told].sort()).toEqual([...pad].sort());
        /* the drawn pad lights what the row names, and nothing else */
        expect(section('controls').pad).toBe('snes');
        const ways = ['Up', 'Down', 'Left', 'Right'];
        const lit = (name: string) => (ways.includes(name) ? 'dpad' : name.length === 1 ? name : name.toLowerCase());
        expect(rows.map(r => r.buttons)).toEqual(
            rows.map(r => [...new Set(r.label.split(', ').map(lit))]),
        );
        expect(need(section('controls').intro, 'no intro')).toContain('option screen can change them');
        for (const id of ['tricks', 'worn', 'beams'])
            expect(section(id).intro, id).toContain('option screen can change them');
        const without = ['tricks', 'worn', 'beams'].flatMap(id =>
            section(id)
                .entries.filter(e => !e.rows?.some(r => r.label === 'Buttons'))
                .map(e => e.id),
        );
        expect(without).toEqual(WORKS_BY_ITSELF);
    });

    it('SMETROID-35: a move is told of once she can make it', () => {
        expect(named('tricks')).toEqual(['wall-jump']);
        const held = { 0x9a4: 0x3000, 0x9a8: 0x1000, 0x9d0: 10 };
        const all = section('tricks').entries.map(e => e.id);
        expect(named('tricks', { words: held })).toEqual(all.filter(id => id !== 'beam-bombs'));
        /* any beam that changes a charged shot opens the last of them */
        for (const beam of [1, 2, 4, 8])
            expect(named('tricks', { words: { ...held, 0x9a8: 0x1000 | beam } })).toEqual(all);
    });
});
