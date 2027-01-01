import type { Cartridge } from '../console/rom.js';
import { FOE, ROM } from './addresses.js';
import type { Gazetteer } from './gazetteer.js';
import { BLOCK_PX, BLOCKS_ACROSS, BLOCKS_DOWN } from './sheet.js';

/* What the cartridge knows of each enemy, and where each of them walks about. */

const DOES = 5;
const RESISTS = 5;
/* a thing is dropped once in 128 fights at the least, and each step further twice as often */
const RAREST = 1 / 128;
/* the one way of walking about that never turns from him however strong he is: who stands stock still */
const WALKS_ABOUT = { from: 20, to: 31 } as const;

export interface FoeRecord {
    readonly type: number;
    readonly picture: number;
    readonly colours: number;
    readonly hp: number;
    readonly experience: number;
    readonly money: number;
    readonly level: number;
    readonly offense: number;
    readonly defense: number;
    /** PSI Fire, PSI Freeze, flashes, paralysis, hypnosis: 0 is all of it, 3 next to none */
    readonly resists: readonly number[];
    /** the numbers of what it may do in a fight, and of what it does as it falls: 0 for nothing */
    readonly does: readonly number[];
    readonly falls: number;
    readonly startsWith: number;
    readonly drop: { readonly thing: number; readonly chance: number } | null;
    /** whether it turns and runs from somebody far stronger */
    readonly flees: boolean;
}

export function foeRecord(rom: Cartridge, number: number): FoeRecord {
    const at = ROM.foes + number * FOE.bytes;
    const does = Array.from({ length: DOES }, (_, i) => rom.word(at + FOE.does + i * 2));
    const thing = rom.byte(at + FOE.drop);
    const walks = rom.word(at + FOE.walks);
    return {
        type: rom.byte(at + FOE.type),
        picture: rom.word(at + FOE.picture),
        colours: rom.byte(at + FOE.colours),
        hp: rom.word(at + FOE.hp),
        experience: rom.word(at + FOE.experience) + rom.word(at + FOE.experience + 2) * 0x10000,
        money: rom.word(at + FOE.money),
        level: rom.byte(at + FOE.level),
        offense: rom.word(at + FOE.offense),
        defense: rom.word(at + FOE.defense),
        resists: [...rom.part(at + FOE.resists, RESISTS)],
        does: does.slice(0, DOES - 1),
        falls: does[DOES - 1] ?? 0,
        startsWith: rom.byte(at + FOE.startsWith),
        drop:
            thing === 0
                ? null
                : { thing, chance: RAREST * 2 ** rom.byte(at + FOE.dropRate) },
        flees: walks >= WALKS_ABOUT.from && walks <= WALKS_ABOUT.to,
    };
}

const FIGHT_BYTES = 8;
const IN_FIGHT_BYTES = 3;
const LIST_ENDS = 0xff;

/** Who is in a fight, by its number: those who may be called in as well. */
export function foesInFight(rom: Cartridge, fight: number): number[] {
    const out: number[] = [];
    for (let at = rom.long(ROM.fights + fight * FIGHT_BYTES); rom.byte(at) !== LIST_ENDS; at += IN_FIGHT_BYTES)
        out.push(rom.word(at + 1));
    return out;
}

/** Where an enemy walks about. */
export interface Home {
    readonly foe: number;
    readonly area: string;
    /** the mark from which on it does; null where it always has */
    readonly from: number | null;
}

const SQUARE_PX = 64;
const ACROSS = (BLOCKS_ACROSS * BLOCK_PX) / SQUARE_PX;
const DOWN = (BLOCKS_DOWN * BLOCK_PX) / SQUARE_PX;
/* a list is for eight throws of a die: each fight in it has some of them */
const THROWS = 8;
const FIGHT_IN_LIST_BYTES = 3;

/* two lists at the most: who walks there, and who does once a mark is made */
function* wildIn(rom: Cartridge, list: number): Generator<{ foe: number; from: number | null }> {
    const start = rom.long(ROM.wildLists + list * 4);
    const mark = rom.word(start);
    let at = start + 4;
    for (const [i, from] of [null, mark].entries()) {
        /* with no chance at all there is no list */
        if (rom.byte(start + 2 + i) === 0) continue;
        for (let thrown = 0; thrown < THROWS; at += FIGHT_IN_LIST_BYTES) {
            thrown += rom.byte(at);
            for (const foe of foesInFight(rom, rom.word(at + 1))) yield { foe, from };
        }
    }
}

export function homesOf(gazetteer: Gazetteer): Home[] {
    const { rom } = gazetteer.world;
    const lists = new Map<number, Set<string>>();
    for (let y = 0; y < DOWN; y++)
        for (let x = 0; x < ACROSS; x++) {
            const list = rom.word(ROM.wild + (y * ACROSS + x) * 2);
            /* a square in the black between rooms, where nobody walks */
            const area = list === 0 ? undefined : areaIn(gazetteer, x * SQUARE_PX, y * SQUARE_PX);
            if (area !== undefined) lists.set(list, (lists.get(list) ?? new Set()).add(area));
        }
    const homes = new Map<string, Home>();
    for (const [list, areas] of lists)
        for (const { foe, from } of wildIn(rom, list))
            for (const area of areas) homes.set(`${foe} ${area} ${from}`, { foe, area, from });
    return [...homes.values()];
}

/* the room of any of the four blocks of a square */
function areaIn(gazetteer: Gazetteer, x: number, y: number): string | undefined {
    for (const [dx, dy] of [
        [0, 0],
        [BLOCK_PX, 0],
        [0, BLOCK_PX],
        [BLOCK_PX, BLOCK_PX],
    ] as const) {
        const floor = gazetteer.at(x + dx, y + dy);
        if (floor) return floor.area;
    }
    return undefined;
}
