import { asGuest, from, type Stretch } from './marks.js';
import { goodId } from './things.js';

/*
 * The story in short steps, in our own words: the place, and the one trick worth knowing. Nothing here
 * is the game's text, and no title says how a step turns out. A step is over once its mark of the
 * save is in the stretch given, and says nothing of the others (guide.ts). The app takes a chapter to be behind
 * them with its last step, so that one can't be had while anything the story still needs is to do.
 */

/** Somebody or something on a map that a step is done at, by the event it sets off. */
export interface Goal {
    readonly map: number;
    readonly event: number;
    /** what its spot is called, where neither who stands there nor the room says it */
    readonly called?: string;
}
/** A way out of a map that a step is done by: the one to that map. */
export interface WayGoal {
    readonly map: number;
    readonly to: number;
    readonly called?: string;
}
export const isWay = (goal: Goal | WayGoal): goal is WayGoal => 'to' in goal;
export const goalPin = (goal: Goal | WayGoal): string =>
    isWay(goal) ? `goal-${goal.map}-to-${goal.to}` : `goal-${goal.map}-${goal.event}`;

export interface Step {
    /** Never changes once released: a player's own ticks are kept by it. */
    readonly id: `step-${string}`;
    readonly title: string;
    readonly text: string;
    readonly place: string;
    /** where one sets out for it, with its spot there, if that is another place */
    readonly sets?: string;
    readonly goal?: Goal | WayGoal;
    /** a seed, a chest or somebody with a pin of their own */
    readonly pin?: string;
    /** things of Items it can't be done without, each had for good with the others of its kind. Their names are drawn
     * at every spoiler level, as soon as the step is told of: none that a step beside it gives */
    readonly needs?: readonly string[];
    /** None for the last, which the game never saves. */
    readonly over: Stretch | null;
    /** done in any order with its neighbours: told as soon as the first is */
    readonly isFree?: true;
    /** once it is over, what was left of its chapter in front of it can't be done any more */
    readonly isShut?: true;
}

export interface Chapter {
    readonly id: `chapter-${string}`;
    readonly title: string;
    readonly steps: readonly Step[];
}

/** A Mana Seed under the seal: before that its mark may be of one stolen, or not yet touched. */
export const sealed = (mark: number): Stretch => ({ mark, least: 1, most: 2 });

/* the first spell of each spirit that a crystal orb answers to: a spirit gives all of its magic at once */
const ORB_SPELL = {
    earth: 'spell-3-0-0',
    water: 'spell-3-1-0',
    wind: 'spell-3-3-0',
    fire: 'spell-3-2-0',
    light: 'spell-2-7-1',
    dark: 'spell-3-6-0',
    moon: 'spell-3-4-0',
} as const;
const ROPE = goodId(6);

const SWORD: Chapter = {
    id: 'chapter-sword',
    title: 'The Old Sword',
    steps: [
        {
            id: 'step-sword',
            title: 'Find a way out of the stream',
            text: 'There is no climbing back up. Follow the water to the old sword that stands in it, and pull.',
            place: 'below-the-falls',
            goal: { map: 128, event: 0x103, called: 'The old sword' },
            over: from(0x10, 1),
        },
        {
            id: 'step-home',
            title: 'Go home to the village',
            text: 'The sword cuts the bushes in the way. In a fight, wait for the gauge to fill again before each blow: one struck early is weak.',
            place: 'potos',
            goal: { map: 131, event: 0x10c },
            over: from(0x10, 5),
        },
        {
            id: 'step-pit',
            title: 'Speak to your friends in the village',
            text: 'You end up below, with something large. Keep away from it while your gauge fills, then strike once and step back.',
            place: 'potos',
            goal: { map: 131, event: 0x10c },
            over: from(0x10, 7),
        },
        {
            id: 'step-elder',
            title: 'Hear what the elder decides',
            text: 'Before you leave the village, open the chest downstairs in his house.',
            place: 'potos',
            goal: { map: 131, event: 0x10b, called: 'Man near the way out' },
            over: from(0x10, 11),
        },
        {
            id: 'step-palace',
            title: 'Go to the Water Palace',
            text: 'It lies past Potos Field and the crossroads. The first shot from the cannon in Potos Field is paid for, and takes you there. Speak to both of those inside until you have held up the sword.',
            place: 'water-palace',
            goal: { map: 139, event: 0x130 },
            over: from(0x11, 11),
        },
    ],
};

