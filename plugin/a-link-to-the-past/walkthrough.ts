import type { Condition, Walkthrough } from '@mabelguide/sdk';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import {
    ALL_CRYSTALS,
    anyRoom,
    ARMED,
    BIRD_CALLED,
    crystal,
    pendant,
    PRINCESS_FOLLOWING,
    PRINCESS_SAFE,
    PYRAMID_OPEN,
    SMITH_HOME,
    SWORD_DRAWN,
    TOWER_OPEN,
    WIZARD_BEATEN,
} from './story.js';

/*
 * The main story, in an order each step of which can be done with what the ones before it give. A
 * step is over by what it gives, or by anything that can only come later. One that gives what a later step
 * needs is over by that alone: a dungeon can be won with its big chest left shut.
 */

/** Where a step sends him: found in the cartridge when the maps are built (step-pins.ts). */
export type Spot =
    /** a way in from the open, by the game's own number for it */
    | { readonly door: number }
    /** someone or something in an area of the open, by the number of its kind */
    | { readonly area: number; readonly thing: number }
    /** the edge of an area where a path leaves the map, by the tile it is made of */
    | { readonly area: number; readonly tile: number }
    /** someone in a room */
    | { readonly room: number; readonly kind: number }
    /** the chest of a dungeon that holds this, by the game's own number for it */
    | { readonly holds: number }
    /** where a dungeon's boss is */
    | { readonly boss: true };

export interface Step {
    readonly id: string;
    readonly title: string;
    readonly text: string;
    /** any of these: its own first, then what makes it needless, which is never a win that can be had without
     * what the step gives. None: the game never says it is done */
    readonly over: readonly Condition[];
    /** things a step before it gives, that it can't be done without */
    readonly needs?: readonly string[];
    readonly place: string;
    /** none: the text says where, and no list of the cartridge's has the spot */
    readonly spot?: Spot;
}
interface Chapter {
    readonly id: string;
    readonly title: string;
    /** all of its steps are over once this is */
    readonly behind?: Condition;
    readonly steps: readonly [Step, ...Step[]];
}

const has = (id: string): Condition => ({ has: id });
const palace = (n: number): string => `dungeon-${n}`;

const NIGHT: Chapter = {
    id: 'night',
    title: 'One night in the rain',
    behind: PRINCESS_SAFE,
    steps: [
        {
            id: 'secret-way',
            title: 'Get into the castle unseen',
            text: 'Take the lamp from the chest at home. Along the castle’s east wall, up near its north end, one bush hides a hole: lift it and drop in.',
            over: [ARMED, PRINCESS_FOLLOWING],
            place: LIGHT_WORLD.id,
            spot: { door: 0x7d },
        },
        {
            id: 'cell',
            title: 'Free the girl who called you',
            text: 'Her cell is on the castle’s lowest floor. The guard swinging an iron ball has the big key that opens it.',
            over: [PRINCESS_FOLLOWING],
            place: palace(2),
            spot: { room: 0x80, kind: 0x76 },
        },
        {
            id: 'sanctuary',
            title: 'Take her to the Sanctuary',
            text: 'The heavy ornament behind the throne slides if you push it from its left side. The sewers under it are pitch dark without the lamp. Of the two levers at the far end, only the right one opens the way.',
            over: [PRINCESS_SAFE],
            place: palace(1),
            spot: { room: 0x12, kind: 0x73 },
        },
    ],
};

