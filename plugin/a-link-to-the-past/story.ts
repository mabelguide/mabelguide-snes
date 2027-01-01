import type { Condition } from '@mabelguide/sdk';
import { SAVE } from './addresses.js';
import { AREAS_SET, STORY_SET } from './flags.js';
import { chestOpened, roomSeen } from './room-flags.js';

/*
 * How far the story is, from the save's own bytes: the pendants, the crystals, the story's step and
 * who has been helped, in one set.
 */

/* the story's step, as "at least this far", with who walks behind him and the bird the flute calls */
const STEP_BYTE = 2;
const STEPS = { armed: 1, princessSafe: 2, wizardBeaten: 3 } as const;
const BIRD_BIT = 0x80;
const PRINCESS_BIT = 0x40;
const HALF_MAGIC_BIT = 0x10;
const PRINCESS_FOLLOWS = 1;
/* the flute with its bird, by the level of its byte */
const FLUTE_WITH_BIRD = 3;
const FLUTE_AT = SAVE.items + 0x0c;

/** The set's four bytes. */
export function storyBytes(saved: (offset: number) => number): number[] {
    const step = saved(SAVE.progress);
    const isAtLeast = Object.values(STEPS).map(n => (step >= n ? 1 << n : 0));
    const company =
        (saved(FLUTE_AT) >= FLUTE_WITH_BIRD ? BIRD_BIT : 0) |
        (saved(SAVE.follower) === PRINCESS_FOLLOWS ? PRINCESS_BIT : 0) |
        (saved(SAVE.magicCost) > 0 ? HALF_MAGIC_BIT : 0);
    return [
        saved(SAVE.pendants),
        saved(SAVE.crystals),
        isAtLeast.reduce((bits, bit) => bits | bit, company),
        saved(SAVE.helped),
    ];
}

const inStory = (index: number, mask: number): Condition => ({
    bit: { set: STORY_SET, index, mask },
});
const step = (name: keyof typeof STEPS): Condition => inStory(STEP_BYTE, 1 << STEPS[name]);
const areaDone = (area: number): Condition => ({
    bit: { set: AREAS_SET, index: area, mask: 0x20 },
});

export const ARMED = step('armed');
export const PRINCESS_SAFE = step('princessSafe');
export const WIZARD_BEATEN = step('wizardBeaten');
export const BIRD_CALLED = inStory(STEP_BYTE, BIRD_BIT);
/** out of her cell and with him */
export const PRINCESS_FOLLOWING = inStory(STEP_BYTE, PRINCESS_BIT);
export const HALF_MAGIC = inStory(STEP_BYTE, HALF_MAGIC_BIT);
/* who has been helped, a bit each */
export const BOTTLE_GIVEN = inStory(3, 0x01);
export const BOTTLE_SOLD = inStory(3, 0x02);
export const PURPLE_CHEST_OPEN = inStory(3, 0x10);
export const SMITH_HOME = inStory(3, 0x20);
export const pendant = (mask: number): Condition => inStory(0, mask);
export const crystal = (mask: number): Condition => inStory(1, mask);
export const ALL_CRYSTALS: Condition = {
    all: [1, 2, 4, 8, 16, 32, 64].map(crystal),
};
/** the way into the pyramid: the last thing before the end that the save hears of */
export const PYRAMID_OPEN = areaDone(0x5b);
export const TOWER_OPEN = areaDone(0x43);
/** the Master Sword is out of its stone, wherever it is now */
export const SWORD_DRAWN: Condition = { bit: { set: AREAS_SET, index: 0x80, mask: 0x40 } };
/** the witch has the mushroom: a bit her shop's room has for it, where others have a fourth chest */
export const WITCH_HAS_MUSHROOM = chestOpened(0x109, 3);
export const anyRoom = (rooms: readonly number[]): Condition => ({ any: rooms.map(roomSeen) });
