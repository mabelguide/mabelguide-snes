/* What a state says by yes or no, and in bytes of the save. */
export const DARK_WORLD_SEEN = 'darkWorldSeen';
/** he is in one of the game's dungeons, not in a cave, a house or the open */
export const IN_A_DUNGEON = 'inDungeon';
/** a byte for each area of both worlds */
export const AREAS_SET = 'areas';
/** two bytes for each room under a roof (room-flags.ts) */
export const ROOMS_SET = 'rooms';
/** the number of the room he is in, low byte first, one there is none of outside; then the area he is
 * in, one there is none of under a roof. In the corners off the maps both: two of them are one area, and the
 * game keeps which he came to where a room's number goes */
export const HERE_SET = 'here';
export const AREA_NOW = 2;
/** two bytes each for the compasses, the big keys and the maps he has found, a bit a dungeon */
export const DUNGEON_ITEMS_SET = 'dungeonItems';
/** a bit for each enemy of enemy-list.ts he has had on the screen since the title */
export const MET_SET = 'met';
/** how far the story is (story.ts) */
export const STORY_SET = 'story';
