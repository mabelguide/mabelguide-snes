import type { Condition } from '@mabelguide/sdk';
import { from as since, within, type Stretch } from './marks.js';

/*
 * What in the save says that they have been to a place, though this device never saw them there, as on the
 * first evening with Mabel in the middle of a game. Each row is a mark that only an event of the place itself
 * moves to where it counts, which `cartridge.test.ts` holds to every event of every map, in a place of ours or not. A step that is over
 * proves nothing by itself: many are ticked from another place, and one that lies on the way can be passed by.
 */

const from = (mark: number, least = 1): Stretch => since(mark, least);

const PROVED_BY: Readonly<Record<string, readonly Stretch[]>> = {
    'below-the-falls': [from(0x0c)],
    potos: [from(0x10, 5)],
    'water-palace': [from(0x12, 11), from(0x1e, 2), from(0x59)],
    'underground-cave': [from(0xa9)],
    'pandora-castle': [from(0xd3), from(0xd4), from(0xd5), from(0xd6)],
    'pandora-ruins': [from(0x1a)],
    'gaias-navel': [from(0x04), from(0xd7)],
    'dwarf-village': [from(0x5c), from(0x60), from(0xb1)],
    'underground-palace': [from(0x1c), from(0x1d)],
    'haunted-forest': [from(0x04, 2), from(0x5f)],
    'witchs-castle': [from(0x17)],
    'upper-land': [from(0x20, 4)],
    'sprite-village': [from(0x22)],
    'wind-palace': [from(0xab)],
    /* he thanks them: the one value that is a way down */
    matango: [{ mark: 0x24, least: 10, most: 10 }],
    desert: [from(0x36, 2)],
    kakkara: [from(0x29, 2)],
    'fire-palace': [from(0x2b)],
    'moon-palace': [from(0xae)],
    'snow-town': [from(0x27), from(0xaa)],
    'ice-castle': [from(0x56)],
    southtown: [from(0x30)],
    northtown: [from(0x32, 3)],
    'northtown-ruins': [from(0x2d), from(0x32, 2)],
    'empire-castle': [from(0xdd)],
    'gold-city': [from(0x30, 3)],
    'gold-tower': [from(0xac)],
    tasnica: [from(0x3c)],
    'sages-cave': [from(0x3f)],
    'dark-palace': [from(0x38)],
    'turtle-island': [from(0x29)],
    'lost-continent': [from(0x40)],
    'tree-palace': [from(0x41), from(0x45, 2)],
    'pure-land': [from(0x46)],
    'mana-fortress': [from(0x4e)],
};

/** None for a place nothing in the save tells of. */
export function reachedWhen(place: string): Condition | undefined {
    const signs = (PROVED_BY[place] ?? []).map(within);
    const [only] = signs;
    return signs.length > 1 ? { any: signs } : only;
}
