/*
 * An interpreter of the Super Nintendo's processor, the 65816: just enough to run a cartridge's own
 * loading routines from the player's file while their maps are built. It is our own code, written
 * from the processor's published instruction set. It holds no code or data of any game, and knows
 * none: what to run is asked for by address. It keeps no time.
 */

export interface Bus {
    /** the byte at a 24-bit address */
    read(address: number): number;
    write(address: number, value: number): void;
}

/** What a routine is started with; the registers not given are 0. */
export interface Start {
    readonly a?: number;
    readonly x?: number;
    readonly y?: number;
    /** the data bank: the routine's own bank unless given */
    readonly bank?: number;
}

const MASK_16 = 0xffff;
const MASK_24 = 0xffffff;
/* the stack a routine starts with, and the address no routine is at that its last return goes to */
const STACK_TOP = 0x1ff;
const RETURN_BANK = 0x3f;
const RETURN_TO = 0x5fff;
/* 8-bit registers, interrupts off */
const START_STATUS = 0x34;
/** More steps than any loading routine takes: one that takes them all isn't returning. */
export const MAX_STEPS = 20_000_000;

type Act = (c: Cpu) => void;
type Addressing = (c: Cpu) => number;
type OnAddress = (c: Cpu, address: number) => void;

export class Cpu {
    a = 0;
    x = 0;
    y = 0;
    /** direct page, stack pointer, program counter and its bank, data bank */
    d = 0;
    s = STACK_TOP;
    pc = 0;
    pb = 0;
    db = 0;
    /* the status flags; `narrow` says A is 8 bits wide, `narrowXY` that X and Y are */
    narrow = true;
    narrowXY = true;
    carry = 0;
    zero = false;
    negative = false;
    overflow = false;
    decimal = false;
    noInterrupts = false;

    constructor(private readonly bus: Bus) {}

    /** Runs the routine at `address` until it returns, however it does. */
    call(address: number, { a = 0, x = 0, y = 0, bank = address >> 16 }: Start = {}): void {
        this.pb = address >> 16;
        this.pc = address & MASK_16;
        this.db = bank;
        this.d = 0;
        this.s = STACK_TOP;
        this.status = START_STATUS;
        this.a = a;
        this.x = x;
        this.y = y;
        this.push(RETURN_BANK);
        this.push16(RETURN_TO - 1);
        for (let steps = 0; this.pc !== RETURN_TO; steps++) {
            if (steps >= MAX_STEPS)
                throw new Error(`the routine at ${address.toString(16)} doesn't return`);
            this.step();
        }
    }

    private step(): void {
        const opcode = this.next();
        const act = ACTS[opcode];
        if (!act) throw new Error(`no operation ${opcode}`);
        act(this);
    }

    read(address: number): number {
        return this.bus.read(address);
    }
    write(address: number, value: number): void {
        this.bus.write(address, value & 0xff);
    }
    read16(address: number): number {
        return this.bus.read(address) | (this.bus.read((address + 1) & MASK_24) << 8);
    }
    /* in bank 0, wrapping inside it */
    low16(address: number): number {
        return this.bus.read(address & MASK_16) | (this.bus.read((address + 1) & MASK_16) << 8);
    }
    low24(address: number): number {
        return this.low16(address) | (this.bus.read((address + 2) & MASK_16) << 16);
    }
    /** the next byte of the program */
    next(): number {
        const value = this.bus.read((this.pb << 16) | this.pc);
        this.pc = (this.pc + 1) & MASK_16;
        return value;
    }
    next16(): number {
        const low = this.next();
        return low | (this.next() << 8);
    }
    push(value: number): void {
        this.write(this.s, value);
        this.s = (this.s - 1) & MASK_16;
    }
    pull(): number {
        this.s = (this.s + 1) & MASK_16;
        return this.bus.read(this.s);
    }
    push16(value: number): void {
        this.push(value >> 8);
        this.push(value);
    }
    pull16(): number {
        const low = this.pull();
        return low | (this.pull() << 8);
    }
    pushSized(value: number, narrow: boolean): void {
        if (narrow) this.push(value);
        else this.push16(value);
    }
    pullSized(narrow: boolean): number {
        return narrow ? this.pull() : this.pull16();
    }
    load(address: number, narrow: boolean): number {
        return narrow ? this.bus.read(address) : this.read16(address);
    }
    store(address: number, value: number, narrow: boolean): void {
        this.write(address, value);
        if (!narrow) this.write((address + 1) & MASK_24, value >> 8);
    }