const THREE: Chapter = {
    id: 'chapter-three',
    title: 'Two Who Come Along',
    steps: [
        {
            id: 'step-castle',
            title: 'Look in at Pandora Castle',
            text: 'If you are caught on the road there, wait: help comes. Whoever storms out of the castle without you can be found again in the Haunted Forest.',
            place: 'pandora-castle',
            goal: { map: 266, event: 0x180 },
            over: from(0x13, 2),
        },
        {
            id: 'step-navel',
            title: 'Go down into Gaia’s Navel',
            text: 'The cave is past Pandora Field. It leads down to the Dwarf Village.',
            place: 'gaias-navel',
            goal: { map: 25, to: 284 },
            over: from(0x11, 12),
        },
        {
            id: 'step-smith',
            title: 'Have the smith see to your sword',
            text: 'The forge is in the Dwarf Village, and he wants 100 GP. From now on he can better any weapon you have an orb for.',
            place: 'dwarf-village',
            goal: { map: 294, event: 0x1b0 },
            over: from(0x14, 2),
        },
        {
            id: 'step-show',
            title: 'See the dwarves’ show',
            text: 'It costs 50 GP. Then go back to the elder’s room beside it.',
            place: 'dwarf-village',
            /* the one who stands there isn't named before he comes along */
            goal: { map: 296, event: 0x1ca, called: 'The elder’s room' },
            over: from(0x15, 5),
        },
        {
            id: 'step-quake',
            title: 'Find out what shakes the ground',
            text: 'Walk back into the village with your HP full. Nothing happens until the smith has seen to your sword.',
            place: 'dwarf-village',
            goal: { map: 295, to: 287 },
            over: from(0x14, 4),
        },
        {
            id: 'step-axe',
            title: 'Buy the axe',
            text: 'The smith has one for 100 GP. It breaks the boulders the sword can’t.',
            place: 'dwarf-village',
            goal: { map: 294, event: 0x1b0 },
            over: from(0x14, 7),
        },
        {
            id: 'step-forest',
            title: 'Find the castle in the Haunted Forest',
            text: 'Go north from Gaia’s Navel. The axe clears away the two horned figures in the wood. If the girl isn’t with you, look for her in the forest first.',
            place: 'haunted-forest',
            goal: { map: 31, to: 196, called: 'The castle' },
            over: from(0x17, 1),
        },
        {
            id: 'step-witch',
            title: 'Climb to the lady of the castle',
            text: 'Afterwards open both chests in her chamber: one holds the whip, which takes you over gaps from here on.',
            place: 'witchs-castle',
            goal: { map: 306, event: 0x1e3 },
            over: from(0xd9, 2),
        },
        {
            id: 'step-falls',
            title: 'Look behind the waterfall',
            text: 'The cave is beside the Water Palace. Go in healed: a fight waits below. Whoever is freed there gives you magic.',
            place: 'underground-cave',
            goal: { map: 277, event: 0x233, called: 'Deep in the cave' },
            over: from(0xa9, 1),
        },
    ],
};

const SEEDS: Chapter = {
    id: 'chapter-seeds',
    title: 'Earth and Ruins',
    steps: [
        {
            id: 'step-lava',
            title: 'Cool the lava below the dwarves',
            text: 'Cast the water spirit’s magic on the crystal orb there: any spell of the sprite’s will do.',
            place: 'dwarf-village',
            goal: { map: 291, event: 0x239, called: 'Crystal orb' },
            needs: [ORB_SPELL.water],
            over: from(0x18, 2),
        },
        {
            id: 'step-earth',
            title: 'Reach the seed below the earth',
            text: 'Have the whip in hand where a post stands across a gap. At the end touch the seed.',
            place: 'underground-palace',
            pin: 'seed-276',
            over: sealed(0x91),
        },
        {
            id: 'step-ruins',
            title: 'Look into the ruins south of Pandora',
            text: 'Hear what they say at Pandora Castle first. The people inside the ruins aren’t themselves.',
            place: 'pandora-ruins',
            goal: { map: 167, event: 0x173 },
            over: from(0x1a, 8),
        },
        {
            id: 'step-rope',
            title: 'Fetch a rope from Gaia’s Navel',
            text: 'It is in a chest where the lava used to be. Without it nobody lets you down the new hole in the Dwarf Village. On your way: open the six chests in the treasury of Pandora Castle now. Weapon orbs from elsewhere can shut two of them for good.',
            place: 'gaias-navel',
            pin: 'chest-289-1671',
            over: from(0xd7, 1),
        },
        {
            id: 'step-thieves',
            title: 'Go after the thieves',
            text: 'Climb down the hole in the Dwarf Village. A chest on their ship holds a weapon orb.',
            place: 'iron-ship',
            goal: { map: 317, event: 0x36a },
            needs: [ROPE],
            over: from(0x1b, 5),
        },
        {
            id: 'step-return',
            title: 'Bring the seed back where it belongs',
            text: 'Nobody saves your game in the palace, and you are expected: sleep and save at the inn in Pandora first. Then hold the sword up to the seed once more, and speak to the woman beside it.',
            place: 'water-palace',
            pin: 'seed-139',
            over: from(0x1e, 7),
        },
    ],
};

