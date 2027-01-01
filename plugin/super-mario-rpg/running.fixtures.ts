import { Bytes, type GameState } from '@mabelguide/sdk';
import type { GameMemory } from '@mabelguide/sdk/plugin';
import type { Standing } from './around.js';
import { ALL_GROUPS, type EvidenceGroup } from './evidence.js';
import { US_BUILD } from './game-id.js';
import { sourceFor } from './source.js';

/*
 * A running game, made up: the console's memory, the chip's and the cartridge's, with what a test
 * puts in them, and every read that was asked. The addresses are written out, not the reader's
 * own, so a slip in its table shows. The field's own figures and those a fight keeps for it are
 * seeded apart, so a test tells which were read.
 */

const PART = { field: 0xc00283, pages: 0xc300df, fight: 0xc20656, parade: 0xffa4e2 } as const;
const EMPTY = 0xff;

const AREAS = [
    { from: 0x7e0000, bytes: 0x20000 },
    { from: 0x3000, bytes: 0x800 },
    { from: 0x400000, bytes: 0x8000 },
] as const;

export class FakeGame {
    readonly reads: number[] = [];
    /** the read, counted from 0, that fails */
    failing = -1;
    /** called before each read is answered */
    onRead: (read: number) => void = () => {};
    private readonly areas = AREAS.map(area => ({ ...area, data: new Uint8Array(area.bytes) }));
    private readonly session;

    constructor(tracked: ReadonlySet<EvidenceGroup> = ALL_GROUPS) {
        this.walking();
        this.room(16);
        this.party(0);
        this.member(0, { level: 1, hp: 20, maxHp: 20 });
        this.fill(0x7ff864, 75, EMPTY);
        this.at(0x402000, 383, 280);
        this.at(0x7f6000, 1, 1);
        for (let place = 0; place < 8; place++) this.foe(place, 0xff, 9, 9, 0x80);
        this.session = sourceFor(tracked).createSession(this.memory);
    }

    put(address: number, ...bytes: number[]): void {
        const area = this.areaOf(address);
        area.data.set(bytes, address - area.from);
    }
    word(address: number, value: number): void {
        this.put(address, value & 0xff, value >> 8);
    }
    fill(address: number, length: number, value: number): void {
        this.put(address, ...Array.from({ length }, () => value));
    }

    private part(part: keyof typeof PART): void {
        const at = PART[part];
        this.put(0x7e0009, at & 0xff, (at >> 8) & 0xff, at >> 16);
    }
    walking(): void {
        this.part('field');
        this.light(1);
    }
    /** one of the pages: 0 the files, 1 the menu, 2 the world's map, and so on */
    page(page: number): void {
        this.part('pages');
        this.put(0x7e0058, page);
    }
    /** a fight begins: the field's figures are put away first, and its place is used for others */
    fight(isSetUp = true): void {
        for (const [from, to, length] of [
            [0x402000, 0x7f6000, 9],
            [0x403040, 0x7f7040, 0xc0],
            [0x403d80, 0x7f76b0, 32],
        ] as const) {
            const { data, from: start } = this.areaOf(from);
            this.put(to, ...data.slice(from - start, from - start + length));
            this.fill(from, length, 0x77);
        }
        this.part('fight');
        this.light(0);
        this.put(0x7e0701, isSetUp ? 0x80 : 0);
    }
    parade(): void {
        this.part('parade');
    }
    demo(isOn: boolean): void {
        this.put(0x7e0042, isOn ? 1 : 0);
    }
    light(light: number): void {
        this.put(0x3180, light);
    }
    /** the room, with a bit of something else above its nine */
    room(room: number): void {
        this.word(0x3030, room | 0x8000);
    }
    party(...who: number[]): void {
        this.fill(0x3033, 5, 0);
        this.put(0x3032, who.length, ...who);
    }
    /** a spot in pixels, at one of the two places it is kept */
    at(address: number, x: number, y: number, height = 0, way = 2): void {
        this.word(address, x * 16);
        this.word(address + 2, y * 16);
        this.word(address + 4, height * 16);
        this.put(address + 8, way | 0xc0);
    }
    member(
        who: number,
        has: { level: number; hp: number; maxHp: number; worn?: readonly [number, number, number] },
    ): void {
        const at = 0x7ff800 + who * 20;
        this.put(at, has.level);
        this.word(at + 1, has.hp);
        this.word(at + 3, has.maxHp);
        this.put(at + 12, ...(has.worn ?? [EMPTY, EMPTY, EMPTY]));
    }
    fighter(place: number, who: number, hp: number): void {
        this.put(0x7efa80 + place * 128 + 1, who);
        this.word(0x7efa80 + place * 128 + 0x11, hp);
    }

    /** somebody in the room beside him, in the order the game lists them; a spot in pixels */
    thing(place: number, has: Partial<Omit<Standing, 'place'>>): void {
        const at = 0x4022a0 + place * 0x60;
        const { x = 0, y = 0, height = 0, way = 2, isShown = true, kind = 0, sprite = 0x3ff } = has;
        this.at(at, x, y, height, way);
        this.put(at + 7, isShown ? 0x80 : 0x7f);
        this.put(at + 0x20, place + 1);
        this.word(0x3490 + (place + 1) * 12, sprite);
        this.put(at + 0x58, kind | 0xf0);
        this.word(at + 0x52, (has.event ?? 0) | 0xf000);
        if (has.pack !== undefined) this.put(at + 0x53, has.pack);
        this.put(at + 0x59, ((has.starts ?? 0) << 4) | 0xf);
        this.put(0x3100, place + 1);
    }
    foe(place: number, foe: number, left: number, full: number, state = 0): void {
        const at = 0x7efc00 + place * 128;
        this.put(at, state, foe);
        this.word(at + 0x11, left);
        this.word(at + 0x13, full);
    }

    readonly memory: GameMemory = {
        buildId: US_BUILD,
        commandLine: [],
        moduleBase: 0n,
        read: (address, length) => {
            const n = this.reads.push(Number(address)) - 1;
            if (n === this.failing) return null;
            this.onRead(n);
            const area = this.areaOf(Number(address));
            const from = Number(address) - area.from;
            return new Bytes(area.data.slice(from, from + length));
        },
        isValidRange: () => true,
        resolveSymbol: () => null,
        refreshMappings: () => {},
    };

    look(): GameState | null {
        return this.session?.poll() ?? null;
    }

    private areaOf(address: number) {
        const area = this.areas.find(
            ({ from, bytes }) => address >= from && address < from + bytes,
        );
        if (!area) throw new Error(`nothing is at ${address.toString(16)}`);
        return area;
    }
}
