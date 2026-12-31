import { FAR_END, fakeCartridge, FIRST } from './cartridge.fixtures.js';

/*
 * Two enemies with a life of their own, for the made-up cartridge: its routines are a few
 * instructions written here, and do what the game's do as far as a picture needs.
 */

export const GEEMER = 0xdcff;
export const GREY_GEEMER = 0xdd3f;
export const RIDLEY = 0xe17f;
const [RETURN, LOAD, STORE] = [0x6b, 0xa9, 0x8f];
const [MAKE, BEGIN, CHOOSE, ACT] = [0xa08a1e, 0xa08a9e, 0xa08eb6, 0xa08fd4];
const FIRST_SLOT = 0x7e0f78;
const SLOT_BYTES = 0x40;
/* where the tiles made ready end up, among those living things are drawn with */
const THEIR_FIRST_TILE = 0xc0;

const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);
const wide = (value: number) => [value & 0xff, value >> 8];

/** Puts words where a list of work RAM's own places says, and goes back. */
const puts = (...words: ReadonlyArray<readonly [address: number, value: number]>): number[] => [
    ...words.flatMap(([address, value]) => [
        LOAD,
        ...wide(value),
        STORE,
        ...wide(address & 0xffff),
        address >> 16,
    ]),
    RETURN,
];

export interface FakeRecord {
    readonly health?: number;
    readonly touch?: number;
    /** what each of the 22 ways does to it; left out, the list most have */
    readonly hurts?: readonly number[];
}

export class LivingCartridge {
    readonly bytes = fakeCartridge();

    words(address: number, ...list: number[]): void {
        this.bytes.set(list.flatMap(wide), at(address));
    }

    /** Has a room with one state more than its usual choose that one by a check with nothing after it. */
    chosenBy(room: number, check: number): void {
        const head = at((0x8f0000 | room) + 11);
        const state = this.bytes.slice(head + 3, head + 5);
        /* the event's number goes, so the usual state comes a byte sooner */
        this.bytes.copyWithin(head + 4, head + 5, head + 5 + 2 + 26);
        this.bytes.set([...wide(check), ...state], head);
    }

    record(kind: number, { health = 15, touch = 5, hurts }: FakeRecord = {}): void {
        /* its colours are red from the second on, in its own bank */
        this.words(0xa00000 | (kind + 2), 0xa000, health, touch);
        this.bytes.set([0xa3], at(0xa00000 | (kind + 0xc)));
        this.words(0xa3a000, 0, ...new Array<number>(15).fill(0x001f));
        if (!hurts) return;
        const list = 0xa000 + (kind & 0xff);
        this.words(0xa00000 | (kind + 0x3c), list);
        this.bytes.set(hurts, at(0xb40000 | list));
    }

    /** Who is in a room, all of whom bring colours of their own: one such list for every room. */
    lives(room: number, ...kinds: number[]): void {
        kinds.forEach((kind, i) => this.words((0xa10000 | room) + i * 16, kind, 100, 100));
        this.words((0xa10000 | room) + kinds.length * 16, 0xffff);
        if (kinds.length === 0) return;
        kinds.forEach((kind, i) => this.words(0xb4d000 + i * 4, kind, 1 + i));
        this.words(0xb4d000 + kinds.length * 4, 0xffff);
    }

    /** What the game's routines do here: make the tiles, then show each as `drawings` has it. */
    acts(drawings: ReadonlyArray<{ kind: number; parts: number; more?: number }>): void {
        /* tile 1 of theirs is all of colour 1: 32 bytes, the first of each pair of lines set */
        const tile = Array.from({ length: 8 }, (_, i) => [0x7e7020 + i * 2, 0x00ff] as const);
        this.bytes.set(puts(...tile), at(MAKE));
        this.bytes.set(puts(), at(BEGIN));
        this.bytes.set(puts(), at(CHOOSE));
        const slots = drawings.flatMap(({ kind, parts, more = 0 }, i) => {
            const slot = FIRST_SLOT + i * SLOT_BYTES;
            return [
                [slot, kind],
                [slot + 0x10, more],
                [slot + 0x16, parts],
                [slot + 0x1e, (1 + i) << 9],
                [slot + 0x20, THEIR_FIRST_TILE],
                [slot + 0x2e, 0xa3],
            ] as const;
        });
        this.bytes.set(puts(...slots), at(ACT));
    }
}

/** A room with two kinds in it, one drawn as it is and one in parts, and one with the first. */
export function livingCartridge(): LivingCartridge {
    const cart = new LivingCartridge();
    cart.lives(FIRST, GEEMER, GREY_GEEMER);
    cart.lives(FAR_END);
    cart.record(GEEMER);
    cart.record(GREY_GEEMER);
    /* two tiles side by side, the second turned; and the same, a tile further down */
    cart.words(0xa3b000, 2);
    cart.bytes.set([0xf8, 0x01, 0xf8, 0x01, 0x20, 0x00, 0x00, 0xf8, 0x01, 0x60], at(0xa3b002));
    cart.words(0xa3b100, 2, 0, 0, 0xb000, 0, 0, 8, 0xb000, 0);
    cart.acts([
        { kind: GEEMER, parts: 0xb000 },
        { kind: GREY_GEEMER, parts: 0xb100, more: 4 },
    ]);
    return cart;
}
