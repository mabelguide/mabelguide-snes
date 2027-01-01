import { createEvaluationContext, evaluate, type Condition, type GameState } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES, findBoss, metBoss } from './bosses.js';
import { ALL_GROUPS, type EvidenceGroup } from './evidence.js';
import { FIGHTS } from './fights.js';
import { FOES, foeName, isFoe, isMet } from './foes.js';
import { pack } from './pack.js';
import { TAKEN_BACK } from './guide.js';
import { FakeGame } from './running.fixtures.js';
import { moments, stateWith } from './story.fixtures.js';

/* Who is about him, from a game made up: what the real one has is held in cartridge.test.ts and recorded.test.ts. */

const SNAKE = 55;
const DOG = 121;
const BUTTERFLY = 225;
const ANT = 37;
const WILD = 0x8000;

const stateOf = (game: FakeGame): GameState => need(game.state(), 'no state');
const knows = (state: GameState, condition: Condition): boolean =>
    evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
const foe = (number: number) =>
    need(
        FOES.find(f => f.numbers.includes(number)),
        `no enemy ${number}`,
    );

describe('who is about him', () => {
    it('EB-50: is marked where it stands, by name, with its own card', () => {
        const game = new FakeGame();
        game.figure(3, { x: 1040, y: 1950, person: WILD | 7, foe: SNAKE });
        expect(stateOf(game).enemies).toEqual([
            { id: 'foe-3', label: 'Coil Snake', notes: 'coil_snake', x: 1040, y: 0, z: -1950 },
        ]);
    });

    it('EB-50: is marked only once it is on the screen with him', () => {
        const marksAt = (x: number, y: number) => {
            const game = new FakeGame();
            game.figure(0, { x, y, person: WILD | 7, foe: SNAKE });
            return stateOf(game).enemies?.length ?? 0;
        };
        expect([marksAt(1128, 2000), marksAt(872, 2000)]).toEqual([1, 1]);
        expect([marksAt(1129, 2000), marksAt(871, 2000)]).toEqual([0, 0]);
        expect([marksAt(1000, 2112), marksAt(1000, 1888)]).toEqual([1, 1]);
        expect([marksAt(1000, 2113), marksAt(1000, 1887)]).toEqual([0, 0]);
    });

    it('EB-50: isn’t one that is gone, a person, or somebody of his own side', () => {
        const game = new FakeGame();
        const near = { x: 1000, y: 1980 };
        game.figure(0, { ...near, person: WILD | 7, foe: SNAKE, doing: 0xffff });
        game.figure(1, { ...near, person: 500, foe: SNAKE });
        game.figure(2, { ...near, person: 0xffff, foe: SNAKE });
        game.figure(3, { ...near, person: WILD | 7 });
        game.figure(23, { ...near, person: WILD | 7, foe: SNAKE });
        const state = stateOf(game);
        expect(state.position).not.toBeNull();
        expect(state.enemies).toBeUndefined();
        game.figure(22, { ...near, person: WILD | 7, foe: SNAKE });
        expect(stateOf(game).enemies).toHaveLength(1);
    });

    it('EB-51: a butterfly is no enemy', () => {
        const game = new FakeGame();
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: BUTTERFLY });
        expect(stateOf(game)).toMatchObject({ npcs: [{ label: 'Magic Butterfly' }] });
        expect(stateOf(game).enemies).toBeUndefined();
    });

    it('EB-52: who will fight him is marked where he stands, and is a boss if the story has him be one', () => {
        const game = new FakeGame();
        game.figure(0, { x: 1000, y: 1980, person: 209 });
        /* one in a box looks like a present, and is told by nothing; one with a mark on the map is met */
        game.figure(1, { x: 1000, y: 1980, person: 680 });
        game.figure(2, { x: 1000, y: 1980, person: 142 });
        const state = stateOf(game);
        expect(state.enemies).toEqual([
            { id: 'foe-0', label: 'Titanic Ant', notes: 'titanic_ant', boss: true, x: 1000, y: 0, z: -1980 },
        ]);
        expect(knows(state, metBoss(need(findBoss(ANT), 'no boss')))).toBe(true);
        expect(knows(state, isMet(foe(139)))).toBe(false);
        expect(knows(state, isMet(foe(64)))).toBe(true);
    });

    it('EB-54: says nothing of them while he goes from one place to another', () => {
        const game = new FakeGame();
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE });
        expect(stateOf(game).enemies).toHaveLength(1);
        game.paint(0xffff, 0xffff);
        const between = need(game.look(), 'no look');
        expect(between.locationId).toBe('place-8');
        expect(between.enemies).toBeUndefined();
        game.goTo(10, 1, 1000, 2000);
        const settling = need(game.look(), 'no look');
        expect(settling.locationId).toBe('place-8');
        expect(settling.enemies).toBeUndefined();
    });
});