    get status(): number {
        return (
            (this.negative ? 0x80 : 0) |
            (this.overflow ? 0x40 : 0) |
            (this.narrow ? 0x20 : 0) |
            (this.narrowXY ? 0x10 : 0) |
            (this.decimal ? 0x08 : 0) |
            (this.noInterrupts ? 0x04 : 0) |
            (this.zero ? 0x02 : 0) |
            this.carry
        );
    }
    set status(value: number) {
        this.negative = (value & 0x80) !== 0;
        this.overflow = (value & 0x40) !== 0;
        this.narrow = (value & 0x20) !== 0;
        this.narrowXY = (value & 0x10) !== 0;
        this.decimal = (value & 0x08) !== 0;
        this.noInterrupts = (value & 0x04) !== 0;
        this.zero = (value & 0x02) !== 0;
        this.carry = value & 1;
        if (this.narrowXY) {
            this.x &= 0xff;
            this.y &= 0xff;
        }
    }

    /** the zero and negative flags of a value */
    judge(value: number, narrow: boolean): void {
        this.zero = (value & (narrow ? 0xff : MASK_16)) === 0;
        this.negative = (value & (narrow ? 0x80 : 0x8000)) !== 0;
    }
    setA(value: number): void {
        this.a = this.narrow ? (this.a & 0xff00) | (value & 0xff) : value & MASK_16;
        this.judge(value, this.narrow);
    }
    setX(value: number): void {
        this.x = value & (this.narrowXY ? 0xff : MASK_16);
        this.judge(value, this.narrowXY);
    }
    setY(value: number): void {
        this.y = value & (this.narrowXY ? 0xff : MASK_16);
        this.judge(value, this.narrowXY);
    }
    /** A as wide as it is now */
    get accumulator(): number {
        return this.narrow ? this.a & 0xff : this.a;
    }

    add(value: number): void {
        const { narrow, accumulator: a } = this;
        const mask = narrow ? 0xff : MASK_16;
        const sum = this.decimal ? this.decimalSum(a, value, narrow) : a + value + this.carry;
        this.carry = sum > mask ? 1 : 0;
        this.overflow = (~(a ^ value) & (a ^ sum) & (narrow ? 0x80 : 0x8000)) !== 0;
        this.setA(sum & mask);
    }
    subtract(value: number): void {
        const mask = this.narrow ? 0xff : MASK_16;
        if (!this.decimal) {
            this.add(~value & mask);
            return;
        }
        const { narrow, accumulator: a } = this;
        this.overflow = ((a ^ value) & (a ^ (a - value)) & (narrow ? 0x80 : 0x8000)) !== 0;
        this.setA(this.decimalDifference(a, value, narrow));
    }
    /* digit by digit; a carry out of the last digit is a bit above the value */
    private decimalSum(a: number, value: number, narrow: boolean): number {
        let { carry } = this;
        let sum = 0;
        const bits = narrow ? 8 : 16;
        for (let at = 0; at < bits; at += 4) {
            let digit = ((a >> at) & 0xf) + ((value >> at) & 0xf) + carry;
            if (digit > 9) digit += 6;
            carry = digit > 0xf ? 1 : 0;
            sum |= (digit & 0xf) << at;
        }
        return sum + carry * 2 ** bits;
    }
    private decimalDifference(a: number, value: number, narrow: boolean): number {
        let borrow = 1 - this.carry;
        let left = 0;
        for (let at = 0; at < (narrow ? 8 : 16); at += 4) {
            let digit = ((a >> at) & 0xf) - ((value >> at) & 0xf) - borrow;
            borrow = digit < 0 ? 1 : 0;
            if (digit < 0) digit += 10;
            left |= digit << at;
        }
        this.carry = 1 - borrow;
        return left;
    }
    compare(register: number, value: number, narrow: boolean): void {
        const mask = narrow ? 0xff : MASK_16;
        const left = (register & mask) - value;
        this.carry = left >= 0 ? 1 : 0;
        this.judge(left & mask, narrow);
    }
    branch(taken: boolean): void {
        const by = (this.next() << 24) >> 24;
        if (taken) this.pc = (this.pc + by) & MASK_16;
    }
    /* what the next operand's bytes are at, stepping over them */
    immediate(narrow: boolean): number {
        const address = (this.pb << 16) | this.pc;
        this.pc = (this.pc + (narrow ? 1 : 2)) & MASK_16;
        return address;
    }
    /** a block move: `by` is 1 up, -1 down */
    moveBlock(by: 1 | -1): void {
        const to = this.next();
        const from = this.next();
        const mask = this.narrowXY ? 0xff : MASK_16;
        for (let left = this.a; left >= 0; left--) {
            this.write((to << 16) | this.y, this.read((from << 16) | this.x));
            this.x = (this.x + by) & mask;
            this.y = (this.y + by) & mask;
        }
        this.a = MASK_16;
        this.db = to;
    }
}

