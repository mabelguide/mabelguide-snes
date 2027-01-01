import type { Cartridge } from '../console/rom.js';

/*
 * How to beat an enemy, in our own words, from what the cartridge says of it. The story's own fights
 * have their own advice, written by hand.
 */

/** Where each thing stands in an enemy's record of 16 bytes. */
export const OF_FOE = {
    hp: 0,
    speed: 2,
    attack: 3,
    defense: 4,
    magicAttack: 5,
    magicDefense: 6,
    chances: 11,
    nothing: 12,
    weak: 13,
} as const;
export const ELEMENTS = ['Ice', 'Thunder', 'Fire', 'Jump'] as const;
const ELEMENTS_FROM = 4;
/* the defense comes off a blow's harm point by point, and the magic defense off a move's */
const MUCH_MORE = 15;

export const elementsIn = (bits: number): Array<(typeof ELEMENTS)[number]> =>
    ELEMENTS.filter((_, i) => (bits >> (ELEMENTS_FROM + i)) & 1);

/** "Fire, ice or jumps", and whether that is more than one thing. */
function inWords(
    elements: ReadonlyArray<(typeof ELEMENTS)[number]>,
    last: 'or' | 'and',
): { readonly text: string; readonly isMany: boolean } {
    const words = elements.map(name => (name === 'Jump' ? 'jumps' : name.toLowerCase()));
    const end = words.at(-1) ?? '';
    const text = words.length < 2 ? end : `${words.slice(0, -1).join(', ')} ${last} ${end}`;
    return { text, isMany: end === 'jumps' || (last === 'and' && words.length > 1) };
}
const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** None when nothing of its record is a way to beat it. */
export function tipFor(rom: Cartridge, at: number): string | undefined {
    /* one with no HP takes no harm from blows at all */
    if (rom.word(at + OF_FOE.hp) === 0) return 'Blows do nothing to it. Use special moves.';
    const nothing = elementsIn(rom.byte(at + OF_FOE.nothing));
    const weak = elementsIn(rom.byte(at + OF_FOE.weak)).filter(name => !nothing.includes(name));
    const ways: string[] = [];
    if (weak.length > 0) {
        const { text, isMany } = inWords(weak, 'or');
        ways.push(`${capital(text)} ${isMany ? 'hurt' : 'hurts'} it twice as much.`);
    }
    /* hurt by no element: then its softness is no advice */
    const isProof = nothing.length === ELEMENTS.length;
    const gap = rom.byte(at + OF_FOE.defense) - rom.byte(at + OF_FOE.magicDefense);
    if (gap >= MUCH_MORE && !isProof) ways.push('It is hard against blows and soft against special moves.');
    if (gap <= -MUCH_MORE) ways.push('It is hard against special moves and soft against blows.');
    if (nothing.length > 0) {
        const { text, isMany } = inWords(nothing, 'and');
        ways.push(`Leave off ${text}: ${isMany ? 'they do' : 'it does'} nothing.`);
    }
    return ways.length > 0 ? ways.join(' ') : undefined;
}
