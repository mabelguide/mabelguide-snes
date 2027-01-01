import { FIRST_FIELD, MAPS, ROM } from './addresses.js';
import type { Gazetteer } from './gazetteer.js';
import type { Rom } from './rom.js';

/*
 * What the cartridge's own scripts do, and where he sets them off: for the tests, which hold the
 * guide's places to it. Each script is followed through its turns, its parts and the maps it goes to.
 * A script of a world has orders of its own, on foot and in the air.
 */

/** What starts a script: coming into a map, somebody he speaks to, or a spot he steps on. */
export interface Cause {
    readonly by: 'coming in' | 'person' | 'spot';
    readonly map: number;
    readonly x: number;
    readonly y: number;
}

type Mode = 'field' | 'foot' | 'air';
type At = readonly [pc: number, map: number, mode: Mode];

/* how many bytes each order of a field's scripts is, by length; not the ones of a length of their own */
const FIELD_BYTES: Record<number, string> = {
    1: '38 39 3a 3b 45 47 49 4a 4e 4f 54 5b 5c 75 7b 82 8e 8f 90 91 92 93 94 95 96 97 9a 9d a2 a6 a8 a9 aa ab ac ad ae af b1 bf de df e0 e1 e2 e3 e4 f7 f8 fa fb',
    2: '35 36 3d 3e 41 42 46 50 52 55 56 57 58 59 5a 62 63 77 78 7c 7d 80 81 86 87 8d 98 9b 9c a1 a7 b0 b4 b5 b8 b9 ba d0 d1 d2 d3 d4 d5 d6 d7 d8 d9 da db dc dd e7 f0 f2 f3 f4 f9',
    3: '37 3f 40 43 44 48 4b 4c 4d 5d 5e 5f 60 64 65 70 71 72 7e 7f 84 85 8b 8c bc ef f1',
    4: '51 53 61 79 88 89 8a 99 b2 bd e8 e9 ea eb f5 f6',
    5: '3c 7a b3 b7',
    6: '6c a0',
};
const fieldBytes = new Map(
    Object.entries(FIELD_BYTES).flatMap(([bytes, orders]) =>
        orders.split(' ').map(order => [parseInt(order, 16), Number(bytes)] as const),
    ),
);

const START = ROM.scripts;
const END = 0xce6000;
const ENTRY_SCRIPTS = 0xd1fa00;
const SCRIPT_BITS = 0x3ffff;
const MAP_BITS = 0x1ff;
const LAST_MAP = 0x1fd;
const RUNS_ITS_SCRIPT = 0x80;
const GOES_IN = 3;

interface Turn {
    readonly next: readonly At[];
    readonly marks?: number;
    readonly clears?: number;
    readonly fight?: number;
}

const script = (rom: Rom, at: number): number => START + (rom.long(at) & SCRIPT_BITS);

/** Going to another map, which both kinds of script do alike. */
function toMap(rom: Rom, pc: number): At[] {
    const to = rom.word(pc + 1) & MAP_BITS;
    if (to > LAST_MAP) return [];
    const isWorld = to < FIRST_FIELD;
    const how = (rom.byte(pc + 5) & GOES_IN) === 0 ? 'foot' : 'air';
    const entry: At[] =
        !isWorld && (rom.byte(pc + 5) & RUNS_ITS_SCRIPT) !== 0
            ? [[script(rom, ENTRY_SCRIPTS + to * 3), to, 'field']]
            : [];
    return [[pc + 6, to, isWorld ? how : 'field'], ...entry];
}

/** An order that goes elsewhere if so many marks are as it says: both ways may be taken. */
function ifSo(rom: Rom, [pc, map, mode]: At): Turn {
    const asked = 2 * ((rom.byte(pc) & 7) + 1);
    return {
        next: [
            [pc + 4 + asked, map, mode],
            [script(rom, pc + 1 + asked), map, mode],
        ],
    };
}

function worldTurn(rom: Rom, [pc, map, mode]: At): Turn {
    const order = rom.byte(pc);
    const on = (bytes: number): At => [pc + bytes, map, mode];
    if (order === 0xff) return { next: [] };
    if (order >= 0xb0 && order < 0xc0) return ifSo(rom, [pc, map, mode]);
    if (order === 0xd2 || order === 0xd3) return { next: toMap(rom, pc) };
    if (order === 0xc8) return { next: [on(3)], marks: rom.word(pc + 1) & 0x7fff };
    if (order === 0xe0) return { next: [on(2)] };
    if (mode === 'foot') {
        if (order === 0xd4) return { next: [on(4), [script(rom, pc + 1), map, mode]] };
        return { next: [on(order >= 0xc5 && order <= 0xc9 ? 3 : 1)] };
    }
    if (order >= 0xca && order <= 0xcf) return { next: [on(3)], fight: rom.byte(pc + 1) };
    if (order <= 0x80 || order === 0xc0) return { next: [on(2)] };
    return { next: [on((order >= 0xc1 && order <= 0xc9) || order === 0xde ? 3 : 1)] };
}

