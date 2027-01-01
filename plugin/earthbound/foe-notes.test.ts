import {
    ActorNotesFileSchema,
    actorFilterEntryProblems,
    createEvaluationContext,
    evaluate,
    findPinPicture,
    type ActorFacts,
    type Condition,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { COMES_WITH, GHOST, madeUpCartridge, PUNK, SNAKE, withFoes } from './cartridge.fixtures.js';
import { FIGHTS } from './fights.js';
import { FOE_AREAS } from './foe-areas.js';
import { foeOutputs, livesIn } from './foe-notes.js';
import { FOES_REFERENCE } from './foe-reference.js';
import { foeRecord, type FoeRecord } from './foe-table.js';
import { tipFor } from './foe-tips.js';
import { isMet } from './foes.js';
import { Gazetteer } from './gazetteer.js';
import { TAKEN_BACK } from './guide.js';
import { happened } from './marks.js';
import { pack } from './pack.js';
import { pinsOf } from './room-pins.js';
import { FakeGame } from './running.fixtures.js';
import { moments, stateWith } from './story.fixtures.js';

/* The enemies' cards, from a cartridge made up. */

/* the number it has for the second half of its tricks */
const GHOST_AGAIN = 186;

const gazetteer = new Gazetteer(withFoes(madeUpCartridge()));
const outputs = foeOutputs(gazetteer);
const notes = need(
    outputs.find(o => o.kind === 'notes'),
    'no cards',
);
const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.kind === 'notes' ? notes.json : ''));
const card = (key: string): ActorFacts => need(actors[key], `no card ${key}`);

describe('an enemy’s card', () => {
    it('EB-57: has its numbers from the cartridge, what works on it and what it leaves', () => {
        expect(card('coil_snake')).toMatchObject({
            name: 'Coil Snake',
            picture: 'coil_snake',
            hp: 18,
            weakTo: ['PSI Fire', 'Hypnosis'],
            resists: ['PSI Freeze', 'Flashes'],
            immuneTo: ['Paralysis'],
            drops: [{ item: 'Cookie', itemId: 'thing_88', chance: 1 / 16 }],
        });
        expect(card('coil_snake').stats?.slice(0, 2)).toEqual([
            { label: 'Experience', value: '66,536' },
            { label: 'Money', value: '$4' },
        ]);
    });

    it('EB-58: says how strong he has to be to win at a touch, and from when it runs from him', () => {
        /* half of 18 and 5, upwards; six and ten times level 2 */
        expect(card('coil_snake').stats?.slice(2)).toEqual([
            {
                label: 'Won at a touch',
                value: 'alone and from behind, once one of you has 12 Offense',
            },
            {
                label: 'Runs from you',
                value: 'at the latest once your levels add up to more than 20; some from 12',
            },
        ]);
        /* who doesn't walk about does neither */
        expect(card('titanic_ant').stats?.map(s => s.label)).toEqual(['Experience', 'Money']);
    });

    it('EB-55: is told once he has been through where it lives, or once it has come there too', () => {
        const been = happened(209);
        const met = (number: number) => isMet({ numbers: [number] });
        expect(card('coil_snake').seenWhen).toEqual({ any: [met(SNAKE), been] });
        expect(card('ghost_of_starman').seenWhen).toEqual({
            any: [isMet({ numbers: [GHOST, GHOST_AGAIN] }), { all: [been, happened(COMES_WITH)] }],
        });
        /* one that is nowhere waits to be met */
        expect(card('mad_duck').seenWhen).toEqual({ any: [met(88)] });
    });

    it('EB-86: says where it lives when that is one place, and nothing when there are more', () => {
        expect(card('coil_snake').where).toEqual(['Onett']);
        /* one that is nowhere */
        expect(card('mad_duck').where).toBeUndefined();
        expect(livesIn(['Onett', 'Onett'])).toEqual({ where: ['Onett'] });
        expect(livesIn(['Onett', 'Twoson'])).toEqual({});
        expect(livesIn([])).toEqual({});
    });

    it('EB-56: is listed by kind and place, as the page’s filters have them', () => {
        expect(card('coil_snake').filters).toEqual({ kind: ['enemy'], area: ['onett'] });
        expect(card('titanic_ant').filters).toEqual({ kind: ['boss'] });
        expect(actorFilterEntryProblems(FOES_REFERENCE.filters, { actors })).toEqual([]);
    });

    it('EB-59: has its picture put together from the console’s squares, in its own colours', () => {
        const picture = outputs.find(o => o.kind === 'image' && o.id === 'coil_snake');
        if (picture?.kind !== 'image') throw new Error('no picture');
        expect([picture.width, picture.height]).toEqual([64, 32]);
        const at = (x: number, y: number) => [
            ...picture.pixels.subarray((y * 64 + x) * 4).subarray(0, 4),
        ];
        expect(at(0, 0)).toEqual([255, 0, 0, 255]);
        expect(at(7, 7)).toEqual([255, 0, 0, 255]);
        expect(at(8, 0)).toEqual([0, 0, 0, 0]);
        expect(at(32, 0)).toEqual([0, 0, 255, 255]);
        expect(card('runaway_dog').picture).toBeUndefined();
    });
});