const PENDANTS: Chapter = {
    id: 'pendants',
    title: 'Three pendants and a sword',
    behind: WIZARD_BEATEN,
    steps: [
        {
            id: 'eastern',
            title: 'Go to the Eastern Palace',
            text: 'It stands among ruins at the eastern edge of the land. The statues on the way wake when you touch them.',
            over: [anyRoom([0xc9]), pendant(4)],
            place: LIGHT_WORLD.id,
            spot: { door: 0x08 },
        },
        {
            id: 'bow',
            title: 'Find the bow in the Eastern Palace',
            text: 'It is in the big chest of the great hall. The big key is in a chest one row of rooms further south, to the west.',
            over: [has('bow'), has('silver_bow')],
            place: palace(3),
            spot: { holds: 0x0b },
        },
        {
            id: 'eastern-master',
            title: 'Win the pendant of the Eastern Palace',
            text: 'Save arrows for the last room: they do more to its six statues than your sword does. The last one left leaps after you, so keep moving.',
            over: [pendant(4)],
            place: palace(3),
            spot: { boss: true },
        },
        {
            id: 'boots',
            title: 'Show the pendant to the elder Sahasrahla',
            text: 'His old house is west of the Eastern Palace, a little to the south. He has boots for whoever brings it.',
            needs: ['pendant_of_courage'],
            over: [has('pegasus_boots')],
            place: LIGHT_WORLD.id,
            spot: { door: 0x45 },
        },
        {
            id: 'book',
            title: 'Fetch the Book of Mudora from the library',
            text: 'The library is just south of the village. The book lies on top of a shelf: run into the shelf with the boots.',
            needs: ['pegasus_boots'],
            over: [has('book_of_mudora')],
            place: LIGHT_WORLD.id,
            spot: { door: 0x49 },
        },
        {
            id: 'desert',
            title: 'Get into the Desert Palace',
            text: 'It lies in the far south-west. Hold up the Book of Mudora before the stone in front of it, and the way opens.',
            needs: ['book_of_mudora'],
            over: [anyRoom([0x83, 0x84, 0x85, 0x63]), pendant(2)],
            place: LIGHT_WORLD.id,
            spot: { door: 0x09 },
        },
        {
            id: 'glove',
            title: 'Find the power glove in the Desert Palace',
            text: 'The big chest in the west part holds it. For the big key go all the way east.',
            over: [has('power_glove'), has('titans_mitt')],
            place: palace(4),
            spot: { holds: 0x1b },
        },
        {
            id: 'desert-north',
            title: 'Reach the back of the Desert Palace',
            text: 'Leave by the west door. With the glove you can lift the stones that shut off the door to the north.',
            needs: ['power_glove'],
            over: [anyRoom([0x63]), pendant(2)],
            place: LIGHT_WORLD.id,
            spot: { door: 0x0c },
        },
        {
            id: 'desert-master',
            title: 'Win the pendant of the Desert Palace',
            text: 'A wall gives way once every torch in its room is lit. What waits behind it dives through the sand: strike the heads as they come up.',
            over: [pendant(2)],
            place: palace(4),
            spot: { boss: true },
        },
        {
            id: 'mirror',
            title: 'Help the old man on Death Mountain',
            text: 'North-west of the castle a stone the glove can lift blocks a cave. He is lost in the dark inside: lead him home and he gives you a mirror.',
            needs: ['power_glove'],
            over: [has('magic_mirror')],
            place: LIGHT_WORLD.id,
            spot: { door: 0x06 },
        },
        {
            id: 'hera',
            title: 'Climb to the Tower of Hera',
            text: 'The tower is at the very top. Step on the shimmering tile, walk to the ground shaped like the twin-topped rock, and use the mirror there: you land on that rock, below the tower.',
            needs: ['magic_mirror'],
            over: [anyRoom([0x77]), pendant(1)],
            place: LIGHT_WORLD.id,
            spot: { door: 0x33 },
        },
        {
            id: 'pearl',
            title: 'Find the moon pearl in the Tower of Hera',
            text: 'It is in the big chest. The chest with the big key appears in the basement once all the torches there are lit.',
            over: [has('moon_pearl')],
            place: palace(11),
            spot: { holds: 0x1f },
        },
        {
            id: 'hera-master',
            title: 'Win the pendant of the Tower of Hera',
            text: 'Only the tip of its tail can be hurt. If it knocks you off the edge the fight starts over, so stay near the middle.',
            over: [pendant(1)],
            place: palace(11),
            spot: { boss: true },
        },
        {
            id: 'master-sword',
            title: 'Draw the Master Sword',
            text: 'It stands in a grove beyond the Lost Woods, reached from their north-west corner. The other swords in the fog are fakes, and the real one moves only for all three pendants.',
            needs: ['pendant_of_courage', 'pendant_of_power', 'pendant_of_wisdom'],
            /* the smiths may have it */
            over: [has('master_sword'), has('tempered_sword'), has('golden_sword'), SWORD_DRAWN],
            place: LIGHT_WORLD.id,
            spot: { area: 0x00, tile: 0x105 },
        },
        {
            id: 'castle-tower',
            title: 'Break into the castle’s tower',
            text: 'The tower’s door is up on the castle’s balcony. The light across it breaks at a blow from the Master Sword.',
            needs: ['master_sword'],
            over: [anyRoom([0xe0])],
            place: LIGHT_WORLD.id,
            spot: { door: 0x24 },
        },
        {
            id: 'wizard',
            title: 'Face the wizard',
            text: 'Swords don’t touch him. Swing at the balls of light he throws and they fly back at him; keep away from the one that bursts into many and from the lightning.',
            over: [WIZARD_BEATEN],
            place: palace(5),
            spot: { boss: true },
        },
    ],
};