describe('a fight', () => {
    const inFight = (): FakeGame => {
        const game = new FakeGame();
        stateOf(game);
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: DOG });
        game.fighting(true);
        game.fighter(0, { foe: 1, left: 40, full: 50, side: 0 });
        game.fighter(8, { foe: SNAKE, left: 11, full: 18 });
        game.fighter(9, { foe: DOG, left: 21, full: 21 });
        return game;
    };

    it('EB-53: has each enemy of it before him with the HP it has left, and not who walks about', () => {
        expect(stateOf(inFight()).enemies).toEqual([
            {
                id: 'fighter-8',
                label: 'Coil Snake',
                notes: 'coil_snake',
                x: 988,
                y: 0,
                z: -1968,
                health: { left: 11, full: 18 },
            },
            {
                id: 'fighter-9',
                label: 'Runaway Dog',
                notes: 'runaway_dog',
                x: 1012,
                y: 0,
                z: -1968,
                health: { left: 21, full: 21 },
            },
        ]);
    });

    it('EB-53: stays the same enemy as it goes over to the second half of its tricks', () => {
        const game = new FakeGame();
        stateOf(game);
        game.fighting(true);
        game.fighter(8, { foe: ANT, left: 235, full: 235 });
        const [before] = need(stateOf(game).enemies, 'nobody');
        game.fighter(8, { foe: 176, left: 180, full: 235 });
        const [after] = need(stateOf(game).enemies, 'gone in the midst of the fight');
        expect(before).toMatchObject({ id: 'fighter-8', label: 'Titanic Ant', notes: 'titanic_ant', boss: true });
        expect(after).toEqual({ ...before, health: { left: 180, full: 235 } });
        /* and met under either number */
        const other = new FakeGame();
        stateOf(other);
        other.fighting(true);
        other.fighter(8, { foe: 176, left: 180, full: 235 });
        expect(knows(stateOf(other), metBoss(need(findBoss(ANT), 'no boss')))).toBe(true);
    });

    it('EB-53: leaves out one that is beaten, gone, or fights on his side', () => {
        const game = inFight();
        game.fighter(8, { foe: SNAKE, left: 0, full: 18 });
        game.fighter(9, { foe: DOG, left: 21, full: 21, isIn: false });
        game.fighter(10, { foe: 163, left: 50, full: 50 });
        game.fighter(11, { foe: SNAKE, left: 9, full: 18 });
        expect(stateOf(game).enemies?.map(e => e.id)).toEqual(['fighter-11']);
    });

    it('EB-53: leaves nobody behind once it is over', () => {
        const game = inFight();
        expect(stateOf(game).enemies).toHaveLength(2);
        game.fighting(false);
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: DOG, doing: 0xffff });
        expect(stateOf(game).enemies).toBeUndefined();
    });
});

describe('whom he has met', () => {
    it('EB-55: is kept while he plays, and forgotten at the title', () => {
        const game = new FakeGame();
        expect(knows(stateOf(game), isMet(foe(SNAKE)))).toBe(false);
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE });
        expect(knows(stateOf(game), isMet(foe(SNAKE)))).toBe(true);
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE, doing: 0xffff });
        const after = stateOf(game);
        expect(knows(after, isMet(foe(SNAKE)))).toBe(true);
        expect(knows(after, isMet(foe(DOG)))).toBe(false);
        game.ledBy(0xffff);
        game.look();
        game.ledBy(2);
        expect(knows(stateOf(game), isMet(foe(SNAKE)))).toBe(false);
    });

    it('EB-20, EB-55: is nobody of a look that is dropped', () => {
        const game = new FakeGame();
        stateOf(game);
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE });
        /* read whole, and then dropped: the game went on meanwhile */
        game.isRunning = true;
        expect(game.look()).toBeNull();
        game.isRunning = false;
        game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE, doing: 0xffff });
        expect(knows(stateOf(game), isMet(foe(SNAKE)))).toBe(false);
    });

    it('EB-55: a boss beaten in the save was met', () => {
        const game = new FakeGame();
        const ant = metBoss(need(findBoss(ANT), 'no boss'));
        expect(knows(stateOf(game), ant)).toBe(false);
        game.mark(190);
        expect(knows(stateOf(game), ant)).toBe(true);
    });

    it('EB-55: and stays met when the game takes back the mark that said so', () => {
        const { marks } = need(moments().at(-1), 'no steps');
        const inStory = BOSSES.filter(({ beaten }) => beaten !== undefined && marks.includes(beaten));
        expect(inStory.length).toBeGreaterThan(10);
        for (const boss of inStory) {
            /* one whose mark is there for good is met by that alone: some can be passed by */
            const without = stateWith(marks.filter(mark => mark !== boss.beaten));
            expect(knows(without, metBoss(boss)), boss.how).toBe(TAKEN_BACK.has(boss.beaten ?? 0));
            const alone = stateWith([need(boss.beaten, 'no mark')]);
            expect(knows(alone, metBoss(boss)), boss.how).toBe(true);
        }
    });
});

describe('what no run has proved', () => {
    it.each(['figures', 'fighters', 'position'] as const)('EB-21: without `%s` tells nobody of it', group => {
        const game = new FakeGame(new Set<EvidenceGroup>([...ALL_GROUPS].filter(g => g !== group)));
        stateOf(game);
        if (group === 'fighters') {
            game.fighting(true);
            game.fighter(8, { foe: SNAKE, left: 11, full: 18 });
        } else game.figure(0, { x: 1000, y: 1980, person: WILD | 7, foe: SNAKE });
        const state = stateOf(game);
        expect(state.locationId).toBe('place-8');
        expect(state.enemies).toBeUndefined();
        expect(knows(state, isMet(foe(SNAKE)))).toBe(false);
    });
});

describe('the lists', () => {
    it('EB-56: each enemy has one card with a name of its own, and each fight an enemy', () => {
        expect(new Set(FOES.map(f => f.key)).size).toBe(FOES.length);
        expect(FIGHTS.filter(f => !isFoe(f.foe))).toEqual([]);
        expect(new Set(FIGHTS.map(f => f.person)).size).toBe(FIGHTS.length);
        for (const { numbers, how } of BOSSES) {
            expect(new Set(numbers.map(foeName)).size, `${numbers[0]}`).toBeLessThanOrEqual(2);
            expect(numbers.every(isFoe)).toBe(true);
            expect(how.length).toBeLessThanOrEqual(400);
        }
    });
});