describe('an enemy’s mark on the Map', () => {
    const art = {
        actors: new Set(outputs.flatMap(o => (o.kind === 'image' ? [o.id] : []))),
        icons: new Set<string>(),
        actorNotes: actors,
    };
    const marksIn = (game: FakeGame) => {
        const state = need(game.state(), 'no state');
        const context = { pinRules: pack.catalogue.pinRules, locationId: state.locationId };
        return (state.enemies ?? []).map(({ id, label, notes: key }) => ({
            label,
            drawn: findPinPicture({ id, kind: 'enemy', label, notes: key }, art, context)?.id,
            isMet: evaluate(
                need(card(need(key, label)).seenWhen, label),
                state,
                createEvaluationContext(pack.catalogue, state),
            ),
        }));
    };
    const SNAKES = { label: 'Coil Snake', drawn: 'coil_snake', isMet: 'met' };

    it('EB-84: is its own picture, in the open and in a fight, and plain for one that has none', () => {
        const open = new FakeGame();
        open.figure(0, { x: 1000, y: 1980, person: 0x8007, foe: SNAKE });
        open.figure(1, { x: 1040, y: 1980, person: 0x8007, foe: 121 });
        expect(marksIn(open)).toEqual([
            SNAKES,
            { label: 'Runaway Dog', drawn: undefined, isMet: 'met' },
        ]);
        const fight = new FakeGame();
        need(fight.state(), 'no state');
        fight.fighting(true);
        fight.fighter(8, { foe: SNAKE, left: 3, full: 18 });
        expect(marksIn(fight)).toEqual([SNAKES]);
    });

    it('EB-84: isn’t there for one he has not had on his screen', () => {
        const game = new FakeGame();
        game.figure(0, { x: 1200, y: 1980, person: 0x8007, foe: SNAKE });
        expect(marksIn(game)).toEqual([]);
    });
});

describe('the advice', () => {
    const { rom } = gazetteer.world;
    const plain = foeRecord(new Cartridge(new Uint8Array(0x300000), hirom), 1);
    const saying = (more: Partial<FoeRecord>): string => tipFor([{ ...plain, ...more }]);

    it('EB-57: is made of what it may do, the worst first', () => {
        expect(tipFor([foeRecord(rom, SNAKE)])).toBe(
            'It explodes as it falls: beat it last, with everybody well. ' +
                'It starts with a shield that gives half of each blow back to you: use PSI. It calls others to it: beat it first. ' +
                'It can poison you, which goes on after the fight. An insect: sprays hurt it.',
        );
    });

    it.each([
        [{}, 'It only hits, or wastes its turn: Auto Fight will do.'],
        [
            { startsWith: 2 },
            'It starts with a shield that throws PSI back at you: hit it until that is gone.',
        ],
        [{ startsWith: 6 }, 'It only hits, or wastes its turn: Auto Fight will do.'],
        [
            { type: 2, does: [66] },
            'It steals from your bag. Made of metal: a Rust promoter hurts it.',
        ],
    ])('EB-57: says of %o: %s', (more, says) => {
        expect(saying(more)).toBe(says);
    });

    it('EB-57: fits its card whatever an enemy may do', () => {
        const all = Array.from({ length: 318 }, (_, i) => i);
        expect(saying({ does: all, falls: 64, startsWith: 1, type: 1 }).length).toBeLessThanOrEqual(
            400,
        );
    });
});

describe('who stands and fights', () => {
    it('EB-52: has a mark that waits until he has met one, and ticks once it is beaten', () => {
        const town = need(
            gazetteer.floors.find(f => f.area === 'Onett' && f.part === null),
            'no town',
        );
        const pin = need(
            pinsOf(gazetteer, town).find(p => p.id === `fight-${PUNK}`),
            'no mark',
        );
        expect(pin).toMatchObject({
            label: 'Skate Punk',
            kind: 'enemy',
            category: 'fights',
            collectedBy: happened(363),
            hiddenWhen: { not: pin.revealWhen },
        });
        expect(pin.world).toEqual([572, 0, -326]);
    });

    it('EB-52: and both stay when the game takes back the mark of it', () => {
        const town = need(
            gazetteer.floors.find(f => f.area === 'Onett' && f.part === null),
            'no town',
        );
        const somebody = need(town.people[0], 'nobody');
        const knows = (condition: Condition | undefined, marks: readonly number[]): boolean => {
            const state = stateWith(marks);
            const context = createEvaluationContext(pack.catalogue, state);
            return evaluate(need(condition, 'no condition'), state, context) === 'met';
        };
        const { marks } = need(moments().at(-1), 'no steps');
        const taken = FIGHTS.filter(f => TAKEN_BACK.has(f.won));
        expect(taken.length).toBeGreaterThan(1);
        for (const { person, won } of taken) {
            const pins = pinsOf(gazetteer, { ...town, people: [{ ...somebody, id: person }] });
            const pin = need(
                pins.find(p => p.id === `fight-${person}`),
                `no mark of ${person}`,
            );
            const after = marks.filter(mark => mark !== won);
            expect([knows(pin.revealWhen, []), knows(pin.collectedBy, [])]).toEqual([false, false]);
            expect(
                [knows(pin.revealWhen, after), knows(pin.collectedBy, after)],
                `${person}`,
            ).toEqual([true, true]);
        }
    });

    it('EB-55: a place whose mark a scene makes or takes back for a while is told when he has been there', () => {
        const isTold = (area: string, marks: readonly number[]): boolean => {
            const state = stateWith(marks);
            const { been } = need(FOE_AREAS.get(area), area);
            return evaluate(been, state, createEvaluationContext(pack.catalogue, state)) === 'met';
        };
        expect([isTold('Fourside', [211, 214]), isTold('Fourside', [211, 300, 214])]).toEqual([
            false,
            true,
        ]);
        expect([isTold('Lost Underworld', [220]), isTold('Lost Underworld', [197])]).toEqual([
            true,
            true,
        ]);
        expect(isTold('Lost Underworld', [219])).toBe(false);
        expect([isTold('Belch’s Base', [71]), isTold('Belch’s Base', [370])]).toEqual([true, true]);
    });
});