const inBank = (c: Cpu, address: number) => ((c.db << 16) | address) & MASK_24;

/* where each way of naming an operand says it is */
const ADDRESSING = {
    d: c => (c.d + c.next()) & MASK_16,
    dx: c => (c.d + c.next() + c.x) & MASK_16,
    dy: c => (c.d + c.next() + c.y) & MASK_16,
    di: c => inBank(c, c.low16(c.d + c.next())),
    dxi: c => inBank(c, c.low16(c.d + c.next() + c.x)),
    diy: c => (inBank(c, c.low16(c.d + c.next())) + c.y) & MASK_24,
    dl: c => c.low24(c.d + c.next()),
    dly: c => (c.low24(c.d + c.next()) + c.y) & MASK_24,
    a: c => inBank(c, c.next16()),
    ax: c => (inBank(c, c.next16()) + c.x) & MASK_24,
    ay: c => (inBank(c, c.next16()) + c.y) & MASK_24,
    al: c => c.next16() | (c.next() << 16),
    alx: c => ((c.next16() | (c.next() << 16)) + c.x) & MASK_24,
    s: c => (c.s + c.next()) & MASK_16,
    siy: c => (inBank(c, c.low16(c.s + c.next())) + c.y) & MASK_24,
    im: c => c.immediate(c.narrow),
    ix: c => c.immediate(c.narrowXY),
} satisfies Record<string, Addressing>;

const shiftLeft = (c: Cpu, value: number, into: number): number => {
    c.carry = (value >> (c.narrow ? 7 : 15)) & 1;
    return ((value << 1) | into) & (c.narrow ? 0xff : MASK_16);
};
const shiftRight = (c: Cpu, value: number, into: number): number => {
    c.carry = value & 1;
    return (value >> 1) | (into << (c.narrow ? 7 : 15));
};

/* what changes a value where it is: in memory, or in A */
const CHANGES = {
    ASL: (c, v) => shiftLeft(c, v, 0),
    LSR: (c, v) => shiftRight(c, v, 0),
    ROL: (c, v) => shiftLeft(c, v, c.carry),
    ROR: (c, v) => shiftRight(c, v, c.carry),
    INC: (c, v) => (v + 1) & (c.narrow ? 0xff : MASK_16),
    DEC: (c, v) => (v - 1) & (c.narrow ? 0xff : MASK_16),
} satisfies Record<string, (c: Cpu, value: number) => number>;

const inMemory =
    (change: (c: Cpu, value: number) => number): OnAddress =>
    (c, at) => {
        const value = change(c, c.load(at, c.narrow));
        c.judge(value, c.narrow);
        c.store(at, value, c.narrow);
    };
