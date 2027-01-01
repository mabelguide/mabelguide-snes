import type { FoeRecord } from './foe-table.js';

/*
 * What is worth knowing of an ordinary enemy, in our own words: made of what the cartridge says it
 * may do, the worst first. The numbers are the game's own list of what can be done in a fight; what
 * each does is told by the routine it runs, which cartridge.test.ts holds the lists to.
 */

const within = (from: number, to: number): number[] =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i);

export interface Warning {
    readonly says: string;
    readonly does: ReadonlySet<number>;
}
const warning = (says: string, does: readonly number[]): Warning => ({ says, does: new Set(does) });

/* the two ways of falling that take somebody along */
const EXPLODES: ReadonlySet<number> = new Set([64, 65]);

/** What one starts a fight with, by the game's own number: what its tricks put up is numbered otherwise. */
export const STARTS_WITH: ReadonlyMap<number, string> = new Map([
    [1, 'It starts with a shield that PSI does nothing to: hit it until that is gone.'],
    [2, 'It starts with a shield that throws PSI back at you: hit it until that is gone.'],
    [3, 'It starts with a shield that halves your blows: PSI goes through it.'],
    [4, 'It starts with a shield that gives half of each blow back to you: use PSI.'],
]);

/** The worst first: a card has room for a few. */
export const WARNINGS: readonly Warning[] = [
    warning('It can turn one of you to diamond: beat it first.', [68, 228]),
    warning('It calls others to it: beat it first.', [62]),
    warning('It sows others like itself: beat it first.', [63]),
    warning('It can set a small ghost on one of you, which a healer takes off.', [76]),
    warning('Its spores put a mushroom on your head, and then you walk the wrong way: a healer takes it off.', [75]),
    warning('It can leave one of you numb, unable to do a thing.', [56, 57, 69, 203]),
    warning('It can poison you, which goes on after the fight.', [72, 73, 100, 205, 237]),
    warning('It can give you a cold, which goes on after the fight.', [74, 213, 241]),
    warning('It can make you sick, which goes on after the fight.', [71]),
    warning('It can send you to sleep.', [52, 77, 90, 208]),
    warning('It can make one of you hit your own side.', [58, 59, 84, 207]),
    warning('It can set you crying, and then your blows miss.', [78, 87, 206]),
    warning('It can keep one of you from using PSI.', [85]),
    warning('It can hold one of you fast for a turn.', [70, ...within(79, 83), 174, 204, ...within(209, 212), 242]),
    warning('It can stop time, and hits any of you over and over while it stands still.', [67]),
    warning('It can hit all of you at once, and hard.', [117, 118]),
    warning('It throws bombs, which hurt whoever stands by as well.', [101, 167, 168]),
    warning('It fires rockets.', [163]),
    warning('It calls down lightning: whoever has the Franklin badge sends it back.', [22, 23, 24, 92, 202, 274, 302, 305]),
    warning('It uses fire.', [14, 15, 16, 89, 91, 93, 94, 104]),
    warning('It uses ice.', [18, 19, 300, 303, 306]),
    warning('Its flashes can set you crying or worse.', [26, 27, 88, 201, 301, 304, 307]),
    warning('Its stars hit all of you.', [30, 31]),
    warning('It uses your own strongest kind of PSI, on all of you.', [10, 11, 12, 13]),
    warning('It steals from your bag.', [66]),
    warning('It takes your PP.', [54, 55, 95]),
    warning('It drinks your HP.', [161, 176]),
    warning('It can take shields off.', [160, 247, 248]),
    warning('It heals: put all you have into one at a time.', [32, 33, 99]),
    warning('It can put up a shield that halves your blows: PSI goes through it.', [40]),
    warning('It can put up a shield that gives half of each blow back to you: use PSI then.', [41]),
    warning('It can put up a shield that PSI does nothing to: hit it then.', [44]),
    warning('It can put up a shield that throws PSI back at you: hit it then.', [45, 47]),
    warning('It can lower your offense and your defense.', [98, 233, 234]),
    warning('It can lower your defense.', [50]),
    warning('It can lower your offense.', [232, 273]),
    warning('It can take the heart out of you: fewer great blows of yours.', [97, 229, 230, 231]),
    warning('It hits hard, and can hit twice.', [102]),
    warning('Now and then it hits much harder than the rest of the time.', [...within(105, 116), 225, 226, 227]),
    warning('It can make itself stronger.', [48, 96, 182, 183]),
];
/** What needs no word: plain blows, turns it wastes, what it does to itself, and the turns of a story. */
export const HARMLESS: ReadonlySet<number> = new Set([
    ...[4, ...within(215, 224), 238],
    ...[39, 86, 103, ...within(119, 134), 186, 235, 257, 260, ...within(264, 267)],
    ...[...within(243, 245), ...within(275, 278), 290, 308, 309, ...within(312, 317)],
]);
const IS_MADE_OF: ReadonlyMap<number, string> = new Map([
    [1, 'An insect: sprays hurt it.'],
    [2, 'Made of metal: a Rust promoter hurts it.'],
]);
const PLAIN = 'It only hits, or wastes its turn: Auto Fight will do.';
const MOST_LETTERS = 400;
const MOST_SAID = 5;

/** In all its shapes together: a name can stand for two that differ in what they do. */
export function tipFor(shapes: readonly FoeRecord[]): string {
    const does = new Set(shapes.flatMap(shape => shape.does));
    const [first] = shapes;
    const explodes = shapes.some(({ falls }) => EXPLODES.has(falls));
    const starts = first && STARTS_WITH.get(first.startsWith);
    const madeOf = first && IS_MADE_OF.get(first.type);
    const said = [
        ...(explodes ? ['It explodes as it falls: beat it last, with everybody well.'] : []),
        ...(starts === undefined ? [] : [starts]),
        ...WARNINGS.filter(w => [...does].some(n => w.does.has(n))).map(w => w.says),
    ].slice(0, MOST_SAID);
    const all = [...(said.length === 0 ? [PLAIN] : said), ...(madeOf === undefined ? [] : [madeOf])];
    while (all.join(' ').length > MOST_LETTERS) all.splice(-2, 1);
    return all.join(' ');
}
