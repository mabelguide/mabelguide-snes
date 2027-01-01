import type { Cartridge } from '../console/rom.js';
import { readBlock } from './scripts.js';

/*
 * Every way through somebody's script, for a test that asks when a thing is given or taken: which marks were asked about on
 * the way there and how each stood, and which are made on that way from first to last.
 */

const SCRIPTS = { from: 0xc50000, to: 0xf00000 } as const;
const ORDER = {
    end: 0x02,
    make: 0x04,
    clear: 0x05,
    ifMarked: 0x06,
    ask: 0x07,
    call: 0x08,
    choose: 0x09,
    jump: 0x0a,
    words: 0x1902,
    unless: 0x1b02,
    when: 0x1b03,
    chooseAfter: 0x1fc0,
} as const;
const FIRST_LETTER = 0x20;
const MOST_STEPS = 400_000;

export interface Way {
    /** the thing in the order */
    readonly thing: number;
    /** the marks asked about before it, as they stood when he spoke up */
    readonly asked: ReadonlyMap<number, boolean>;
    /** those made by the end of this way */
    readonly made: ReadonlySet<number>;
    /** every order on it, from first to last */
    readonly orders: ReadonlySet<number>;
}

interface At {
    readonly at: number;
    /** where to go on once a called script ends */
    readonly back: readonly number[];
    /** how the marks asked about stood at first */
    readonly asked: ReadonlyMap<number, boolean>;
    /** how those changed on the way stand now */
    readonly now: ReadonlyMap<number, boolean>;
    /** the mark the last answer is about, if it is about one */
    readonly answer: number | null;
    readonly found: ReadonlyArray<Pick<Way, 'thing' | 'asked'>>;
    /** each place passed, where it was called from and the marks as they were: a loop that changes none is gone round once */
    readonly been: ReadonlySet<string>;
    readonly passed: ReadonlySet<number>;
}

const isScript = (at: number): boolean => at >= SCRIPTS.from && at < SCRIPTS.to;

export function waysTo(rom: Cartridge, start: number, orders: readonly number[]): Way[] {
    const ways: Way[] = [];
    const waiting: At[] = [
        { at: start, back: [], asked: new Map(), now: new Map(), answer: null, found: [], been: new Set(), passed: new Set() },
    ];
    let steps = 0;
    for (let w = waiting.pop(); w !== undefined; w = waiting.pop()) {
        if (++steps > MOST_STEPS) throw new Error(`the script at ${start.toString(16)} has too many ways`);
        const here = `${[w.at, ...w.back].join()} ${[...w.now].join()}`;
        const finish = ({ found, now, passed }: Pick<At, 'found' | 'now' | 'passed'>): void => {
            const made = new Set([...now].flatMap(([mark, is]) => (is ? [mark] : [])));
            for (const f of found) ways.push({ ...f, made, orders: passed });
        };
        /* round again: the way out of the loop is a way of its own */
        if (w.been.has(here)) continue;
        if (!isScript(w.at)) {
            finish(w);
            continue;
        }
        walk(rom, { ...w, been: new Set([...w.been, here]) }, orders, next => waiting.push(next), finish);
    }
    const seen = new Map(ways.map(w => [`${w.thing} ${[...w.asked].join()} ${[...w.made].join()} ${[...w.orders].join()}`, w]));
    return [...seen.values()];
}

function walk(
    rom: Cartridge,
    from: At,
    orders: readonly number[],
    go: (next: At) => void,
    finish: (end: Pick<At, 'found' | 'now' | 'passed'>) => void,
): void {
    let { answer, asked, now, found } = from;
    const passed = new Set(from.passed);
    const block = readBlock(rom, from.at);
    for (const { order, at } of block.orders) {
        passed.add(order);
        const next = (to: number, more: Partial<At> = {}): void =>
            go({ ...from, at: to, answer, asked, now, found, passed: new Set(passed), ...more });
        /* both ways on, or the one that what is known leaves */
        const split = (mark: number, to: number, jumpsWhen: boolean): boolean => {
            const known = now.get(mark) ?? asked.get(mark);
            if (known === jumpsWhen) {
                next(to);
                return false;
            }
            if (known !== undefined) return true;
            next(to, { asked: new Map([...asked, [mark, jumpsWhen]]) });
            asked = new Map([...asked, [mark, !jumpsWhen]]);
            return true;
        };
        if (orders.includes(order)) found = [...found, { thing: rom.byte(at + 1), asked }];
        switch (order) {
            case ORDER.end: {
                const [to, ...back] = from.back;
                if (to === undefined) finish({ found, now, passed });
                else next(to, { back });
                return;
            }
            case ORDER.make:
            case ORDER.clear:
                now = new Map([...now, [rom.word(at), order === ORDER.make]]);
                break;
            case ORDER.ask:
                answer = rom.word(at);
                break;
            case ORDER.ifMarked:
                if (!split(rom.word(at), rom.long(at + 2), true)) return;
                break;
            case ORDER.unless:
            case ORDER.when:
                if (answer === null) next(rom.long(at));
                else if (!split(answer, rom.long(at), order === ORDER.when)) return;
                break;
            case ORDER.call:
                next(rom.long(at), { back: [at + 4, ...from.back] });
                return;
            case ORDER.choose:
            case ORDER.chooseAfter:
                for (let i = 0; i < rom.byte(at); i++) next(rom.long(at + 1 + i * 4));
                answer = null;
                break;
            case ORDER.words: {
                let end = at;
                while (rom.byte(end) >= FIRST_LETTER) end++;
                if (rom.byte(end) === 1) next(rom.long(end + 1));
                answer = null;
                break;
            }
            case ORDER.jump:
                next(rom.long(at));
                return;
            default:
                /* an answer of its own, for all this knows */
                answer = null;
        }
    }
    finish({ found, now, passed });
}