const inA =
    (change: (c: Cpu, value: number) => number): Act =>
    c =>
        c.setA(change(c, c.accumulator));

const testBits = (c: Cpu, at: number, changed: (value: number, a: number) => number): void => {
    const value = c.load(at, c.narrow);
    c.zero = (c.accumulator & value) === 0;
    c.store(at, changed(value, c.accumulator), c.narrow);
};

/* the operations on an operand */
const ON_ADDRESS = {
    LDA: (c, at) => c.setA(c.load(at, c.narrow)),
    LDX: (c, at) => c.setX(c.load(at, c.narrowXY)),
    LDY: (c, at) => c.setY(c.load(at, c.narrowXY)),
    STA: (c, at) => c.store(at, c.a, c.narrow),
    STX: (c, at) => c.store(at, c.x, c.narrowXY),
    STY: (c, at) => c.store(at, c.y, c.narrowXY),
    STZ: (c, at) => c.store(at, 0, c.narrow),
    ORA: (c, at) => c.setA(c.accumulator | c.load(at, c.narrow)),
    AND: (c, at) => c.setA(c.accumulator & c.load(at, c.narrow)),
    EOR: (c, at) => c.setA(c.accumulator ^ c.load(at, c.narrow)),
    ADC: (c, at) => c.add(c.load(at, c.narrow)),
    SBC: (c, at) => c.subtract(c.load(at, c.narrow)),
    CMP: (c, at) => c.compare(c.a, c.load(at, c.narrow), c.narrow),
    CPX: (c, at) => c.compare(c.x, c.load(at, c.narrowXY), c.narrowXY),
    CPY: (c, at) => c.compare(c.y, c.load(at, c.narrowXY), c.narrowXY),
    BIT: (c, at) => {
        const value = c.load(at, c.narrow);
        c.zero = (c.accumulator & value) === 0;
        c.negative = (value & (c.narrow ? 0x80 : 0x8000)) !== 0;
        c.overflow = (value & (c.narrow ? 0x40 : 0x4000)) !== 0;
    },
    /* BIT on a value in the program sets the zero flag alone */
    BITI: (c, at) => {
        c.zero = (c.accumulator & c.load(at, c.narrow)) === 0;
    },
    TSB: (c, at) => testBits(c, at, (value, a) => value | a),
    TRB: (c, at) => testBits(c, at, (value, a) => value & ~a),
    ASL: inMemory(CHANGES.ASL),
    LSR: inMemory(CHANGES.LSR),
    ROL: inMemory(CHANGES.ROL),
    ROR: inMemory(CHANGES.ROR),
    INC: inMemory(CHANGES.INC),
    DEC: inMemory(CHANGES.DEC),
} satisfies Record<string, OnAddress>;

const jumpInBank = (c: Cpu, to: number): void => {
    c.push16((c.pc - 1) & MASK_16);
    c.pc = to;
};
const listed = (c: Cpu): number => c.read16((c.pb << 16) | ((c.next16() + c.x) & MASK_16));
const refuse =
    (name: string): Act =>
    () => {
        throw new Error(`a loading routine ran ${name}`);
    };