const UPPER: Chapter = {
    id: 'chapter-upper',
    title: 'The Upper Land',
    steps: [
        {
            id: 'step-upper',
            title: 'Fly to the Upper Land',
            text: 'The cannon in Potos Field reaches that far now, for 50 GP. Before you go, speak to the knight in the Water Palace: he has a weapon orb for you, and is gone once you have flown.',
            place: 'potos-field',
            goal: { map: 159, event: 0xce },
            over: from(0x20, 1),
        },
        {
            id: 'step-moogles',
            title: 'Give the moogles their village back',
            text: 'It is reached from the summer wood. Beat everyone who has moved in, then walk out of it. Two chests with weapon orbs stand there: open them now, for each is gone once you have found two of its kind.',
            place: 'moogle-village',
            goal: { map: 58, to: 59 },
            over: from(0x20, 3),
        },
        {
            id: 'step-seasons',
            title: 'Walk once through the whole year',
            text: 'Speak to a moogle in the village first. Then go from spring through summer, autumn and winter into spring again, and never turn back.',
            place: 'upper-land',
            goal: { map: 49, to: 52 },
            over: from(0x21, 2),
        },
        {
            id: 'step-wind',
            title: 'Reach the seed of the wind',
            text: 'Go through the village the wood hid. Something waits in the clearing behind it.',
            place: 'wind-palace',
            pin: 'seed-273',
            over: sealed(0x92),
        },
        {
            id: 'step-west',
            title: 'Open the way out of the wood',
            text: 'Cast the wind spirit’s magic on the crystal orb in the Upper Land.',
            place: 'upper-land',
            goal: { map: 41, event: 0x25a, called: 'Crystal orb' },
            needs: [ORB_SPELL.wind],
            over: from(0x20, 4),
        },
        {
            id: 'step-matango',
            title: 'Call on the king of Matango',
            text: 'He sends you to the cave behind the castle. The chest upstairs in his bedroom holds a weapon orb: open it now, for it is gone once you have found two of its kind.',
            place: 'matango',
            goal: { map: 337, event: 0x261, called: 'The king' },
            over: from(0x24, 3),
        },
        {
            id: 'step-cave',
            title: 'Search the cave behind Matango',
            text: 'Cast the earth spirit’s magic on the crystal orb in the side cave. The whip takes you over the gaps. Heal before you go into the hollow.',
            place: 'matango-cave',
            goal: { map: 307, event: 0x27e, called: 'Crystal orb' },
            needs: [ORB_SPELL.earth],
            over: from(0x24, 7),
        },
    ],
};

const SAND: Chapter = {
    id: 'chapter-sand',
    title: 'Sand and Snow',
    steps: [
        {
            id: 'step-desert',
            title: 'Take the cannon to the desert',
            text: 'The cannon in the north of the Upper Land flies there for 50 GP. Wherever you land, keep walking: you are picked up before long.',
            place: 'desert',
            sets: 'upper-land',
            pin: 'cannon-158-208',
            over: from(0x28, 1),
        },
        {
            id: 'step-ship',
            title: 'Find the other two on the ship',
            text: 'The sailor in Cabins 2 helps you past the guards. Look in the stores, then in the captain’s room.',
            place: 'sandship',
            goal: { map: 319, event: 0x296 },
            over: from(0x28, 12),
        },
        {
            id: 'step-stove',
            title: 'Find out what keeps the snow warm',
            text: 'The cannon in Kakkara flies to the Ice Country for 50 GP. In the resort, knock on the big stove.',
            place: 'snow-town',
            pin: 'gift-194-908',
            over: from(0xaa, 1),
        },
        {
            id: 'step-ice',
            title: 'Climb the castle of ice',
            text: 'The cat in the Frosty Forest is the last to save your game before it. Inside, the whip takes you over the gaps. In the pool all three have to be beaten before the way goes on.',
            place: 'ice-castle',
            goal: { map: 364, event: 0x66d },
            over: from(0x26, 6),
        },
        {
            id: 'step-fire',
            title: 'Take the seed back to the Fire Palace',
            text: 'It is in the Kakkara Desert, and the cannon back there costs 50 GP. The water spirit’s magic helps with the crystal orb among the pillars, and the whip over the gaps.',
            place: 'fire-palace',
            pin: 'seed-349',
            needs: [ORB_SPELL.water, ORB_SPELL.fire],
            over: sealed(0x93),
        },
    ],
};