const CRYSTALS: Chapter = {
    id: 'crystals',
    title: 'Seven in crystal',
    behind: ALL_CRYSTALS,
    steps: [
        {
            id: 'darkness',
            title: 'Go to the Palace of Darkness',
            text: 'East of the pyramid, through the hedges. A monkey near there opens the door, for 10 rupees and then 100 more.',
            needs: ['moon_pearl'],
            over: [anyRoom([0x4a]), crystal(0x02)],
            place: DARK_WORLD.id,
            spot: { door: 0x26 },
        },
        {
            id: 'hammer',
            title: 'Find the hammer in the Palace of Darkness',
            text: 'It is in the big chest, past the dark room and behind the weak wall on its east side.',
            over: [has('magic_hammer')],
            place: palace(7),
            spot: { holds: 0x09 },
        },
        {
            id: 'darkness-master',
            title: 'Win the crystal of the Palace of Darkness',
            text: 'If a wall bars the way down, put an arrow in the statue whose one eye is open. The master wears a mask: break it with the hammer or with bombs. Then aim arrows at the green stone in its forehead.',
            needs: ['bow', 'magic_hammer'],
            over: [crystal(0x02)],
            place: palace(7),
            spot: { boss: true },
        },
        {
            id: 'flippers',
            title: 'Buy the flippers from the king of the Zoras',
            text: 'Follow the river to its source in the north-east, past the waterfalls. He wants 500 rupees.',
            over: [has('flippers')],
            place: LIGHT_WORLD.id,
            spot: { area: 0x0f, tile: 0xad },
        },
        {
            id: 'swamp',
            title: 'Fill the canal of the Swamp Palace',
            text: 'The palace is dry until water is let out of the dam’s house, over in the Light World. At the palace door use the mirror, pull the right one of the two levers in the house you land beside, and step back through the shimmer the mirror left.',
            needs: ['magic_mirror', 'flippers', 'magic_hammer'],
            over: [anyRoom([0x37, 0x38]), crystal(0x10)],
            place: LIGHT_WORLD.id,
            spot: { door: 0x4e },
        },
        {
            id: 'hookshot',
            title: 'Find the hookshot in the Swamp Palace',
            text: 'It is in the big chest at the heart of the palace. The big key lies to the west: levers raise the water so you can swim over what you couldn’t climb.',
            needs: ['flippers', 'magic_hammer'],
            over: [has('hookshot')],
            place: palace(6),
            spot: { holds: 0x0a },
        },
        {
            id: 'swamp-master',
            title: 'Win the crystal of the Swamp Palace',
            text: 'Pull the puffs off it one at a time with the hookshot and cut each down. Bare, it charges about the pool.',
            needs: ['hookshot'],
            over: [crystal(0x10)],
            place: palace(6),
            spot: { boss: true },
        },
        {
            id: 'skull',
            title: 'Find a way into Skull Woods',
            text: 'A warp tile under a stone, just south of the Lost Woods, comes out below the same woods in the Dark World. It takes the hammer and the glove. The woods there have several doors and holes into one maze.',
            needs: ['magic_hammer'],
            over: [anyRoom([0x56, 0x57, 0x58, 0x67, 0x68]), crystal(0x40)],
            place: DARK_WORLD.id,
            spot: { door: 0x28 },
        },
        {
            id: 'fire-rod',
            title: 'Find the fire rod in Skull Woods',
            text: 'The big chest stands where no door leads: drop in on it through a hole in the woods above.',
            over: [has('fire_rod')],
            place: palace(9),
            spot: { holds: 0x07 },
        },
        {
            id: 'skull-mouth',
            title: 'Burn the way into the last part of Skull Woods',
            text: 'In the woods’ north-west corner a huge skull is shut by something that burns. Set it alight with the fire rod.',
            needs: ['fire_rod'],
            over: [anyRoom([0x59]), crystal(0x40)],
            place: DARK_WORLD.id,
            spot: { door: 0x2b },
        },
        {
            id: 'skull-master',
            title: 'Win the crystal of Skull Woods',
            text: 'The floor drags you towards the spikes while it flies. Fire hurts it more than most things; keep magic for the rod.',
            over: [crystal(0x40)],
            place: palace(9),
            spot: { boss: true },
        },
        {
            id: 'thieves',
            title: 'Open Thieves’ Town',
            text: 'In the middle of the village south of Skull Woods stands a statue with a fork: take hold of the fork and pull.',
            over: [anyRoom([0xdb]), crystal(0x20)],
            place: DARK_WORLD.id,
            spot: { door: 0x34 },
        },
        {
            id: 'mitt',
            title: 'Find the Titan’s mitt in Thieves’ Town',
            text: 'It is in the big chest on the lowest floor. With it you lift the darkest stones.',
            over: [has('titans_mitt')],
            place: palace(12),
            spot: { holds: 0x1c },
        },
        {
            id: 'thieves-master',
            title: 'Win the crystal of Thieves’ Town',
            text: 'Upstairs, bomb the cracked floor so that daylight falls into the room below. Then bring the prisoner from the cells into that light.',
            over: [crystal(0x20)],
            place: palace(12),
            spot: { boss: true },
        },
        {
            id: 'ice',
            title: 'Cross to the Ice Palace',
            text: 'In the Light World’s lake, swim to the middle island. A dark stone there covers the way over, and the mitt lifts it.',
            needs: ['flippers', 'titans_mitt'],
            over: [anyRoom([0x0e]), crystal(0x04)],
            place: DARK_WORLD.id,
            spot: { door: 0x2d },
        },
        {
            id: 'ice-master',
            title: 'Win the crystal of the Ice Palace',
            text: 'It is at the very bottom. Melt the block around it with the fire rod, then fight the three that come out; watch for ice from above.',
            needs: ['fire_rod', 'magic_hammer'],
            over: [crystal(0x04)],
            place: palace(10),
            spot: { boss: true },
        },
        {
            id: 'shovel',
            title: 'Talk to the lost flute player',
            text: 'He sits in a ring of trees in the dark woods south-west of the pyramid, and lends you his shovel.',
            over: [has('shovel'), has('flute')],
            place: DARK_WORLD.id,
            spot: { area: 0x6a, thing: 0x2e },
        },
        {
            id: 'flute',
            title: 'Dig up the flute',
            text: 'He played in the same grove in the Light World. Dig among the flowers there.',
            needs: ['shovel'],
            over: [has('flute')],
            place: LIGHT_WORLD.id,
            spot: { area: 0x2a, thing: 0x2e },
        },
        {
            id: 'bird',
            title: 'Wake the bird in the village',
            text: 'Play the flute before the weathercock in the middle of Kakariko. From then on a bird comes when you play outside, and carries you to any of eight places.',
            needs: ['flute'],
            over: [BIRD_CALLED, crystal(0x01)],
            /* no pin: the game has the spot in its code only, not in a list */
            place: LIGHT_WORLD.id,
        },
        {
            id: 'ether',
            title: 'Read the tablet on Death Mountain',
            text: 'It is on a ledge west of the Tower of Hera. With the Book of Mudora in hand and the Master Sword at your side, read it for a medallion.',
            needs: ['book_of_mudora'],
            over: [has('ether')],
            place: LIGHT_WORLD.id,
            spot: { area: 0x03, thing: 0xf2 },
        },
        {
            id: 'mire',
            title: 'Open Misery Mire',
            text: 'Fly to the south-west corner of the desert and lift the dark stone to cross. In the swamp, stand on the sign before the ruin and use the Ether medallion.',
            needs: ['flute', 'titans_mitt', 'ether'],
            over: [anyRoom([0x98]), crystal(0x01)],
            place: DARK_WORLD.id,
            spot: { door: 0x27 },
        },
        {
            id: 'somaria',
            title: 'Find the cane of Somaria in Misery Mire',
            text: 'It is in the big chest. The block it makes holds a switch down while you walk away.',
            over: [has('cane_of_somaria')],
            place: palace(8),
            spot: { holds: 0x15 },
        },
        {
            id: 'mire-master',
            title: 'Win the crystal of Misery Mire',
            text: 'Cut down the eyes as they slide out of the slime. When few are left the big one comes for you: arrows and sword both hurt it.',
            needs: ['cane_of_somaria'],
            over: [crystal(0x01)],
            place: palace(8),
            spot: { boss: true },
        },
        {
            id: 'quake',
            title: 'Wake what sleeps in the ring of stones',
            text: 'By the water in the north-east. Throw something into the ring and it hands over a medallion to be left in peace.',
            over: [has('quake')],
            place: DARK_WORLD.id,
            spot: { area: 0x4f, thing: 0xc0 },
        },
        {
            id: 'ice-rod',
            title: 'Find the ice rod',
            text: 'It is in a cave east of the lake, behind a wall you can bomb. You need it for the next master.',
            over: [has('ice_rod')],
            place: LIGHT_WORLD.id,
            spot: { door: 0x84 },
        },
        {
            id: 'turtle',
            title: 'Open Turtle Rock',
            text: 'On the east side of Death Mountain, hammer the three pegs right, top, left, and step into what appears. On the other side use the Quake medallion on the turtle’s head.',
            needs: ['magic_hammer', 'titans_mitt', 'quake'],
            over: [anyRoom([0xd6]), crystal(0x08)],
            place: DARK_WORLD.id,
            spot: { door: 0x35 },
        },
        {
            id: 'turtle-master',
            title: 'Win the crystal of Turtle Rock',
            text: 'Three heads: ice for the red one, fire for the blue one, then the sword for what is left. Come with full magic.',
            /* the last of its chapter, and nothing here asks for the other six: it waits for them, or what is
             * next would leave the chapter with a palace undone */
            needs: ['cane_of_somaria', 'fire_rod', 'ice_rod'],
            over: [ALL_CRYSTALS],
            place: palace(13),
            spot: { boss: true },
        },
    ],
};

