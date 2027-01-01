import type { AssetOutput, PackTheme } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import type { Cartridge } from '../console/rom.js';
import { spritePicture } from './sprites.js';
import type { Step } from './steps.js';

/*
 * The game's own drawings that stand for a step, a big fight and a page, by the number the cartridge
 * has for each. They are built from the player's cartridge.
 */

export const lookId = (sprite: number): string => `look-${sprite}`;

/* who or what a step's own words tell of: whoever they call somebody isn't drawn either */
const LOOKS = {
    bowser: 13,
    toad: 0x40,
    hammer: 31,
    coin: 192,
    bomb: 281,
    block: 105,
    button: 109,
    cloud: 529,
    chancellor: 0x46,
    croco: 0x30,
    shyster: 414,
    frogCoin: 194,
    frogfucius: 58,
    arrow: 487,
    mineCart: 101,
    barrel: 98,
    cook: 398,
    toadstool: 7,
    flower: 229,
    elder: 163,
    shaman: 260,
    tentacle: 465,
    captain: 55,
    starPiece: 82,
    shopkeeper: 179,
    pipe: 233,
    monstermama: 165,
    shell: 146,
    vine: 217,
    garro: 166,
    statue: 63,
    egg: 391,
    dodo: 393,
    lava: 137,
    pinkOne: 484,
    king: 53,
    cloudFolk: 75,
    door: 226,
    clock: 453,
    chief: 330,
    furnace: 418,
    chest: 94,
    star: 88,
    reader: 125,
    badge: 40,
} as const;

/** What the picture of each step is. */
export const OF_STEP: Readonly<Record<Step['id'], number>> = {
    'step-keep': LOOKS.bowser,
    'step-pad': LOOKS.toad,
    'step-way': LOOKS.hammer,
    'step-chancellor': LOOKS.chancellor,
    'step-robbed': LOOKS.coin,
    'step-thief': LOOKS.croco,
    'step-siege': LOOKS.coin,
    'step-advice': LOOKS.chancellor,
    'step-sewers': LOOKS.pipe,
    'step-river': LOOKS.frogCoin,
    'step-sage': LOOKS.frogfucius,
    'step-rose-town': LOOKS.toad,
    'step-maze': LOOKS.arrow,
    'step-mines': LOOKS.coin,
    'step-bombs': LOOKS.bomb,
    'step-cart': LOOKS.mineCart,
    'step-door': LOOKS.door,
    'step-tower': LOOKS.block,
    'step-hill': LOOKS.barrel,
    'step-chapel': LOOKS.cook,
    'step-return': LOOKS.toadstool,
    'step-news': LOOKS.frogfucius,
    'step-star-hill': LOOKS.flower,
    'step-elder': LOOKS.elder,
    'step-dive': LOOKS.shaman,
    'step-password': LOOKS.tentacle,
    'step-captain': LOOKS.captain,
    'step-beach': LOOKS.starPiece,
    'step-shed': LOOKS.shopkeeper,
    'step-true-elder': LOOKS.elder,
    'step-desert': LOOKS.button,
    'step-pipe': LOOKS.pipe,
    'step-landlady': LOOKS.monstermama,
    'step-cliff': LOOKS.shell,
    'step-valley': LOOKS.pipe,
    'step-beanstalk': LOOKS.vine,
    'step-statue-maker': LOOKS.garro,
    'step-statue': LOOKS.statue,
    'step-nest': LOOKS.egg,
    'step-throne': LOOKS.dodo,
    'step-volcano': LOOKS.cloud,
    'step-dragon': LOOKS.lava,
    'step-five': LOOKS.pinkOne,
    'step-king': LOOKS.king,
    'step-bus': LOOKS.cloudFolk,
    'step-doors': LOOKS.chest,
    'step-roof': LOOKS.bowser,
    'step-clock': LOOKS.clock,
    'step-pair': LOOKS.shyster,
    'step-clerk': LOOKS.hammer,
    'step-managers': LOOKS.hammer,
    'step-chief': LOOKS.chief,
    'step-forge': LOOKS.furnace,
};
export const lookOfStep = ({ id }: Step): string => lookId(need(OF_STEP[id], `no picture for ${id}`));

/** The app's own pages. */
export const TAB_ICONS: NonNullable<PackTheme['tabIcons']> = {
    map: lookId(LOOKS.badge),
    inventory: lookId(LOOKS.chest),
    missions: lookId(LOOKS.star),
    reference: lookId(LOOKS.reader),
    chat: lookId(LOOKS.toad),
};
const OF_TABS: readonly number[] = [LOOKS.badge, LOOKS.chest, LOOKS.star, LOOKS.reader, LOOKS.toad];

/** Each once; `others` are those of the big fights. */
export const looksOf = (rom: Cartridge, others: readonly number[]): AssetOutput[] =>
    [...new Set([...OF_TABS, ...Object.values(OF_STEP), ...others])].flatMap((sprite): AssetOutput[] => {
        const picture = spritePicture(rom, sprite);
        return picture === null
            ? []
            : [
                  {
                      kind: 'image',
                      id: lookId(sprite),
                      purpose: 'icon',
                      encoding: { format: 'webp', lossless: true },
                      ...picture,
                  },
              ];
    });
