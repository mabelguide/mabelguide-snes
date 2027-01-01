import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';

/*
 * How to beat an enemy, in our own words, from what the cartridge says of it: what hurts it twice as
 * much, what holds it, and what its blows do to you.
 */

export const FOE_BYTES = 29;
/** Where each thing stands in an enemy's record. */
export const OF_FOE = {
    level: 0,
    hp: 1,
    mp: 3,
    strength: 4,
    evade: 8,
    defence: 9,
    magicEvade: 11,
    magicDefence: 12,
    family: 14,
    elements: 15,
    exp: 16,
    guards: 20,
    weapons: 23,
    money: 27,
} as const;
const WEAPON_BYTES = 12;
const OF_WEAPON = { ailments: 9, chance: 11 } as const;

export const ELEMENTS = [
    'Earth',
    'Wind',
    'Water',
    'Fire',
    'Dark',
    'Light',
    'Moon',
    'Wood',
] as const;
export type Element = (typeof ELEMENTS)[number];
const UNDEAD = 0x20;

export const elementsIn = (bits: number): Element[] => ELEMENTS.filter((_, i) => (bits >> i) & 1);
/** The elements go in pairs, each weak to the other: none for the last two. */
export const weakTo = (bits: number): Element[] =>
    elementsIn(((bits << 1) & 0x2a) | ((bits >> 1) & 0x15));

/* what a spell does to one that isn't guarded against it: the surest way to stop it first */
const HOLDS = [
    [0x100, 'Balloon', 'holds it still for a while'],
    [0x10, 'Sleep Flower', 'puts it to sleep until the next blow'],
    [0x80, 'Silence', 'confuses it for a while'],
] as const;

const DOES_TO_YOU = [
    [0x2000, 'poison you'],
    [0x10, 'put you to sleep'],
    [0x1000, 'turn you into a moogle'],
    [0x4000, 'set you on fire'],
    [0x20, 'freeze you'],
    [0x40, 'turn you to stone'],
    [0x200, 'shrink you'],
] as const;

function blowsOf(rom: Cartridge, at: number): string | undefined {
    const ailments = [0, 1]
        .map(i => ROM.foeWeapons + rom.byte(at + OF_FOE.weapons + i) * WEAPON_BYTES)
        .filter(weapon => rom.byte(weapon + OF_WEAPON.chance) > 0)
        .reduce((all, weapon) => all | rom.word(weapon + OF_WEAPON.ailments), 0);
    const words = DOES_TO_YOU.filter(([bit]) => ailments & bit).map(([, text]) => text);
    return words.length === 0 ? undefined : `Its blows can ${words.join(' or ')}.`;
}

/** What to do about it: undefined where nothing of its record says any more than to strike. */
export function wayToBeat(rom: Cartridge, at: number): string | undefined {
    const weak = weakTo(rom.byte(at + OF_FOE.elements));
    const guards = rom.word(at + OF_FOE.guards);
    const defence = rom.word(at + OF_FOE.defence);
    const magicDefence = rom.word(at + OF_FOE.magicDefence);
    const ways: string[] = [];
    if (weak.length > 0)
        /* magic alone: the game asks the one struck, not the striker, what element a blow is of */
        ways.push(`${weak.join(' and ')} magic hurts it twice as much.`);
    if (defence > 0 && magicDefence === 0) ways.push('It has no defense against magic.');
    if (defence === 0 && magicDefence > 0) ways.push('It has no defense against blows.');
    const hold = HOLDS.find(([bit]) => (guards & bit) === 0);
    if (weak.length === 0 && hold)
        ways.push(
            `No element hurts it more than another: strike with a full gauge. ${hold[1]}, once you have it, ${hold[2]}.`,
        );
    return ways.length > 0 ? ways.join(' ') : undefined;
}

const DRAINS = 'Whatever drains HP works the wrong way round on it.';
const TOO_SOON = 'That magic can’t be had before this fight, so strike only with a full gauge.';
/* of one they fight a second time: by then they have it */
const TOO_SOON_AT_FIRST =
    'That magic can’t be had when you first meet it, so strike only with a full gauge until you have it.';
const PLAIN = 'Nothing hurts it more than the rest';

/** A boss can't be held by anything: what hurts him, and what his own way to fight asks for. */
export function bossTip(
    rom: Cartridge,
    at: number,
    {
        trick,
        isTooSoon = false,
        isAgain = false,
    }: { trick?: string | undefined; isTooSoon?: boolean; isAgain?: boolean } = {},
): string {
    const isUndead = (rom.byte(at + OF_FOE.family) & UNDEAD) !== 0;
    const soon = isAgain ? TOO_SOON_AT_FIRST : TOO_SOON;
    return [
        wayToBeat(rom, at) ?? `${PLAIN}. Strike only with a full gauge.`,
        isTooSoon ? soon : '',
        ...(isUndead ? [DRAINS] : []),
        trick ?? '',
    ]
        .filter(text => text !== '')
        .join(' ');
}

export function tipFor(rom: Cartridge, at: number): string {
    const isUndead = (rom.byte(at + OF_FOE.family) & UNDEAD) !== 0;
    return [
        wayToBeat(rom, at) ?? `${PLAIN}, and nothing holds it. Strike only with a full gauge.`,
        ...(isUndead ? [DRAINS] : []),
        blowsOf(rom, at) ?? '',
    ]
        .filter(text => text !== '')
        .join(' ');
}
