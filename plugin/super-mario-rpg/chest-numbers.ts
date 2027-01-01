import { CHESTS_SET, STORY_SET } from './game-id.js';

/*
 * The hidden chests, and the others with a thing in them that he carries away: where each is, by its mark on the Map, and
 * what tells that it was opened. `cartridge.test.ts` holds it to the cartridge.
 */

const CHEST = CHESTS_SET;
const STORY = STORY_SET;
export type ChestRow = readonly [
    /** its mark on the Map, with its room's number */
    pin: string,
    isHidden: boolean,
    /** the bit that goes out as it is opened, or the story's own that is set */
    set: typeof CHEST | typeof STORY,
    index: number,
    mask: number,
    /** the thing in it, by number */
    thing: number | null,
];
/* prettier-ignore */
export const CHESTS: readonly ChestRow[] = [
    ['chest-17-4', true, CHEST, 0, 2, null],
    ['chest-53-0', true, CHEST, 1, 4, null],
    ['chest-53-1', true, CHEST, 1, 8, null],
    ['chest-207-9', true, CHEST, 9, 64, 108],
    ['chest-87-5', true, CHEST, 3, 2, null],
    ['chest-98-1', true, CHEST, 4, 8, null],
    ['hidden-224-2', true, STORY, 77, 1, 108],
    ['hidden-228-2', true, STORY, 81, 4, null],
    ['hidden-242-2', true, STORY, 6, 16, 108],
    ['hidden-242-3', true, STORY, 6, 8, null],
    ['hidden-242-4', true, STORY, 6, 4, null],
    ['hidden-227-5', true, STORY, 76, 64, 107],
    ['chest-125-9', true, CHEST, 5, 16, null],
    ['chest-125-10', true, CHEST, 5, 32, null],
    ['chest-33-1', true, CHEST, 0, 64, null],
    ['hidden-100-10', true, STORY, 25, 4, null],
    ['hidden-100-11', true, STORY, 25, 8, 131],
    ['chest-405-12', false, CHEST, 17, 8, 108],
    ['hidden-196-6', true, STORY, 77, 4, null],
    ['hidden-35-9', true, STORY, 77, 16, null],
    ['chest-48-0', false, CHEST, 1, 1, 74],
    ['hidden-199-2', true, STORY, 8, 2, 125],
    ['chest-199-9', true, CHEST, 9, 1, null],
    ['chest-9-0', true, CHEST, 0, 1, null],
    ['chest-133-0', false, CHEST, 6, 8, 98],
    ['chest-179-2', true, CHEST, 8, 1, 108],
    ['chest-185-0', false, CHEST, 8, 16, 77],
    ['chest-137-4', true, CHEST, 6, 32, 107],
    ['chest-138-6', true, CHEST, 6, 64, 108],
    ['hidden-267-2', true, STORY, 83, 8, null],
    ['hidden-252-4', true, STORY, 77, 32, null],
    ['hidden-335-7', true, STORY, 76, 32, 107],
    ['hidden-349-8', true, STORY, 77, 64, 108],
    ['chest-344-0', true, CHEST, 15, 4, null],
    ['chest-372-2', false, CHEST, 16, 2, 82],
    /* in the hall's later state, at the very spot of another chest of the earlier one */
    ['chest-499-0', true, CHEST, 22, 128, null],
    ['chest-410-1', true, CHEST, 17, 32, null],
    ['chest-114-1', true, CHEST, 22, 64, null],
    ['chest-322-4', false, CHEST, 14, 1, 144],
    ['chest-322-5', false, CHEST, 14, 2, 101],
    ['chest-322-6', false, CHEST, 14, 4, 114],
    ['chest-322-7', false, CHEST, 14, 8, 131],
    ['chest-458-11', false, CHEST, 21, 16, 107],
    ['chest-458-12', false, CHEST, 21, 32, 98],
    ['chest-458-13', false, CHEST, 21, 64, 113],
    ['chest-321-8', false, CHEST, 13, 128, 108],
    ['chest-457-5', false, CHEST, 21, 1, 102],
    ['chest-457-6', false, CHEST, 21, 2, 131],
    ['chest-457-7', false, CHEST, 21, 4, 98],
    ['chest-455-3', false, CHEST, 20, 4, 113],
    ['chest-455-4', false, CHEST, 20, 8, 101],
    ['chest-455-5', false, CHEST, 20, 16, 102],
    ['chest-455-6', false, CHEST, 20, 32, 108],
    ['hidden-237-1', true, STORY, 79, 16, null],
    /* this one the game has no bit for, but a mark of the story */
    ['chest-239-7', false, STORY, 79, 32, 28],
    ['chest-475-8', false, CHEST, 21, 128, 101],
    ['chest-475-9', false, CHEST, 22, 1, 98],
];
