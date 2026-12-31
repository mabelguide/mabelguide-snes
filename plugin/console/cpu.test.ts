import { describe, expect, it } from 'vitest';
import { Cpu, type Start } from './cpu.js';

/* Small programs of our own, run from 01:8000. */
const PROGRAM = 0x018000;

function run(program: readonly number[], start?: Start, memory: Record<number, number> = {}) {
    const bytes = new Map(Object.entries(memory).map(([a, v]) => [Number(a), v]));
    program.forEach((v, i) => bytes.set(PROGRAM + i, v));
    const cpu = new Cpu({
        read: at => bytes.get(at) ?? 0,
        write: (at, value) => void bytes.set(at, value),
    });
    cpu.call(PROGRAM, start);
    return { cpu, at: (address: number) => bytes.get(address) ?? 0 };
}
const RTL = 0x6b;

describe('the processor', () => {
    it.each([
        /* a, plus, carry in; sum, carry, overflow */
        [0x10, 0x22, 0x18, 0x32, 0, false],
        [0x10, 0x22, 0x38, 0x33, 0, false],
        [0xf0, 0x20, 0x18, 0x10, 1, false],
        [0x7f, 0x01, 0x18, 0x80, 0, true],
        [0x80, 0x80, 0x18, 0x00, 1, true],
    ])('adds %i and %i', (a, plus, carryIn, sum, carry, overflow) => {
        const { cpu } = run([carryIn, 0x69, plus, RTL], { a });
        expect([cpu.a, cpu.carry, cpu.overflow]).toEqual([sum, carry, overflow]);
        expect([cpu.zero, cpu.negative]).toEqual([sum === 0, sum >= 0x80]);
    });

    it('subtracts, in tens too', () => {
        expect(run([0x38, 0xe9, 0x05, RTL], { a: 3 }).cpu).toMatchObject({ a: 0xfe, carry: 0 });
        /* SED: 42 - 15 = 27, then 5 + 7 = 12 */
        expect(run([0xf8, 0x38, 0xe9, 0x15, RTL], { a: 0x42 }).cpu).toMatchObject({
            a: 0x27,
            carry: 1,
        });
        expect(run([0xf8, 0x18, 0x69, 0x07, RTL], { a: 5 }).cpu).toMatchObject({
            a: 0x12,
            carry: 0,
        });
        expect(run([0xf8, 0x18, 0x69, 0x01, RTL], { a: 0x99 }).cpu).toMatchObject({
            a: 0,
            carry: 1,
        });
    });

    it('is 16 bits wide once asked, and leaves the high byte alone when it is not', () => {
        /* REP #$20, LDA #$1234, INC A, SEP #$20, LDA #$FF */
        const { cpu } = run([0xc2, 0x20, 0xa9, 0x34, 0x12, 0x1a, 0xe2, 0x20, 0xa9, 0xff, RTL]);
        expect(cpu.a).toBe(0x12ff);
        /* X is cut to a byte when it is made narrow */
        expect(run([0xc2, 0x10, 0xa2, 0x34, 0x12, 0xe2, 0x10, RTL]).cpu.x).toBe(0x34);
    });

    it('finds an operand each way a program names one', () => {
        const memory = {
            0x10: 0x00,
            0x11: 0x90,
            0x12: 0x7e,
            0x019000: 1,
            0x019002: 2,
            0x7e9000: 3,
            0x7e9002: 4,
        };
        const load = (...program: number[]) => run([...program, RTL], { x: 2, y: 2 }, memory).cpu.a;
        expect(load(0xb2, 0x10)).toBe(1); /* (d) */
        expect(load(0xb1, 0x10)).toBe(2); /* (d),y */
        expect(load(0xa7, 0x10)).toBe(3); /* [d] */
        expect(load(0xb7, 0x10)).toBe(4); /* [d],y */
        expect(load(0xa1, 0x0e)).toBe(1); /* (d,x) */
        expect(load(0xad, 0x00, 0x90)).toBe(1); /* a */
        expect(load(0xbd, 0x00, 0x90)).toBe(2); /* a,x */
        expect(load(0xaf, 0x00, 0x90, 0x7e)).toBe(3); /* al */
        expect(load(0xbf, 0x00, 0x90, 0x7e)).toBe(4); /* al,x */
        expect(load(0xb5, 0x10)).toBe(0x7e); /* d,x */
    });

    it('counts a loop down, calls and returns, and keeps what it pushed', () => {
        /* LDX #3; loop: JSR add; DEX; BNE loop; RTL; add: PHX, INC A, PLX, RTS */
        const { cpu } = run([
            0xa2,
            3,
            0x20,
            0x09,
            0x80,
            0xca,
            0xd0,
            0xfa,
            RTL,
            0xda,
            0x1a,
            0xfa,
            0x60,
        ]);
        expect([cpu.a, cpu.x]).toEqual([3, 0]);
    });

    it('copies a block up, and ends in the bank it wrote', () => {
        /* REP #$30, LDA #2, LDX #$9000, LDY #$2000, MVN to 7E from 01 */
        const program = [
            0xc2,
            0x30,
            0xa9,
            2,
            0,
            0xa2,
            0,
            0x90,
            0xa0,
            0,
            0x20,
            0x54,
            0x7e,
            0x01,
            RTL,
        ];
        const { cpu, at } = run(program, {}, { 0x019000: 7, 0x019001: 8, 0x019002: 9 });
        expect([0x7e2000, 0x7e2001, 0x7e2002].map(at)).toEqual([7, 8, 9]);
        expect([cpu.a, cpu.db]).toEqual([0xffff, 0x7e]);
    });

    it('shifts, turns and tests bits', () => {
        expect(run([0x0a, RTL], { a: 0x81 }).cpu).toMatchObject({ a: 2, carry: 1 });
        expect(run([0x38, 0x6a, RTL], { a: 1 }).cpu).toMatchObject({ a: 0x80, carry: 1 });
        /* TSB sets A's bits in memory; TRB clears them */
        expect(run([0x04, 0x20, RTL], { a: 0x0f }, { 0x20: 0xf0 }).at(0x20)).toBe(0xff);
        expect(run([0x14, 0x20, RTL], { a: 0x0f }, { 0x20: 0xff }).at(0x20)).toBe(0xf0);
        expect(run([0xeb, RTL], { a: 0x1234 }).cpu.a).toBe(0x3412);
    });

    it('stops a routine that has gone astray', () => {
        expect(() => run([0x00])).toThrow('BRK');
        expect(() => run([0x80, 0xfe])).toThrow("doesn't return");
    });
});