/* said twice, for both are the last calls before the way back shuts */
const CASTLE_SHUTS = 'Nobody gets back into this castle once you have left it';

const EMPIRE: Chapter = {
    id: 'chapter-empire',
    title: 'In the Empire',
    steps: [
        {
            id: 'step-number',
            title: 'Ask around for a secret number',
            text: 'The cannon in Kakkara flies to Southtown now, for 50 GP. A woman in one of the houses knows a number.',
            place: 'southtown',
            goal: { map: 124, event: 0x399, called: 'Woman in this house' },
            over: from(0x30, 2),
        },
        {
            id: 'step-southtown',
            title: 'Slip into Northtown',
            text: 'Give the number to the man by the sewers in Southtown, and go through below.',
            place: 'southtown',
            goal: { map: 114, event: 0x3a3, called: 'Man who wants a number' },
            over: from(0x32, 1),
        },
        {
            id: 'step-halls',
            title: 'Search the ruins of Northtown',
            text: 'Two chests with weapon orbs stand outside, and one is inside. Go in with your HP full: two fights follow close on each other.',
            place: 'northtown-ruins',
            goal: { map: 408, event: 0x559 },
            over: from(0x32, 2),
        },
        {
            id: 'step-news',
            title: 'Go back to those who hide in Northtown',
            text: 'Shop and have your weapons bettered before you follow them. The castle comes next, and you don’t choose when you leave it.',
            place: 'northtown',
            goal: { map: 115, to: 123, called: 'One of the houses' },
            over: from(0x32, 3),
        },
        {
            id: 'step-invited',
            title: 'Go to the castle as a guest',
            text: `${CASTLE_SHUTS}. Until you go into the throne room you can still fetch what it holds, but for one chest in the cellars. Nobody saves your game in there: do it at the inn in Northtown first.`,
            place: 'empire-castle',
            goal: { map: 387, event: 0x51d },
            over: asGuest(2),
        },
        {
            id: 'step-cellars',
            title: 'Get out of the cellars',
            text: 'Speak to everyone there, then to the guard. The chest in Cellars 1 holds 1000 GP.',
            place: 'empire-castle',
            goal: { map: 380, event: 0x526 },
            over: asGuest(4),
        },
        {
            id: 'step-throne',
            title: 'Climb to the throne room',
            text: `${CASTLE_SHUTS}, and from the throne room there is no turning round. On your way out of the cellars open the chest with 1000 GP in Cellars 1: it is gone once you walk into the front hall. Then open the two with weapon orbs in Room 1.`,
            place: 'empire-castle',
            goal: { map: 390, to: 391 },
            over: from(0x35, 8),
            isShut: true,
        },
        {
            id: 'step-thanks',
            title: 'Take the king home to Matango',
            text: 'He tells you how to fly. After that every place on the world is open, in any order.',
            place: 'matango',
            goal: { map: 224, event: 0x278, called: 'The king' },
            /* 15 from the rescue until he is home, and 10 from then on */
            over: { mark: 0x24, least: 10, most: 10 },
        },
    ],
};