const END: Chapter = {
    id: 'end',
    title: 'The tower and the pyramid',
    steps: [
        {
            id: 'smith',
            title: 'Bring the lost smith home',
            text: 'He was turned into a frog, and sits shut in by dark stones south of the dark village. Lead him back to his partner east of Kakariko.',
            needs: ['titans_mitt'],
            over: [SMITH_HOME, has('silver_bow')],
            place: DARK_WORLD.id,
            spot: { area: 0x69, thing: 0x1a },
        },
        {
            id: 'silver',
            title: 'Turn your arrows to silver',
            text: 'The bomb shop, where your house would be, now sells a huge bomb. Walk it to the crack in the pyramid’s wall. Throw your bow into the pool behind it, and answer honestly.',
            needs: ['bow'],
            over: [has('silver_bow')],
            place: DARK_WORLD.id,
            spot: { door: 0x53 },
        },
        {
            id: 'tower',
            title: 'Open Ganon’s Tower',
            text: 'It stands where the Tower of Hera is in the other world. Walk up to it with all seven crystals.',
            over: [TOWER_OPEN, anyRoom([0x0c]), PYRAMID_OPEN],
            place: DARK_WORLD.id,
            spot: { door: 0x37 },
        },
        {
            id: 'tower-master',
            title: 'Reach the top of Ganon’s Tower',
            text: 'Someone you have met waits there with two copies of himself. Only the solid one can be hurt, and only by his own magic sent back.',
            over: [PYRAMID_OPEN],
            place: palace(14),
            spot: { boss: true },
        },
        {
            id: 'ganon',
            title: 'Drop into the pyramid',
            text: 'Bring the lamp or the fire rod, magic and silver arrows. When the room goes dark light the torches again; strike him, and when he stands stunned let a silver arrow go.',
            needs: ['silver_bow'],
            /* the save never hears of the end */
            over: [],
            place: DARK_WORLD.id,
            spot: { door: 0x7b },
        },
    ],
};

