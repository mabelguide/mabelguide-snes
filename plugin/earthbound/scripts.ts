import type { Cartridge } from '../console/rom.js';

/*
 * What happens when somebody is spoken to is a script: letters, and orders among them. This reads
 * only as much as it takes to go from one order to the next, and to follow a script where it leads.
 */

/** the first byte of an order; from here on up a byte is a letter */
const FIRST_LETTER = 0x20;
const POINTER = 4;
/* how many bytes follow an order that has no second part */
const AFTER: ReadonlyMap<number, number> = new Map([
    [0x04, 2],
    [0x05, 2],
    [0x07, 2],
    [0x0b, 1],
    [0x0c, 1],
    [0x0d, 1],
    [0x0e, 1],
    [0x10, 1],
    [0x15, 1],
    [0x16, 1],
    [0x17, 1],
]);
/* and an order that has one, by the two together: those that are missing have one byte more */
const AFTER_SECOND: ReadonlyMap<number, number> = new Map(
    (
        [
            [0, '1800 1802 1804 1806 180a 1904 1914 191e 191f 1920 1a07 1a0a 1b00 1b01 1b04 1b05 1b06'],
            [0, '1c04 1c09 1c0d 1c0e 1c0f 1d20 1d22 1f03 1f05 1f06 1f30 1f31 1f50 1f51 1f60 1f61 1f64'],
            [0, '1f65 1f68 1f69 1fa0 1fa1 1fa2 1fb0 1fd1 1fed 1ff0'],
            [2, '1805 1916 1919 191c 191d 1a05 1c13 1d00 1d01 1d04 1d05 1d08 1d09 1d0c 1d0e 1d0f 1d10'],
            [2, '1d11 1d12 1d13 1d15 1e00 1e01 1e02 1e03 1e04 1e05 1e06 1e07 1e08 1f00 1f13 1f1b 1f1c'],
            [2, '1f20 1f23 1f71 1f83 1fe6 1fe7 1fe9 1fea 1feb 1fec 1fee 1fef 1ff4'],
            [3, '1905 1d0d 1e0a 1e0b 1e0c 1e0d 1e0e 1f16 1f1a 1f1e 1f1f 1fe1 1fe4 1ff3'],
            [4, '1808 1922 1924 1b02 1b03 1c0a 1c0b 1d06 1d07 1d14 1d17 1e09 1f63 1ff1 1ff2'],
            [5, '1807 1923 1f15 1f17'],
            [6, '1f66'],
            [17, '1a00 1a01'],
        ] as const
    ).flatMap(([bytes, orders]) =>
        orders.split(' ').map((order): [number, number] => [parseInt(order, 16), bytes]),
    ),
);
const HAS_SECOND = { from: 0x18, to: 0x1f } as const;

const ORDER = {
    end: 0x02,
    mark: 0x04,
    jumpIfMarked: 0x06,
    call: 0x08,
    choose: 0x09,
    jump: 0x0a,
    keepWords: 0x1902,
    jumpIfNot: 0x1b02,
    jumpIf: 0x1b03,
    chooseAfter: 0x1fc0,
    shop: 0x1a06,
} as const;

/* a script no longer than this, and no more of them from one person: a wrong turn ends here */
const MOST_BYTES = 6000;
const MOST_SCRIPTS = 400;
const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;

interface Order {
    readonly order: number;
    /** where its first byte after it is */
    readonly at: number;
}
/** A script from one address to its end: its orders, where it leads, and where the next one begins. */
export interface Block {
    readonly orders: readonly Order[];
    readonly leads: readonly number[];
    readonly end: number;
}

const isScript = (at: number): boolean => at >= SCRIPTS.from && at < SCRIPTS.to;

export function readBlock(rom: Cartridge, from: number): Block {
    const orders: Order[] = [];
    const leads: number[] = [];
    const lead = (at: number): void => {
        const to = rom.long(at);
        if (isScript(to)) leads.push(to);
    };
    let at = from;
    while (at < from + MOST_BYTES) {
        const first = rom.byte(at++);
        if (first >= FIRST_LETTER) continue;
        const isPair = first >= HAS_SECOND.from && first <= HAS_SECOND.to;
        const order = isPair ? (first << 8) | rom.byte(at++) : first;
        orders.push({ order, at });
        if (order === ORDER.end) break;
        if (order === ORDER.jump) {
            lead(at);
            at += POINTER;
            break;
        }
        at = afterOrder(rom, order, at, lead);
    }
    return { orders, leads, end: at };
}

function afterOrder(rom: Cartridge, order: number, at: number, lead: (at: number) => void): number {
    if (order === ORDER.jumpIfMarked) {
        lead(at + 2);
        return at + 2 + POINTER;
    }
    if (order === ORDER.call) {
        lead(at);
        return at + POINTER;
    }
    if (order === ORDER.choose || order === ORDER.chooseAfter) {
        const count = rom.byte(at);
        for (let i = 0; i < count; i++) lead(at + 1 + i * POINTER);
        return at + 1 + count * POINTER;
    }
    if (order === ORDER.keepWords) return afterWords(rom, at, lead);
    if (order === ORDER.jumpIf || order === ORDER.jumpIfNot) lead(at);
    const isPair = order >= HAS_SECOND.from << 8;
    return at + (isPair ? (AFTER_SECOND.get(order) ?? 1) : (AFTER.get(order) ?? 0));
}

/** Every order of a script and of those it leads to. */
export function* ordersOf(rom: Cartridge, start: number): Generator<Order> {
    const waiting = [start];
    const seen = new Set<number>();
    for (let from = waiting.pop(); from !== undefined; from = waiting.pop()) {
        if (seen.has(from) || seen.size >= MOST_SCRIPTS) continue;
        seen.add(from);
        const { orders, leads } = readBlock(rom, from);
        yield* orders;
        for (const to of leads) waiting.push(to);
    }
}

/* words to choose from: letters, then one byte says whether a script goes with them */
const WORDS_LEAD = 1;
function afterWords(rom: Cartridge, from: number, lead: (at: number) => void): number {
    let at = from;
    while (rom.byte(at) >= FIRST_LETTER) at++;
    if (rom.byte(at++) !== WORDS_LEAD) return at;
    lead(at);
    return at + POINTER;
}

/* made when somebody is asked to sell something; a healer uses the shops' marks for other things */
const SELLS = 224;

/**
 * The shop that goes with each keeper's script. They all share one more: a keeper's own makes a
 * mark, and the shared one opens the shop that goes with it.
 */
export function shopsOf(rom: Cartridge, scripts: readonly number[]): Map<number, number> {
    const marksIn = new Map<number, Set<number>>();
    const shopOfMark = new Map<number, number>();
    for (const script of new Set(scripts.filter(isScript))) {
        const marks = new Set<number>();
        for (const { order, at } of ordersOf(rom, script)) {
            if (order === ORDER.mark) marks.add(rom.word(at));
            if (order !== ORDER.jumpIfMarked) continue;
            const to = rom.long(at + 2);
            if (isScript(to) && ((rom.byte(to) << 8) | rom.byte(to + 1)) === ORDER.shop)
                shopOfMark.set(rom.word(at), rom.byte(to + 2));
        }
        if (marks.has(SELLS)) marksIn.set(script, marks);
    }
    const out = new Map<number, number>();
    for (const [script, marks] of marksIn) {
        const [shop, ...others] = new Set([...marks].flatMap(mark => shopOfMark.get(mark) ?? []));
        /* a script that could open several says too little */
        if (shop !== undefined && others.length === 0) out.set(script, shop);
    }
    return out;
}
