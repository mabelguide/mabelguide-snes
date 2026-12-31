import { guard } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';

/*
 * How a map is put together. It has one or two layers, each a sheet of fields 128 across, and a
 * list of pieces laid on them in turn: rooms, stretches of ground, a door that opens later. Each
 * piece hangs on one of the story's marks.
 */

/** A layer's sheet is this wide, whatever the map uses of it. */
export const SHEET = 128;
const ENTRY_BYTES = 5;
const NEW_LAYER = 0xfe;
const PARTS_END = 0xf8;
const LAST_PART = 0xff;
const MOST_PARTS = 64;
const BANKS = [0xcd, 0xce, 0xcf, 0xcc] as const;

export interface Layer {
    readonly across: number;
    readonly down: number;
    /** the number of a block for each field, `SHEET` to a row */
    readonly fields: Uint8Array;
}

/** One entry of a map's list: which piece, where, and for which values of a mark. */
export interface Laid {
    readonly layer: 0 | 1;
    readonly flag: number;
    readonly least: number;
    readonly most: number;
    readonly piece: number;
    readonly x: number;
    readonly y: number;
}

/** What a mark of the story stands at. */
export type FlagOf = (flag: number) => number;

export function listOf(rom: Cartridge, map: number): Laid[] {
    const bank = ROM.pieces & 0xff0000;
    let at = bank | rom.word(ROM.pieces + map * 2);
    const end = bank | rom.word(ROM.pieces + map * 2 + 2);
    const out: Laid[] = [];
    let layer: 0 | 1 = 0;
    while (at < end) {
        const first = rom.byte(at);
        if (first >= NEW_LAYER) {
            layer = first === NEW_LAYER ? 0 : 1;
            at++;
        }
        const [flag, limits, low, column, row] = rom.part(at, ENTRY_BYTES);
        guard(
            flag !== undefined &&
                limits !== undefined &&
                low !== undefined &&
                column !== undefined &&
                row !== undefined,
            'half an entry of a map',
        );
        out.push({
            layer,
            flag,
            least: limits >> 4,
            most: limits & 15,
            piece: low | ((column & 1) << 8) | ((row & 1) << 9),
            x: column >> 1,
            y: row >> 1,
        });
        at += ENTRY_BYTES;
    }
    return out;
}

interface Part {
    readonly from: number;
    readonly size: number;
}

/** One sheet as its pieces are laid on it. */
class Sheet {
    readonly fields = new Uint8Array(SHEET * SHEET);
    size: { across: number; down: number } | null = null;

    constructor(private readonly rom: Cartridge) {}

    lay({ piece, x, y }: Pick<Laid, 'piece' | 'x' | 'y'>): void {
        const { rom } = this;
        const bank = BANKS[[0, 2, 4].filter(o => piece >= rom.word(ROM.pieceBanks + o)).length];
        guard(bank !== undefined, 'a piece in no bank');
        const start = (bank << 16) | rom.word(ROM.piecePlaces + piece * 2);
        const [wide, high] = [rom.byte(start), rom.byte(start + 1)];
        const [across, down] = [(wide >> 1) + 1, (high >> 1) + 1];
        /* the first piece of a layer is as big as the map */
        this.size ??= { across, down };
        let at = start + 2;
        const parts: Part[] = [];
        if (((wide | high) & 1) !== 0)
            for (let code = 0; code !== LAST_PART;) {
                parts.push({ size: rom.byte(at), from: at + 1 });
                at++;
                do code = rom.byte(at++);
                while (code < PARTS_END);
            }
        const waiting = this.unpack(at, { left: x, top: y, across, down });
        /* a part may have parts of its own, which wait their turn behind the others */
        for (let i = 0; i < waiting.length; i++) {
            guard(waiting.length <= MOST_PARTS, 'a piece with no end of parts');
            const spot = waiting[i];
            const part = spot && parts[spot.part];
            guard(part !== undefined, 'a part its piece does not have');
            /* spread-ok: the parts of one part, of which a piece has at most MOST_PARTS */
            waiting.push(
                ...this.unpack(part.from, {
                    left: spot?.x ?? 0,
                    top: spot?.y ?? 0,
                    across: (part.size & 15) + 1,
                    down: (part.size >> 4) + 1,
                }),
            );
        }
    }

    /** Fills a box from its packed fields, row by row; gives where small parts of it belong. */
    private unpack(
        from: number,
        box: { left: number; top: number; across: number; down: number },
    ): { part: number; x: number; y: number }[] {
        const { rom, fields } = this;
        const { across } = box;
        const total = across * box.down;
        const spots: { part: number; x: number; y: number }[] = [];
        const place = (n: number): number =>
            ((box.top + Math.floor(n / across)) * SHEET + box.left + (n % across)) %
            (SHEET * SHEET);
        const back = (n: number): number => fields[place(n)] ?? 0;
        let [at, n] = [from, 0];
        const put = (field: number): void => {
            if (n < total) fields[place(n)] = field;
            n++;
        };
        const copy = (count: number, distance: number): void => {
            for (let i = 0; i < count; i++) put(back(n - distance));
        };
        const count = (many: number, step: number): void => {
            for (let i = 0; i < many; i++) put(back(n - 1) + step);
        };
        while (n < total) {
            const code = rom.byte(at++);
            const low = code & 7;
            if (code < 0xc0) put(code);
            else if (code < 0xe0) {
                const field = back(n - ((code >> 3) & 3) - 1);
                for (let i = 0; i <= low; i++) put(field);
            } else if (code === 0xe0 || (code >= 0xe8 && code <= 0xf0)) {
                const more = rom.byte(at++);
                const many = (more & 0x7f) + 1;
                if (code === 0xe0) copy(many, (more & 0x80) === 0 ? across : across * 2);
                else if (code === 0xf0) count(many, (more & 0x80) === 0 ? 1 : -1);
                else copy(many, ((low << 1) | (more >> 7)) + 1);
            } else if (code < 0xe8) copy(low + 1, across);
            else if (code < PARTS_END) count(low + 1, 1);
            else {
                spots.push({
                    part: low,
                    x: box.left + (n % across),
                    y: box.top + Math.floor(n / across),
                });
                n++;
            }
        }
        return spots;
    }
}

/** A map's layers as they are while the marks stand so: one, or two. */
export function layersOf(
    rom: Cartridge,
    list: readonly Laid[],
    flagOf: FlagOf,
): [Layer | null, Layer | null] {
    const [one, two] = [new Sheet(rom), new Sheet(rom)];
    const sheets = [one, two];
    for (const laid of list) {
        const value = flagOf(laid.flag);
        if (value >= laid.least && value <= laid.most) sheets[laid.layer]?.lay(laid);
    }
    const layerOf = ({ size, fields }: Sheet): Layer | null => (size ? { ...size, fields } : null);
    return [layerOf(one), layerOf(two)];
}