const SKIES: Chapter = {
    id: 'chapter-skies',
    title: 'Where the Wings Take You',
    steps: [
        {
            id: 'step-dark',
            title: 'Reach the seed in the mountains',
            text: 'The palace opens from a cave on the ledges of the Mountain Road, near Mandala. Have the whip with you for the gaps.',
            place: 'dark-palace',
            pin: 'seed-375',
            over: sealed(0x95),
            isFree: true,
        },
        {
            id: 'step-gold',
            title: 'Ask in Gold City about the tower',
            text: 'The one who stands in the north of the town knows who had the key.',
            place: 'gold-city',
            goal: { map: 113, event: 0xb3 },
            over: from(0x30, 3),
            isFree: true,
        },
        {
            id: 'step-key',
            title: 'Look for the tower’s key in Southtown',
            text: 'The woman who knew the number has found something among her husband’s things.',
            place: 'southtown',
            goal: { map: 124, event: 0x399, called: 'Woman in this house' },
            over: from(0x37, 1),
            isFree: true,
        },
        {
            id: 'step-light',
            title: 'Climb the golden tower',
            text: 'The key from Southtown opens it. A fight waits in each of its two halls. Its two chests hold weapon orbs.',
            place: 'gold-tower',
            pin: 'seed-120',
            over: sealed(0x94),
            isFree: true,
        },
        {
            id: 'step-moon',
            title: 'Cross the sea of stars',
            text: 'It begins at the end of the Kakkara Desert. In the darkness of the palace, cast the light spirit’s magic on the crystal orb: the golden tower comes first.',
            place: 'moon-palace',
            pin: 'seed-351',
            over: sealed(0x96),
            isFree: true,
        },
        {
            id: 'step-tasnica',
            title: 'See the king of Tasnica',
            text: 'Go in healed. Afterwards speak to him and to the knight beside him: you are given a weapon orb.',
            place: 'tasnica',
            goal: { map: 51, event: 0x2d4 },
            over: from(0x3c, 6),
            isFree: true,
        },
        {
            id: 'step-sage',
            title: 'Take the sage’s test',
            text: 'He is home only once you have been to three palaces and to Tasnica. Rest first, and take the whip for the gaps: those at the far end of his cave are your match in everything.',
            place: 'sages-cave',
            goal: { map: 18, event: 0x3dc },
            over: from(0x3f, 6),
        },
    ],
};

const SUNKEN: Chapter = {
    id: 'chapter-sunken',
    title: 'What Lay Below the Sea',
    steps: [
        {
            id: 'step-tree',
            title: 'Go into the palace on the coral',
            text: 'It stands on the coral in the southern sea. A chest in Hall 3 holds a sword orb.',
            place: 'tree-palace',
            goal: { map: 238, event: 0x4b4 },
            /* the eighth seed's own mark comes down again near the end */
            over: from(0x45, 2),
        },
        {
            id: 'step-city',
            title: 'Find a way through the city below',
            text: 'Speak to the knight above first. Chests with weapon orbs stand in the tunnels and in the ruins.',
            place: 'lost-continent',
            goal: { map: 434, event: 0x59b },
            over: from(0x40, 4),
        },
        {
            id: 'step-round',
            title: 'Reach the round room',
            text: 'Seven rooms on the way each have a crystal orb that wants another spirit’s magic, and there are gaps for the whip. More than one fight waits at the end. Go in with full HP and MP.',
            place: 'tree-palace',
            goal: { map: 418, event: 0x4a2 },
            needs: Object.values(ORB_SPELL),
            over: from(0x41, 3),
        },
    ],
};

const CLOUDS: Chapter = {
    id: 'chapter-clouds',
    title: 'Behind the Clouds',
    steps: [
        {
            id: 'step-clouds',
            title: 'Fly to the land behind the clouds',
            text: 'Hear what they tell you above the city, then fly to where the clouds have parted.',
            place: 'pure-land',
            goal: { map: 204, event: 0x5ed },
            over: from(0x46, 1),
        },
        {
            id: 'step-gates',
            title: 'Walk on to the great tree',
            text: 'A guardian keeps each part of the way shut, and each leaves you a weapon orb. Offered to save on the way, say yes.',
            place: 'pure-land',
            goal: { map: 235, to: 236, called: 'The tree' },
            over: from(0x46, 7),
        },
        {
            id: 'step-fortress',
            title: 'Go aboard the fortress',
            text: 'The last way of all, with many gaps for the whip. Have every weapon bettered and your bags full before you land on it.',
            place: 'mana-fortress',
            goal: { map: 255, to: 248, called: 'The way in' },
            over: null,
        },
    ],
};

export const CHAPTERS: readonly Chapter[] = [
    ...[SWORD, THREE, SEEDS, UPPER, SAND, EMPIRE, SKIES, SUNKEN, CLOUDS],
];
export const STEPS: readonly Step[] = CHAPTERS.flatMap(c => c.steps);
