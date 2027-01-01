import { ROM } from './addresses.js';
import { SPELL_NAMES } from './names.js';
import type { Rom } from './rom.js';

/*
 * How to beat an enemy, in our own words, from what the cartridge says of it. The story's own fights
 * have their own advice, written by hand.
 */

export const ELEMENTS = ['Fire', 'Ice', 'Bolt', 'Poison', 'Wind', 'Pearl', 'Earth', 'Water'] as const;
export const OF_FOE = {
    hp: 8,
    mp: 10,
    exp: 12,
    gp: 14,
    level: 16,
    nature: 18,
    /** the states it can't be put in, three bytes laid out as a spell's own */
    blocks: 20,
    absorbs: 23,
    immune: 24,
    weak: 25,
} as const;
/** what heals hurts it (C2/0BAF), and with its MP gone it dies (C2/1380) */
const NATURE = { diesWithoutMp: 0x01, undead: 0x80 } as const;

const SPELL_BYTES = 14;
const SPELL_STATES = 10;
/* the best first */
const HOLDS = ['Stop', 'Sleep', 'Slow'] as const;

export const elementsIn = (bits: number): string[] =>
    ELEMENTS.filter((_, i) => ((bits >> i) & 1) !== 0);

/** The first of the spells that hold an enemy back that this one doesn't shrug off. */
function holdOn(rom: Rom, at: number): string | undefined {
    const blocked = rom.part(at + OF_FOE.blocks, 3);
    return HOLDS.find(name => {
        const spell = ROM.spells + SPELL_NAMES.indexOf(name) * SPELL_BYTES + SPELL_STATES;
        const states = rom.part(spell, 3);
        return states.some(
            (bits, i) => bits !== 0 && (bits & (blocked[i] ?? 0)) === 0,
        );
    });
}

/** "Fire, Ice or Bolt". */
const inWords = (names: readonly string[], last: 'or' | 'and'): string =>
    names.length < 2
        ? names.join('')
        : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1) ?? ''}`;

/** None when nothing of its record is a way to beat it. */
export function tipFor(rom: Rom, at: number): string | undefined {
    const absorbs = rom.byte(at + OF_FOE.absorbs);
    const weak = elementsIn(rom.byte(at + OF_FOE.weak) & ~absorbs & ~rom.byte(at + OF_FOE.immune));
    const nature = rom.byte(at + OF_FOE.nature);
    const ways = [
        ...(weak.length > 0 ? [`${inWords(weak, 'or')} hurts it most.`] : []),
        ...((nature & NATURE.undead) !== 0 ? ['It is undead: what heals you hurts it.'] : []),
        ...((nature & NATURE.diesWithoutMp) !== 0 ? ['Take all its MP with Rasp and it falls.'] : []),
    ];
    const hasATrick = (nature & (NATURE.undead | NATURE.diesWithoutMp)) !== 0;
    const hold = hasATrick ? undefined : holdOn(rom, at);
    if (hold !== undefined) ways.push(`${hold} holds it back.`);
    if (ways.length === 0) return undefined;
    const heals = elementsIn(absorbs);
    if (heals.length > 0) ways.push(`Leave off ${inWords(heals, 'and')}: that heals it.`);
    return ways.join(' ');
}
