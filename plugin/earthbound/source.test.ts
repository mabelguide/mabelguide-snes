import fs from 'node:fs';
import { checkCatalogue, noLabelsContext, themeProblems, type GameState } from '@mabelguide/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { need } from '../console/need.js';
import { ALL_GROUPS, TRACKED } from './evidence.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';
import { source } from './source.js';

afterEach(() => {
    vi.useRealTimers();
});

const stateOf = (game: FakeGame): GameState => need(game.state(), 'no state');

describe('a sample', () => {
    it('EB-20: is nothing at all when any of it cannot be read', () => {
        const whole = new FakeGame();
        stateOf(whole);
        const first = whole.reads.length;
        expect(whole.look()).not.toBeNull();
        /* the clock, whoever is led, what is loaded, whether he fights, the save, the clock, five lists of who is
         * about him, and the clock */
        const about = [0xa62, 0xb8e, 0xbca, 0x2c9a, 0x2d12];
        expect(whole.reads.slice(first)).toEqual([
            2,
            0xa92,
            0x436e,
            0x9643,
            0x97f5,
            2,
            ...about,
            2,
        ]);
        for (const failing of Array.from({ length: 11 }, (_, i) => i)) {
            const game = new FakeGame();
            game.look();
            game.tick(60);
            game.failing = game.reads.length + failing;
            expect(game.look(), `read ${failing}`).toBeNull();
            game.failing = -1;
            expect(stateOf(game)).toMatchObject({ locationId: 'place-8' });
        }
    });

    it('EB-20: is nothing at all when the fighters of a fight cannot be read', () => {
        const game = new FakeGame();
        stateOf(game);
        game.fighting(true);
        const first = game.reads.length;
        expect(game.look()?.locationId).toBe('place-8');
        expect(game.reads.slice(first)).toEqual([2, 0xa92, 0x436e, 0x9643, 0x97f5, 2, 0x9f8a, 2]);
        game.failing = game.reads.length + 6;
        expect(game.look()).toBeNull();
    });

    it('EB-20: keeps nothing of a look the game moved on under', () => {
        const game = new FakeGame();
        stateOf(game);
        game.isRunning = true;
        expect(game.look()).toBeNull();
        game.isRunning = false;
        expect(game.look()?.locationId).toBe('place-8');
    });

    it('EB-21: says nothing of what no run has proved', () => {
        expect(new FakeGame(new Set()).state()).toBeNull();
        const place = stateOf(new FakeGame(new Set(['place'])));
        expect(place).toMatchObject({ locationId: 'place-8', position: null, counters: {} });
        expect(place.inventory).toBeUndefined();
        expect(place.flagSets).toEqual({});
        /* what they carry in all is known only when every part of it is */
        for (const group of ['party', 'things', 'stored'] as const) {
            const most = new Set([...ALL_GROUPS].filter(g => g !== group));
            expect(stateOf(new FakeGame(most)).inventory, group).toBeUndefined();
        }
    });

    it('EB-21: what ships is what README names a run for', () => {
        const readme = fs.readFileSync(new URL('README.md', import.meta.url), 'utf8');
        const proved = readme.slice(readme.indexOf('### What the runs proved'));
        expect(proved).toMatch(/^### What the runs proved/);
        const named = [...proved.matchAll(/^\| `(\w+)`/gm)].map(([, group]) => group);
        expect(new Set(named)).toEqual(TRACKED);
        const heldAt = 1_700_000_000_000;
        vi.useFakeTimers({ now: heldAt, toFake: ['Date'] });
        const game = new FakeGame();
        const session = need(source.createSession(game.memory), 'no session');
        session.poll();
        game.tick(60);
        expect(session.poll()).toEqual(game.state());
        expect(session.poll()?.provenance.asOf).toBe(heldAt);
    });
});

describe('where he is', () => {
    it.each([
        [0, 0],
        [1, 45],
        [2, 90],
        [5, 225],
        /* he faces no way at all: up */
        [8, 0],
    ])(
        'EB-22: on his spot, facing %i as %i degrees, in the room by its sector',
        (way, headingDeg) => {
            const game = new FakeGame();
            game.at(1000, 2000, way);
            /* 256 pixels across and 128 down, 32 to a row */
            expect(stateOf(game).position).toEqual({
                x: 1000,
                y: 0,
                z: -2000,
                headingDeg,
                roomId: 15 * 32 + 3,
            });
        },
    );

    it('EB-23: while the game goes from one place to another, what was last so stands', () => {
        const game = new FakeGame();
        stateOf(game);
        /* he is set down first, and the tiles and colours follow */
        game.at(7000, 9000);
        expect(game.look()?.position?.x).toBe(1000);
        game.tick(20);
        game.paint(10, 0);
        expect(game.look()?.locationId).toBe('place-8');
        game.tick(5);
        game.paint(10, 1);
        expect(game.look()?.locationId).toBe('place-8');
        game.tick(39);
        expect(game.look()?.locationId).toBe('place-8');
        game.tick(1);
        expect(game.look()).toMatchObject({ locationId: 'place-81', position: { x: 7000 } });
    });

    it('EB-23: walking on from one sector to the next is no change of place', () => {
        const game = new FakeGame();
        stateOf(game);
        game.at(1030, 2050);
        expect(game.look()?.position).toMatchObject({ x: 1030, z: -2050 });
    });

    it('EB-24: a fight keeps the place, and what it changes is told', () => {
        const game = new FakeGame();
        stateOf(game);
        game.word(0x9643, 1);
        game.paint(31, 7);
        game.at(0, 0);
        game.person(1, { level: 5, hp: 12, maxHp: 50, pp: 9, maxPp: 12 });
        expect(game.look()).toMatchObject({
            locationId: 'place-8',
            position: { x: 1000 },
            counters: { person1_hp: 12 },
        });
        /* and where one was never told before it, none is made up */
        const early = new FakeGame();
        early.word(0x9643, 1);
        expect(early.state()).toBeNull();
    });

    it('EB-24: the moment after a fight, when the place is loaded again, is no way out of play', () => {
        const game = new FakeGame();
        stateOf(game);
        game.paint(0xffff, 0xffff);
        game.tick(30);
        expect(game.look()).toMatchObject({ phase: 'in_stage', locationId: 'place-8' });
        /* and where he goes from there, he is */
        game.goTo(10, 1, 7000, 9000);
        game.tick(30);
        expect(game.look()?.locationId).toBe('place-8');
        game.tick(40);
        expect(game.look()?.locationId).toBe('place-81');
        /* with nothing told before it, nothing is made up */
        const early = new FakeGame();
        early.paint(0xffff, 0xffff);
        expect(early.state()).toBeNull();
    });

    it('EB-26: the list of saves, which has each of them in memory by turns, is no play', () => {
        const game = new FakeGame();
        game.ledBy(0xffff);
        /* the last of the list, with his spot, and nothing loaded */
        game.goTo(0, 0, 7320, 6004);
        expect(stateOf(game)).toMatchObject({ phase: 'title', locationId: 'menus' });
        game.ledBy(2);
        expect(stateOf(game)).toMatchObject({ phase: 'in_stage', locationId: 'place-0' });
        game.ledBy(0xffff);
        expect(game.look()).toMatchObject({ phase: 'title', locationId: 'menus' });
    });

    it('EB-25: at the title nothing is said of a save', () => {
        for (const spoil of [
            (g: FakeGame) => g.party(),
            (g: FakeGame) => g.party(9),
            (g: FakeGame) => g.person(1, { level: 0, hp: 0, maxHp: 0, pp: 0, maxPp: 0 }),
            (g: FakeGame) => g.person(1, { level: 100, hp: 1, maxHp: 1, pp: 0, maxPp: 0 }),
            (g: FakeGame) => g.ledBy(0xffff),
            (g: FakeGame) => g.paint(32, 0),
            (g: FakeGame) => g.at(9000, 0),
        ]) {
            const game = new FakeGame();
            game.mark(182);
            stateOf(game);
            spoil(game);
            const title = need(game.look(), 'no state');
            expect(title).toMatchObject({ phase: 'title', locationId: 'menus', position: null });
            expect([title.inventory, title.counters, title.flagSets]).toEqual([
                undefined,
                undefined,
                undefined,
            ]);
            expect(pack.ui?.statusStrip?.(title)).toBeNull();
        }
    });
});

describe('what he has', () => {
    const together = (): FakeGame => {
        const game = new FakeGame();
        game.party(1, 9, 3);
        game.person(1, {
            level: 12,
            hp: 87,
            maxHp: 104,
            pp: 31,
            maxPp: 42,
            things: [88, 17, 88, 74],
            worn: [2, 0, 0, 4],
        });
        game.person(2, { level: 50, hp: 9, maxHp: 9, pp: 9, maxPp: 9, things: [100] });
        game.person(3, { level: 9, hp: 50, maxHp: 58, pp: 0, maxPp: 0, things: [36], worn: [1] });
        game.amount(0x99ce + 6, 70_123);
        game.amount(0x9831, 70_000);
        game.amount(0x9835, 2875);
        game.ram.set([103, 0, 5], 0x984b);
        return game;
    };

    it('EB-30: is of whoever walks with him, HP and PP as the meters show them', () => {
        const { counters, inventory } = stateOf(together());
        expect(counters).toEqual({
            money: 70_000,
            bank: 2875,
            leader: 1,
            person1_level: 12,
            person1_experience: 70_123,
            person1_carried: 4,
            person1_hp: 87,
            person1_maxHp: 104,
            person1_pp: 31,
            person1_maxPp: 42,
            person1_weapon: 17,
            person1_other: 74,
            person3_level: 9,
            person3_experience: 0,
            person3_carried: 1,
            person3_hp: 50,
            person3_maxHp: 58,
            person3_pp: 0,
            person3_maxPp: 0,
            person3_weapon: 36,
            storedCount: 2,
            presentsOpened: 0,
            photographsTaken: 0,
        });
        expect(inventory).toEqual([88, 17, 74, 36, 103, 5].map(thing => `thing_${thing}`));
    });

    it('EB-30: every held thing has its place on a page: the app lists the rest as Gear', () => {
        const drawn = new Set(
            pack.catalogue.inventoryLayouts.flatMap(layout =>
                layout.kind === 'slotGrid'
                    ? layout.slots.flatMap(slot =>
                          typeof slot === 'object' && 'id' in slot ? [slot.id] : [],
                      )
                    : [],
            ),
        );
        expect(pack.catalogue.items.filter(({ id }) => !drawn.has(id))).toEqual([]);
    });

    it('EB-33: whoever walks first is the one led', () => {
        const game = together();
        game.party(3, 1);
        expect(stateOf(game).counters).toMatchObject({ leader: 3 });
        expect(
            pack.ui?.statusStrip?.(stateOf(game), noLabelsContext(pack.catalogue)),
        ).toMatchObject({
            detail: 'Jeff 50/58 HP',
        });
    });

    it('EB-31: things are told by who carries them, and none of who isn’t with him', () => {
        const { flagSets = {} } = stateOf(together());
        const held = (set: string): number[] =>
            need(flagSets[set], set).flatMap((byte, i) =>
                [0, 1, 2, 3, 4, 5, 6, 7].filter(b => (byte >> b) & 1).map(b => i * 8 + b),
            );
        expect(held('things1')).toEqual([17, 74, 88]);
        expect(held('things2')).toEqual([]);
        expect(held('things3')).toEqual([36]);
        expect(held('things4')).toEqual([]);
        expect(held('stored')).toEqual([5, 103]);
    });

    it('EB-32: the story’s marks are the save’s own', () => {
        const game = new FakeGame();
        game.mark(1, 182, 1024);
        const story = need(stateOf(game).flagSets?.story, 'no marks');
        expect(story).toHaveLength(128);
        expect([story[0], story[22], story[127]]).toEqual([1, 32, 128]);
    });
});

describe('the pack', () => {
    it('EB-33: is whole, and says where he is and how he is', () => {
        expect(checkCatalogue(pack.catalogue)).toEqual([]);
        expect(themeProblems(need(pack.theme, 'no theme'))).toEqual([]);
        const game = new FakeGame();
        const strip = (state: GameState) =>
            pack.ui?.statusStrip?.(state, {
                ...noLabelsContext(pack.catalogue),
                locationName: id => (id === 'place-8' ? 'Onett' : undefined),
            });
        expect(strip(stateOf(game))).toEqual({
            label: 'Onett',
            detail: 'Ness 40/50 HP',
            detailShort: '40/50 HP',
            tone: 'normal',
        });
        game.person(1, { level: 5, hp: 12, maxHp: 50, pp: 9, maxPp: 12 });
        expect(strip(stateOf(game))).toMatchObject({ tone: 'warning' });
        game.goTo(10, 1, 7000, 9000);
        expect(strip(stateOf(game))).toMatchObject({ label: 'Maps not built yet' });
        expect(pack.describeState?.(stateOf(game))).toContain('$0 on hand');
    });
});
