import type { Floor } from './gazetteer.js';

/*
 * Where on its floor each present lies, in words of ours, worked out from the cartridge: the floor by its name in the town or
 * cave, the side of it, and where two still read the same, which of them. thing-places.ts holds what this makes.
 */

const BLOCK_PX = 32;
interface Lying {
    readonly id: number;
    readonly x: number;
    readonly y: number;
}

/** Which side of its floor a spot lies on. */
const third = (at: number, from: number, across: number): 0 | 1 | 2 => {
    const part = (at - from * BLOCK_PX) / (across * BLOCK_PX);
    if (part < 1 / 3) return 0;
    return part < 2 / 3 ? 1 : 2;
};
export function sideOf({ room }: Floor, { x, y }: Pick<Lying, 'x' | 'y'>): string {
    const down = ['north', '', 'south'][third(y, room.top, room.down)] ?? '';
    const across = ['west', '', 'east'][third(x, room.left, room.across)] ?? '';
    if (down !== '' && across !== '') return `${down}-${across}`;
    return down || across || 'middle';
}

const COUNT = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
/* those on one side, told apart along the way they are furthest apart */
function apart(side: string, lying: readonly Lying[]): Array<[number, string]> {
    const [one, other] = lying;
    if (!one) return [];
    if (!other) return [[one.id, side]];
    const spread = (of: (l: Lying) => number): number =>
        Math.max(...lying.map(of)) - Math.min(...lying.map(of));
    const isAcross = spread(l => l.x) >= spread(l => l.y);
    const sorted = [...lying].sort((a, b) =>
        isAcross ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x,
    );
    return sorted.map(({ id }, i) => [
        id,
        `${side}, ${COUNT[i] ?? i + 1} from the ${isAcross ? 'west' : 'north'}`,
    ]);
}

/* its name without the town's: none out in the open, and a cave that has only a number keeps the whole */
function roomOf({ name, area }: Floor, which: string): string {
    const rest = name.startsWith(area) ? name.slice(area.length).replace(/^,? /, '') : name;
    if (/^\d+$/.test(rest)) return name;
    return `${rest.charAt(0).toUpperCase()}${rest.slice(1)}${which}`;
}

/* houses of one name: counted from the north by where their doors come out */
function whichOf(floor: Floor, floors: readonly Floor[]): string {
    const same = floors.filter(f => f.name === floor.name);
    if (same.length < 2) return '';
    const sorted = same.sort((a, b) => (a.doors[0]?.toY ?? 0) - (b.doors[0]?.toY ?? 0));
    return ` ${sorted.indexOf(floor) + 1} from the north`;
}

export function presentSpots(floors: readonly Floor[]): Map<number, string> {
    return new Map(
        floors.flatMap(floor => {
            const bySide = new Map<string, Lying[]>();
            for (const p of floor.people)
                if (p.present)
                    bySide.set(sideOf(floor, p), [...(bySide.get(sideOf(floor, p)) ?? []), p]);
            const room = roomOf(floor, whichOf(floor, floors));
            const isAlone = bySide.size === 1 && [...bySide.values()][0]?.length === 1;
            return [...bySide].flatMap(([side, lying]) =>
                apart(side, lying).map(([id, spot]): [number, string] => [
                    id,
                    room === '' ? spot : isAlone ? room : `${room}: ${spot}`,
                ]),
            );
        }),
    );
}
