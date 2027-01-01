import type { PackTheme } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Step } from './steps.js';
import { goodId, weaponId } from './things.js';

/* The game's own small drawings that stand for a step, a page or somebody in Ref, from the player's cartridge. */

export const lookId = (kind: number): string => `look-${kind}`;

/* by the cartridge's numbers */
const LOOKS = {
    girl: 129,
    sprite: 130,
    stove: 137,
    moogle: 152,
    cat: 153,
    dwarf: 154,
    dwarfElder: 155,
    smith: 156,
    mushroomKing: 158,
    knight: 160,
    ladyInBlue: 161,
    sage: 162,
    masked: 165,
    youngWoman: 167,
    sailor: 168,
    dazed: 169,
    reindeer: 173,
    soldier: 182,
    guard: 183,
    ladyOfTheCastle: 186,
    king: 189,
    boy: 192,
    otherBoy: 193,
    elder: 201,
    spy: 203,
    cannonKeeper: 206,
    townsman: 194,
    seed: 210,
    sword: 216,
    chest: 235,
} as const;

/* the spell the step's crystal orb asks for, by the ids of Items */
const ORB_SPELLS = {
    ice: 'spell-3-1-0',
    wind: 'spell-3-3-0',
    earth: 'spell-3-0-0',
    light: 'spell-2-7-1',
};
const AXE = weaponId(18);
const WHIP = weaponId(36);
const ROPE = goodId(6);
const WALNUT = goodId(3);
const JAM = goodId(2);
const DRUM = goodId(7);

/** What each step is about: nobody the step itself doesn't speak of. */
export const OF_STEP: Readonly<Record<Step['id'], string>> = {
    'step-sword': lookId(LOOKS.sword),
    'step-home': lookId(LOOKS.boy),
    'step-pit': lookId(LOOKS.otherBoy),
    'step-elder': lookId(LOOKS.elder),
    'step-palace': lookId(LOOKS.ladyInBlue),
    'step-castle': lookId(LOOKS.king),
    'step-navel': lookId(LOOKS.dwarf),
    'step-smith': lookId(LOOKS.smith),
    'step-show': lookId(LOOKS.dwarfElder),
    'step-quake': lookId(LOOKS.dwarf),
    'step-axe': AXE,
    'step-forest': lookId(LOOKS.girl),
    'step-witch': lookId(LOOKS.ladyOfTheCastle),
    'step-falls': lookId(LOOKS.sword),
    'step-lava': ORB_SPELLS.ice,
    'step-earth': WHIP,
    'step-ruins': lookId(LOOKS.dazed),
    'step-rope': ROPE,
    'step-thieves': lookId(LOOKS.masked),
    'step-return': lookId(LOOKS.seed),
    'step-upper': lookId(LOOKS.cannonKeeper),
    'step-moogles': lookId(LOOKS.moogle),
    'step-seasons': lookId(LOOKS.moogle),
    'step-wind': lookId(LOOKS.seed),
    'step-west': ORB_SPELLS.wind,
    'step-matango': lookId(LOOKS.mushroomKing),
    'step-cave': ORB_SPELLS.earth,
    'step-desert': lookId(LOOKS.cannonKeeper),
    'step-ship': lookId(LOOKS.sailor),
    'step-stove': lookId(LOOKS.stove),
    'step-ice': lookId(LOOKS.cat),
    'step-fire': lookId(LOOKS.seed),
    'step-number': lookId(LOOKS.spy),
    'step-southtown': lookId(LOOKS.townsman),
    'step-halls': lookId(LOOKS.chest),
    'step-news': lookId(LOOKS.youngWoman),
    'step-invited': lookId(LOOKS.soldier),
    'step-cellars': lookId(LOOKS.guard),
    'step-throne': lookId(LOOKS.chest),
    'step-thanks': lookId(LOOKS.mushroomKing),
    'step-dark': lookId(LOOKS.seed),
    'step-gold': lookId(LOOKS.townsman),
    'step-key': lookId(LOOKS.spy),
    'step-light': lookId(LOOKS.chest),
    'step-moon': ORB_SPELLS.light,
    'step-tasnica': lookId(LOOKS.king),
    'step-sage': lookId(LOOKS.sage),
    'step-tree': lookId(LOOKS.chest),
    'step-city': lookId(LOOKS.knight),
    'step-round': WALNUT,
    'step-clouds': DRUM,
    'step-gates': lookId(LOOKS.cat),
    'step-fortress': JAM,
};
export const lookOfStep = (id: Step['id']): string => need(OF_STEP[id], `no picture for ${id}`);

/** The app's own pages. */
export const TAB_ICONS: NonNullable<PackTheme['tabIcons']> = {
    map: lookId(LOOKS.cannonKeeper),
    inventory: lookId(LOOKS.chest),
    missions: lookId(LOOKS.sword),
    reference: lookId(LOOKS.elder),
    chat: lookId(LOOKS.cat),
};
/** All that is drawn for a step or a page, beside those of Ref's people. */
export const LOOK_KINDS: readonly number[] = Object.values(LOOKS);