/* the operations that find what they need themselves */
const ALONE = {
    ASLA: inA(CHANGES.ASL),
    LSRA: inA(CHANGES.LSR),
    ROLA: inA(CHANGES.ROL),
    RORA: inA(CHANGES.ROR),
    INCA: inA(CHANGES.INC),
    DECA: inA(CHANGES.DEC),
    INX: c => c.setX(c.x + 1),
    INY: c => c.setY(c.y + 1),
    DEX: c => c.setX(c.x - 1),
    DEY: c => c.setY(c.y - 1),
    TAX: c => c.setX(c.a),
    TAY: c => c.setY(c.a),
    TXA: c => c.setA(c.x),
    TYA: c => c.setA(c.y),
    TXY: c => c.setY(c.x),
    TYX: c => c.setX(c.y),
    TSX: c => c.setX(c.s),
    TXS: c => {
        c.s = c.x;
    },
    TCS: c => {
        c.s = c.a;
    },
    TSC: c => {
        c.a = c.s;
        c.judge(c.a, false);
    },
    TCD: c => {
        c.d = c.a;
        c.judge(c.a, false);
    },
    TDC: c => {
        c.a = c.d;
        c.judge(c.a, false);
    },
    XBA: c => {
        c.a = (c.a >> 8) | ((c.a & 0xff) << 8);
        c.judge(c.a, true);
    },
    BPL: c => c.branch(!c.negative),
    BMI: c => c.branch(c.negative),
    BVC: c => c.branch(!c.overflow),
    BVS: c => c.branch(c.overflow),
    BCC: c => c.branch(c.carry === 0),
    BCS: c => c.branch(c.carry === 1),
    BNE: c => c.branch(!c.zero),
    BEQ: c => c.branch(c.zero),
    BRA: c => c.branch(true),
    BRL: c => {
        const by = c.next16();
        c.pc = (c.pc + by) & MASK_16;
    },
    JMP: c => {
        c.pc = c.next16();
    },
    JMPI: c => {
        c.pc = c.low16(c.next16());
    },
    JMPX: c => {
        c.pc = listed(c);
    },
    JML: c => {
        const to = c.next16();
        c.pb = c.next();
        c.pc = to;
    },
    JMLI: c => {
        const to = c.low24(c.next16());
        c.pb = to >> 16;
        c.pc = to & MASK_16;
    },
    JSR: c => jumpInBank(c, c.next16()),
    JSRX: c => jumpInBank(c, listed(c)),
    JSL: c => {
        const to = c.next16();
        const bank = c.next();
        c.push(c.pb);
        jumpInBank(c, to);
        c.pb = bank;
    },
    RTS: c => {
        c.pc = (c.pull16() + 1) & MASK_16;
    },
    RTL: c => {
        c.pc = (c.pull16() + 1) & MASK_16;
        c.pb = c.pull();
    },
    RTI: c => {
        c.status = c.pull();
        c.pc = c.pull16();
        c.pb = c.pull();
    },
    PHA: c => c.pushSized(c.a, c.narrow),
    PHX: c => c.pushSized(c.x, c.narrowXY),
    PHY: c => c.pushSized(c.y, c.narrowXY),
    PLA: c => c.setA(c.pullSized(c.narrow)),
    PLX: c => c.setX(c.pullSized(c.narrowXY)),
    PLY: c => c.setY(c.pullSized(c.narrowXY)),
    PHB: c => c.push(c.db),
    PLB: c => {
        c.db = c.pull();
        c.judge(c.db, true);
    },
    PHK: c => c.push(c.pb),
    PHD: c => c.push16(c.d),
    PLD: c => {
        c.d = c.pull16();
        c.judge(c.d, false);
    },
    PHP: c => c.push(c.status),
    PLP: c => {
        c.status = c.pull();
    },
    PEA: c => c.push16(c.next16()),
    PEI: c => c.push16(c.low16(c.d + c.next())),
    PER: c => {
        const by = c.next16();
        c.push16((c.pc + by) & MASK_16);
    },
    REP: c => {
        const bits = c.next();
        c.status &= ~bits;
    },
    SEP: c => {
        const bits = c.next();
        c.status |= bits;
    },
    CLC: c => {
        c.carry = 0;
    },
    SEC: c => {
        c.carry = 1;
    },
    CLI: c => {
        c.noInterrupts = false;
    },
    SEI: c => {
        c.noInterrupts = true;
    },
    CLD: c => {
        c.decimal = false;
    },
    SED: c => {
        c.decimal = true;
    },
    CLV: c => {
        c.overflow = false;
    },
    NOP: () => {},
    WDM: c => {
        c.next();
    },
    MVN: c => c.moveBlock(1),
    MVP: c => c.moveBlock(-1),
    /* a loading routine has no use for these: one that gets here has gone astray */
    BRK: refuse('BRK'),
    COP: refuse('COP'),
    WAI: refuse('WAI'),
    STP: refuse('STP'),
    XCE: refuse('XCE'),
} satisfies Record<string, Act>;