/* one that asks him to choose: an address for each answer, as many as are addresses */
function choices(rom: Rom, pc: number): number[] {
    const found: number[] = [];
    /* what follows them is mostly the first of what they lead to */
    const isNext = (at: number): boolean => found.includes(at);
    for (let at = pc + 1; rom.long(at) < END - START && !isNext(at); at += 3)
        found.push(START + rom.long(at));
    return found;
}

function fieldTurn(rom: Rom, [pc, map, mode]: At): Turn {
    const order = rom.byte(pc);
    const on = (bytes: number): At => [pc + bytes, map, mode];
    const go = (at: number): At => [script(rom, pc + at), map, mode];
    /* what one of the people does, all its orders after its length */
    if (order < 0x35) return { next: [on(2 + (rom.byte(pc + 1) & 0x7f))] };
    if (order >= 0xc0 && order <= 0xcf) return ifSo(rom, [pc, map, mode]);
    if (order >= 0xd0 && order <= 0xdd) {
        const mark = ((order - 0xd0) >> 1) * 0x100 + rom.byte(pc + 1);
        return { next: [on(2)], ...(order % 2 === 0 ? { marks: mark } : { clears: mark }) };
    }
    switch (order) {
        case 0xfe:
        case 0xff:
            return { next: [] };
        case 0x4c:
        case 0x4d:
            return { next: [on(3)], fight: rom.byte(pc + 1) };
        case 0x6a:
        case 0x6b:
            return { next: toMap(rom, pc) };
        case 0x73:
        case 0x74:
            return { next: [on(5 + rom.byte(pc + 3) * rom.byte(pc + 4))] };
        case 0xb2:
        case 0xbd:
            return { next: [on(4), go(1)] };
        case 0xb3:
        case 0xb7:
            return { next: [on(5), go(2)] };
        case 0xb6:
            return { next: choices(rom, pc).map(at => [at, map, mode]) };
        case 0xbe: {
            const count = rom.byte(pc + 1);
            return {
                next: [on(2 + 3 * count), ...Array.from({ length: count }, (_, i) => go(2 + 3 * i))],
            };
        }
        default: {
            const bytes = fieldBytes.get(order);
            /* no order of the game: the walk has come to what is no script */
            return { next: bytes === undefined ? [] : [on(bytes)] };
        }
    }
}

const PAIRS = 0xcf5000;
const FOES_A_BATTLE = 6;

/** Whom each of a pair of battles is against, one or other of which a script's fight is. */
export function foesOfFight(rom: Rom, fight: number): ReadonlySet<number> {
    const found = new Set<number>();
    for (const half of [0, 2]) {
        const battle = ROM.battles + (rom.word(PAIRS + fight * 4 + half) & 0x3ff) * 15;
        for (let i = 0; i < FOES_A_BATTLE; i++)
            if (((rom.byte(battle + 1) >> i) & 1) !== 0)
                found.add(rom.byte(battle + 2 + i) | (((rom.byte(battle + 14) >> i) & 1) << 8));
    }
    return found;
}

/* the scripts a new game begins with */
const NEW_GAME = [0xca0000, 0xca5e33];
/* no order is longer */
const LONGEST = 0x82;
/* no one cause in the game sets more than 41: a walk that strayed sets over 600 */
const MOST_MARKS = 100;

export class Scripts {
    private readonly marks = new Map<number, Cause[]>();
    private readonly cleared = new Map<number, Cause[]>();
    /** Causes whose walk came to what is no script, and then to scripts all over: they tell nothing. */
    readonly strayed: Cause[] = [];
    private readonly fights = new Map<number, Cause[]>();
    /** which bytes of the scripts some cause that didn't stray came past */
    private readonly read = new Uint8Array(END - START);

    constructor(
        private readonly rom: Rom,
        gazetteer: Gazetteer,
    ) {
        for (const map of gazetteer.maps.keys()) {
            const entry = script(rom, ENTRY_SCRIPTS + map * 3);
            this.follow([entry, map, 'field'], { by: 'coming in', map, x: -1, y: -1 });
            for (let at = rom.at(ROM.people, map); at + 9 <= rom.at(ROM.people, map + 1); at += 9) {
                const [x, y] = [rom.byte(at + 4) & 0x7f, rom.byte(at + 5) & 0x3f];
                /* some stand in no room: no player meets them */
                if (gazetteer.placeAt(map, x, y))
                    this.follow([script(rom, at), map, 'field'], { by: 'person', map, x, y });
            }
            this.spots(map, 'field');
        }
        for (const world of [0, 1]) this.spots(world, 'foot');
    }

