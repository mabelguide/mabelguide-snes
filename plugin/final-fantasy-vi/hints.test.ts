import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { filterHintGraph, HintGraphSchema, resolveNamedConditions, type HintGraph } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { HINT_WORDS } from './hint-words.js';
import { GUESTS, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { Rom } from './rom.js';
import { moments, stateWith } from './story.fixtures.js';
import { isIn } from './stuck.js';

/* WRITE_HINTS=1 yarn vitest run plugin/final-fantasy-vi/hints.test.ts writes the file again */
const FILE = fileURLToPath(new URL('../registry/games/final-fantasy-vi/hints.json', import.meta.url));

/* a hint file has no table of names, so each condition is written out */
function graph(): HintGraph {
    const { chips } = resolveNamedConditions({
        ...pack.catalogue,
        chips: Object.keys(HINT_WORDS).map(id => ({ id, label: id, prompt: id, when: isIn(id) })),
    });
    return {
        schemaVersion: 1,
        gameId: pack.id,
        hints: chips.map(({ id, when }) => {
            const [nudge, trick, answer] = need(HINT_WORDS[id], id);
            return {
                id,
                locationIds: [],
                requires: { when: need(when, id) },
                excludes: {},
                reveals: [],
                isPlotSpoiler: false,
                tiers: { '1': nudge, '2': trick, '3': answer },
            };
        }),
    };
}

describe('the written hints', () => {
    it('FFVI-79: the file the app reads has these words, and when each is given', () => {
        if (process.env.WRITE_HINTS) fs.writeFileSync(FILE, `${JSON.stringify(graph())}\n`);
        expect(HintGraphSchema.parse(JSON.parse(fs.readFileSync(FILE, 'utf8')))).toEqual(graph());
    });

    /* which are given to somebody who has come to this step, with these marks set since */
    const givenOn = (step: string, ...since: number[]): string[] => {
        const moment = need(moments().find(m => m.step.id === `step-${step}`), step);
        const state = stateWith({ ...moment, marks: [...moment.marks, ...since] });
        return filterHintGraph(graph(), state, 3, { shuffled: false }).map(h => h.id);
    };

    it('FFVI-79: each is given on its own step, and on no other', () => {
        for (const { step } of moments()) {
            const id = step.id.slice('step-'.length);
            const own = id === 'dinner' ? 'dinner-soldiers' : id;
            expect(givenOn(id), id).toEqual(own in HINT_WORDS ? [own] : []);
        }
    });

    it('FFVI-79: in a scene with a beginning of its own, each waits for it', () => {
        const [SINGS, SUNG, AT_TABLE, CLOCK_RUNS] = [0x056, 0x111, 0x13c, 0x2bc];
        expect(givenOn('aria', SINGS)).toEqual(['aria']);
        expect(givenOn('aria', SINGS, SUNG)).toEqual(['rafters']);
        expect(givenOn('dinner', AT_TABLE)).toEqual(['dinner-table']);
        expect(givenOn('edge')).toEqual([]);
        expect(givenOn('edge', CLOCK_RUNS)).toEqual(['edge-clock']);
    });

    it('FFVI-79: none names anybody who can join', () => {
        const names = [...PEOPLE, ...[...GUESTS.values()].map(({ name }) => name)];
        const name = new RegExp(`\\b(${names.join('|')})\\b`);
        for (const [id, words] of Object.entries(HINT_WORDS))
            expect(name.exec(words.join(' '))?.[0], id).toBeUndefined();
    });
});

const CARTRIDGE = process.env.FF6_ROM;
describe.runIf(CARTRIDGE)('what the hints answer, on the real cartridge', () => {
    const rom = new Rom(CARTRIDGE ? new Uint8Array(fs.readFileSync(CARTRIDGE)) : new Uint8Array());
    const SCRIPTS = 0xca0000;
    /* where each answer of a question goes on */
    const answers = (at: number, count: number): number[] =>
        Array.from({ length: count }, (_, i) => SCRIPTS + rom.long(at + 1 + i * 3));
    /* the line that is said there */
    const line = (at: number): number => rom.word(at + 1) & 0x3fff;

    /* what the hint tells him to do, which has to say what the cartridge wants */
    const told = (id: string): string => need(HINT_WORDS[id], id)[2];
    const best = (worth: readonly number[]): number => worth.indexOf(Math.max(...worth));

    it('FFVI-79: the opera goes on by the first line, the second and the first', () => {
        const [NEXT, SENT_OFF] = [[0x4ba, 0x4bd, 0x4bf], [0x4bb, 0x4be, 0x4c0]] as const;
        const right = [0xcabb2d, 0xcabc15, 0xcabc61].map((question, i) => {
            const said = answers(question, 2).map(line).map(n => n & 0xfff);
            expect([...said].sort()).toEqual([NEXT[i], SENT_OFF[i]].sort());
            return said.indexOf(need(NEXT[i], 'no line')) + 1;
        });
        const [one, two, three] = right.map(n => ['first', 'second'][n - 1]);
        expect(told('aria')).toContain(`Choose the ${one} line, then the ${two}, then the ${three}.`);
    });

    it('FFVI-79: at dinner the answers it gives are worth the most', () => {
        const [CHOICE, SAYS] = [0xb6, 0x4b];
        const worth = (question: number, count: number): number[] =>
            answers(question, count).map(at =>
                /* some are answered with a line first */
                rom.word(at + 2 + (rom.byte(at) === SAYS ? 3 : 0)),
            );
        /* each question, and what the hint calls each of its answers, in the game's order */
        const asked: ReadonlyArray<readonly [at: number, calls: readonly string[]]> = [
            [0xcc8b76, ['to the Empire', 'to the Returners', 'Drink to the hometowns']],
            [0xcc8bea, ['Leave the prisoner in jail', 'pardon him', 'execute him']],
            [0xcc8c2c, ['it is done', 'call the poisoning inexcusable', 'ask for more']],
            [0xcc8c6d, ['a spy', 'say that his general is one of you', 'say that you trust']],
            [0xcc8d85, ['agree that the espers have gone too far', 'blame him']],
            [0xcc8ed6, ['that he wants peace', 'his war is truly over', 'that he is sorry']],
        ];
        for (const [at, calls] of asked) {
            expect(rom.byte(at), at.toString(16)).toBe(CHOICE);
            const right = best(worth(at, calls.length));
            calls.forEach((call, i) => {
                if (i === right) expect(told('dinner-table')).toContain(call);
                else expect(told('dinner-table')).not.toContain(call);
            });
        }
    });

    it('FFVI-79: the stone takes the pieces in that order, and no other', () => {
        const DONE = 0xca4131;
        /* each question leaves out the piece just chosen; the last is then the only one left */
        const ways = answers(0xca4063, 4).flatMap((second, a) =>
            answers(second + 3, 3).flatMap((third, b) =>
                answers(third + 3, 2).flatMap((end, c) => (end === DONE ? [[a, b, c]] : [])),
            ),
        );
        const chosen = ways.map(picks => {
            const left = ['DLRO', 'ERAU', 'QSSI', 'WEHT'];
            return [...picks.map(i => left.splice(i, 1)[0]), ...left];
        });
        expect(chosen.map(pieces => `Choose ${pieces.join(', then ')}.`)).toEqual([told('tomb')]);
    });
});