/* the instruction set by opcode, sixteen a line: an operation, and how its operand is named */
const INSTRUCTIONS = `
BRK|ORA dxi|COP|ORA s|TSB d|ORA d|ASL d|ORA dl|PHP|ORA im|ASLA|PHD|TSB a|ORA a|ASL a|ORA al
BPL|ORA diy|ORA di|ORA siy|TRB d|ORA dx|ASL dx|ORA dly|CLC|ORA ay|INCA|TCS|TRB a|ORA ax|ASL ax|ORA alx
JSR|AND dxi|JSL|AND s|BIT d|AND d|ROL d|AND dl|PLP|AND im|ROLA|PLD|BIT a|AND a|ROL a|AND al
BMI|AND diy|AND di|AND siy|BIT dx|AND dx|ROL dx|AND dly|SEC|AND ay|DECA|TSC|BIT ax|AND ax|ROL ax|AND alx
RTI|EOR dxi|WDM|EOR s|MVP|EOR d|LSR d|EOR dl|PHA|EOR im|LSRA|PHK|JMP|EOR a|LSR a|EOR al
BVC|EOR diy|EOR di|EOR siy|MVN|EOR dx|LSR dx|EOR dly|CLI|EOR ay|PHY|TCD|JML|EOR ax|LSR ax|EOR alx
RTS|ADC dxi|PER|ADC s|STZ d|ADC d|ROR d|ADC dl|PLA|ADC im|RORA|RTL|JMPI|ADC a|ROR a|ADC al
BVS|ADC diy|ADC di|ADC siy|STZ dx|ADC dx|ROR dx|ADC dly|SEI|ADC ay|PLY|TDC|JMPX|ADC ax|ROR ax|ADC alx
BRA|STA dxi|BRL|STA s|STY d|STA d|STX d|STA dl|DEY|BITI im|TXA|PHB|STY a|STA a|STX a|STA al
BCC|STA diy|STA di|STA siy|STY dx|STA dx|STX dy|STA dly|TYA|STA ay|TXS|TXY|STZ a|STA ax|STZ ax|STA alx
LDY ix|LDA dxi|LDX ix|LDA s|LDY d|LDA d|LDX d|LDA dl|TAY|LDA im|TAX|PLB|LDY a|LDA a|LDX a|LDA al
BCS|LDA diy|LDA di|LDA siy|LDY dx|LDA dx|LDX dy|LDA dly|CLV|LDA ay|TSX|TYX|LDY ax|LDA ax|LDX ay|LDA alx
CPY ix|CMP dxi|REP|CMP s|CPY d|CMP d|DEC d|CMP dl|INY|CMP im|DEX|WAI|CPY a|CMP a|DEC a|CMP al
BNE|CMP diy|CMP di|CMP siy|PEI|CMP dx|DEC dx|CMP dly|CLD|CMP ay|PHX|STP|JMLI|CMP ax|DEC ax|CMP alx
CPX ix|SBC dxi|SEP|SBC s|CPX d|SBC d|INC d|SBC dl|INX|SBC im|NOP|XBA|CPX a|SBC a|INC a|SBC al
BEQ|SBC diy|SBC di|SBC siy|PEA|SBC dx|INC dx|SBC dly|SED|SBC ay|PLX|XCE|JSRX|SBC ax|INC ax|SBC alx`;

function actOf(instruction: string): Act {
    const [name = '', mode] = instruction.split(' ');
    if (mode === undefined) {
        const alone = new Map<string, Act>(Object.entries(ALONE)).get(name);
        if (alone) return alone;
    } else {
        const act = new Map<string, OnAddress>(Object.entries(ON_ADDRESS)).get(name);
        const addressOf = new Map<string, Addressing>(Object.entries(ADDRESSING)).get(mode);
        if (act && addressOf) return c => act(c, addressOf(c));
    }
    throw new Error(`no instruction "${instruction}"`);
}

const ACTS: readonly Act[] = INSTRUCTIONS.trim()
    .split(/[|\n]/)
    .map(i => actOf(i.trim()));