const CHAPTERS: readonly Chapter[] = [NIGHT, PENDANTS, CRYSTALS, END];

export const STEPS: readonly Step[] = CHAPTERS.flatMap(c => c.steps);
export const stepPin = (id: string): string => `step-${id}`;

/** The thing a step gives, where it gives one. */
export const givenBy = ({ over: [first] }: Step): string | undefined =>
    first && 'has' in first ? first.has : undefined;
const isNeededAfter = (step: Step, last: Step): boolean => {
    const given = givenBy(step);
    return (
        given !== undefined &&
        STEPS.slice(STEPS.indexOf(last) + 1).some(s => s.needs?.includes(given))
    );
};

/* A chapter's steps are all behind him once it is, or a later one: but not one whose thing is needed yet. */
const isOver = (step: Step, chapter: Chapter): Condition | undefined => {
    if (step.over.length === 0) return undefined;
    if (isNeededAfter(step, step)) return { any: [...step.over] };
    const later = CHAPTERS.slice(CHAPTERS.indexOf(chapter)).flatMap(c =>
        c.behind ? [c.behind] : [],
    );
    return { any: [...step.over, ...later, ...(chapter === END ? [] : [PYRAMID_OPEN])] };
};

/* The app puts a chapter behind him with its last step, whatever is open before it. So that one waits for the
 * things of its chapter that later ones need: it would pass the moon pearl by. */