    /**
     * Also what no player is known to set off: people who stand in no room, maps the game leaves out, what a world
     * begins with and what a new game does. Before a mark is said to be set in one room alone, they are asked too.
     */
    withTheRest(gazetteer: Gazetteer): this {
        const nowhere = { by: 'person', map: -1, x: 0, y: 0 } as const;
        for (const at of NEW_GAME) this.follow([at, 3, 'field'], nowhere);
        for (let map = 0; map < MAPS; map++) {
            if (!gazetteer.maps.has(map))
                this.follow([script(this.rom, ENTRY_SCRIPTS + map * 3), map, map < 3 ? 'foot' : 'field'], nowhere);
            for (let at = this.rom.at(ROM.people, map); at + 9 <= this.rom.at(ROM.people, map + 1); at += 9) {
                const [x, y] = [this.rom.byte(at + 4) & 0x7f, this.rom.byte(at + 5) & 0x3f];
                if (!gazetteer.placeAt(map, x, y)) this.follow([script(this.rom, at), map, 'field'], nowhere);
            }
            if (map > 1 && !gazetteer.maps.has(map)) this.spots(map, 'field');
        }
        return this;
    }

    private spots(map: number, mode: Mode): void {
        const end = this.rom.at(ROM.triggers, map + 1);
        for (let at = this.rom.at(ROM.triggers, map); at + 5 <= end; at += 5) {
            const [x, y] = [this.rom.byte(at), this.rom.byte(at + 1)];
            this.follow([script(this.rom, at + 2), map, mode], { by: 'spot', map, x, y });
        }
    }

    private follow(from: At, cause: Cause): void {
        const seen = new Set<string>();
        const ahead: At[] = [from];
        const marks = new Set<number>();
        const cleared = new Set<number>();
        const foes = new Set<number>();
        const read: Array<readonly [from: number, to: number]> = [];
        for (let at = ahead.pop(); at; at = ahead.pop()) {
            const key = at.join();
            if (seen.has(key) || at[0] < START || at[0] >= END) continue;
            seen.add(key);
            const turn = at[2] === 'field' ? fieldTurn(this.rom, at) : worldTurn(this.rom, at);
            const [[on] = [0]] = turn.next;
            /* one that ends it, or only goes elsewhere, is counted by its first byte */
            read.push([at[0], on > at[0] && on - at[0] <= LONGEST ? on : at[0] + 1]);
            if (turn.marks !== undefined) marks.add(turn.marks);
            if (turn.clears !== undefined) cleared.add(turn.clears);
            if (turn.fight !== undefined)
                for (const foe of foesOfFight(this.rom, turn.fight)) foes.add(foe);
            ahead.push(...turn.next);
        }
        if (marks.size > MOST_MARKS) return void this.strayed.push(cause);
        for (const [from, to] of read) this.read.fill(1, from - START, to - START);
        for (const mark of marks) note(this.marks, mark, cause);
        for (const mark of cleared) note(this.cleared, mark, cause);
        for (const foe of foes) note(this.fights, foe, cause);
    }

    /** What sets this mark of the story. */
    marking(mark: number): readonly Cause[] {
        return this.marks.get(mark) ?? [];
    }

    /** What clears it. */
    clearing(mark: number): readonly Cause[] {
        return this.cleared.get(mark) ?? [];
    }

    /**
     * Where else the bytes of an order that sets it stand, in what no cause came past: the script of a new game, one
     * left over, or no order at all. While there is one, somebody else may set the mark.
     */
    settingUnread(mark: number): number[] {
        const [low, high] = [mark & 0xff, mark >> 8];
        const found: number[] = [];
        for (let at = START; at < END - 2; at++) {
            if (this.read[at - START] !== 0 || this.rom.byte(at + 1) !== low) continue;
            const order = this.rom.byte(at);
            if (order === 0xd0 + 2 * high || (order === 0xc8 && (this.rom.byte(at + 2) & 0x7f) === high))
                found.push(at);
        }
        return found;
    }

    /** What begins a fight with this enemy. */
    fighting(foe: number): readonly Cause[] {
        return this.fights.get(foe) ?? [];
    }
}

function note(into: Map<number, Cause[]>, key: number, cause: Cause): void {
    const causes = into.get(key);
    if (!causes) into.set(key, [cause]);
    else causes.push(cause);
}

/* who stands somewhere as a new game begins: a bit for each of the marks from 0x300 on */
const STANDS_FIRST = 0xc0e0a0;
const FIRST_OF_THEM = 0x300;
export const standsAtFirst = (rom: Rom, mark: number): boolean =>
    ((rom.byte(STANDS_FIRST + ((mark - FIRST_OF_THEM) >> 3)) >> (mark & 7)) & 1) !== 0;