const isDone = (step: Step, chapter: Chapter): Condition | undefined => {
    const over = isOver(step, chapter);
    if (!over || chapter.steps.filter(s => s.over.length > 0).at(-1) !== step) return over;
    const kept = chapter.steps.filter(s => s !== step && isNeededAfter(s, step));
    return kept.length === 0 ? over : { all: [over, ...kept.map(s => ({ any: [...s.over] }))] };
};

/* a chapter ahead is counted, never named */
const isBegun = (chapter: Chapter): Condition | undefined =>
    CHAPTERS[CHAPTERS.indexOf(chapter) - 1]?.behind;

const ifKnown = <Key extends string>(key: Key, condition: Condition | undefined) =>
    condition ? { [key]: condition } : {};

/* a step that gives him something is drawn with it */
const showing = (step: Step) => {
    const item = givenBy(step);
    return item === undefined ? {} : { shows: [{ item }] };
};

export const WALKTHROUGH: Walkthrough = {
    chapters: CHAPTERS.map(chapter => ({
        id: chapter.id,
        title: chapter.title,
        ...ifKnown('revealWhen', isBegun(chapter)),
        steps: chapter.steps.map(step => ({
            id: step.id,
            title: step.title,
            text: step.text,
            ...ifKnown('done', isDone(step, chapter)),
            ...ifKnown('revealWhen', isOver(step, chapter)),
            ...showing(step),
            ...(step.needs ? { needs: [...step.needs] } : {}),
            ...(step.spot ? { locationId: step.place, pinId: stepPin(step.id) } : {}),
        })),
    })),
};
