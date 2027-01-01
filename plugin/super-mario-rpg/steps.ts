import { need } from '../console/need.js';
import type { Mark } from './marks.js';

/*
 * The story in short steps, in our own words: the place, and the one trick worth knowing. No title
 * says how a step turns out, and nobody is named before he is met. A step is over once any of its
 * marks is set (`over`), or once anything after it is: so no mark may be one that an earlier scene
 * can set too (cartridge.test.ts). Which scripts set each mark: README.md.
 */

export interface Step {
    /** Never changes once released: a player's own ticks are kept by it. */
    readonly id: `step-${string}`;
    readonly title: string;
    readonly text: string;
    /** the room it is done in, and there the spot or the one whose event it is; without one, its middle */
    readonly room: number;
    readonly event?: number;
    /** none for the last, which the game never saves */
    readonly over: readonly Mark[];
}

export interface Chapter {
    readonly id: `chapter-${string}`;
    readonly title: string;
    readonly steps: readonly Step[];
}

const START: Chapter = {
    id: 'chapter-start',
    title: 'Over the Rooftops',
    steps: [
        {
            id: 'step-keep',
            title: 'Fight through to the throne room',
            text: 'There is only one way, straight through the halls. In the fight at its end don’t strike the king: strike the chain that holds up the chandelier he stands on.',
            room: 10,
            event: 2502,
            over: ['7065.1'],
        },
        {
            id: 'step-pad',
            title: 'Set out from Mario’s Pad',
            text: 'Talk to the Toad who comes to the house, and let him show you timed presses: press again just as a blow lands. Everything later is easier for it. Then follow the path off the screen.',
            room: 16,
            event: 1396,
            over: ['7065.2'],
        },
        {
            id: 'step-way',
            title: 'Cross Mushroom Way',
            text: 'Three clearings, one after the other. Save on Mario’s Pad first, for there is no block on the way. Somebody bars the last clearing: press well when he strikes. Put on what he leaves behind, for it is your first weapon.',
            room: 205,
            event: 2808,
            over: ['7052.6'],
        },
        {
            id: 'step-chancellor',
            title: 'Tell the castle what happened',
            text: 'Go through the town to the castle at its top and speak in the throne room. Look round the castle on your way out.',
            room: 18,
            event: 3598,
            over: ['7062.0'],
        },
    ],
};

const KINGDOM: Chapter = {
    id: 'chapter-kingdom',
    title: 'Trouble in Mushroom Kingdom',
    steps: [
        {
            id: 'step-robbed',
            title: 'Talk to whoever cries in the town square',
            text: 'He stands on the way out of town, and has been robbed. He comes with you from here on.',
            room: 23,
            event: 332,
            over: ['7065.4'],
        },
        {
            id: 'step-thief',
            title: 'Catch the thief on Bandit’s Way',
            text: 'Follow the path to its last clearing, where he hides. He runs when he sees you, so walk up to him from behind, again and again, until he turns to fight. Fire hurts him most.',
            room: 206,
            over: ['704D.3', '7081.7'],
        },
        {
            id: 'step-siege',
            title: 'Take the coin back to town',
            text: 'All is not well there. Look into every house and each room of the castle before the throne room: those you help now give you things that nobody gives later. In the throne room it is thunder that hurts most.',
            room: 326,
            event: 373,
            over: ['7062.1', '7082.0'],
        },
        {
            id: 'step-advice',
            title: 'Hear what the Chancellor knows',
            text: 'He is in the throne room, and names somebody wise who may help.',
            room: 29,
            over: ['7065.5'],
        },
        {
            id: 'step-sewers',
            title: 'Find a way through Kero Sewers',
            text: 'The pipe is on the map of the world. Go on from pool to pool, and in the room of five pipes try each of them. Whoever sleeps at the far end may swallow your friend for a while: keep enough HP on Mario, and use thunder.',
            room: 302,
            event: 3121,
            over: ['7055.2'],
        },
        {
            id: 'step-river',
            title: 'Ride Midas River down',
            text: 'Steer into the coins. The man at the landing trades what you gather for Frog Coins, gives five more for a hundred in one ride, and lets you go again.',
            room: 67,
            /* not 7065.7: the Chancellor's talk sets that, two steps before */
            over: ['706D.6', '706D.7'],
        },
        {
            id: 'step-sage',
            title: 'Speak to the old one of the pond',
            text: 'He sits on the island at Tadpole Pond. Before you walk on, visit the other half of the pond: the tadpoles there make music, and three right songs are worth a present each.',
            room: 75,
            event: 1111,
            over: ['7066.1', '7066.2'],
        },
    ],
};

const FOREST: Chapter = {
    id: 'chapter-forest',
    title: 'Arrows from the Forest',
    steps: [
        {
            id: 'step-rose-town',
            title: 'Spend a night in Rose Town',
            text: 'Take Rose Way, and go to the inn between the arrows. Play with the boy there, then sleep. The Toad upstairs has something for you, but only until the arrows stop.',
            room: 85,
            event: 515,
            over: ['7066.3'],
        },
        {
            id: 'step-maze',
            title: 'Follow the arrows into Forest Maze',
            text: 'Go down the stumps of Forest Maze until you see a small figure walk ahead of you. At the crossroads follow it, and turn where it turns. In the fight a button is shut to you now and then: use one that is still open.',
            room: 232,
            event: 2448,
            over: ['7083.6', '7066.4'],
        },
        {
            id: 'step-mines',
            title: 'Go down into the mines of Moleville',
            text: 'Moleville lies past Pipe Vault, and the mines are behind it. Somebody you know takes your coins there: hunt him through the tunnels, and use fire again. What he drops opens a way that is blocked.',
            room: 279,
            event: 3201,
            over: ['7056.5'],
        },
        {
            id: 'step-bombs',
            title: 'Reach the deepest room of the mines',
            text: 'Set the bomb off where the way is shut. Save in the room before the last. There jumps do nothing, and the bombs he calls grow each time: strike him, not them, and waste no turn.',
            room: 271,
            over: ['7056.3'],
        },
        {
            id: 'step-cart',
            title: 'Bring the children out by mine cart',
            text: 'A or Y brakes, B jumps, and X uses up a mushroom you caught for speed. Brake before the bends and jump where the track is broken.',
            room: 284,
            event: 3190,
            /* not 7057.4: that is set before the ride, and this as all of them are home */
            over: ['706E.6'],
        },
    ],
};

const WEDDING: Chapter = {
    id: 'chapter-wedding',
    title: 'The Tower and the Chapel',
    steps: [
        {
            id: 'step-door',
            title: 'Follow Booster Pass to the tower',
            text: 'The first path hides a way into its wall. The tower’s door is locked: try it, and see who comes along.',
            room: 202,
            event: 1331,
            over: ['7053.6'],
        },
        {
            id: 'step-tower',
            title: 'Climb Booster Tower',
            text: 'Try the thin air over odd corners: blocks hide there. Under the roof you must hide behind the curtains. Move to one nobody is walking up to, and don’t wait too long. If you are found, jumps hurt their master most.',
            room: 192,
            event: 1364,
            over: ['7053.7', '7089.2'],
        },
        {
            id: 'step-hill',
            title: 'Chase them up Booster Hill',
            text: 'You run by yourself, and move only to the sides. Jump on barrels and Snifits to go faster; walking into one throws you back. Each time you touch Toadstool you win a Flower.',
            room: 258,
            event: 1360,
            over: ['704D.7', '7067.1', '7068.4'],
        },
        {
            id: 'step-chapel',
            title: 'Break up the wedding in Marrymore',
            text: 'If the front of the chapel is shut to you, go in at the back, through the kitchen. Then gather the four things the bride has lost, and be quick about it. In the fight jumps are the thing, for fire, ice and thunder do nothing.',
            room: 154,
            event: 663,
            over: ['704C.6', '7067.2'],
        },
        {
            id: 'step-return',
            title: 'Take Toadstool home',
            text: 'See her to the throne room in Mushroom Kingdom, rest if you like, and then leave town. You won’t be going alone.',
            room: 191,
            event: 729,
            over: ['705D.5'],
        },
        {
            id: 'step-news',
            title: 'Ask the old one of the pond for news',
            text: 'He has heard where a star came down. Until he has told you, no path leads on from Marrymore on the map of the world.',
            room: 75,
            event: 1111,
            over: ['706F.1', '7091.6'],
        },
    ],
};

const SEA: Chapter = {
    id: 'chapter-sea',
    title: 'What Fell into the Sea',
    steps: [
        {
            id: 'step-star-hill',
            title: 'Cross Star Hill',
            text: 'Talk to the flowers of each field, and its star gate opens. The small stars on the ground are wishes: stop and read them.',
            room: 159,
            event: 2406,
            over: ['708B.5', '7067.3'],
        },
        {
            id: 'step-elder',
            title: 'Ask after the star in Seaside Town',
            text: 'Everybody there seems a little odd. The elder’s house is the one to go to.',
            room: 208,
            event: 1134,
            over: ['7054.7', '7067.4'],
        },
        {
            id: 'step-dive',
            title: 'Find a way down in the Sea',
            text: 'Go through the caves of the Sea. Buy something of the one who keeps shop there, and he talks. Then jump into the whirlpools of the bay.',
            room: 174,
            event: 3206,
            over: ['7067.5'],
        },
        {
            id: 'step-password',
            title: 'Open the locked door of the Sunken Ship',
            text: 'Six rooms each give one hint about a word of six letters. It lies on the bed of the sea, and there is more than one of it. Behind the door use fire, and take the arms before the body.',
            room: 177,
            event: 3214,
            over: ['7058.6'],
        },
        {
            id: 'step-captain',
            title: 'Meet the captain of the Sunken Ship',
            text: 'The way leads on through the flooded hold. Beat his crew first. When he is alone and hurt he may call Mario out, one against one: heal before that, and press well.',
            room: 28,
            event: 3286,
            over: ['7058.7'],
        },
        {
            id: 'step-beach',
            title: 'Bring the star to Seaside Town',
            text: 'Save in the caves of the Sea before you walk in. Whatever you answer there, it ends on the beach. Thunder hurts the one you fight there, and when there are two of him only one is real.',
            room: 315,
            over: ['7086.0'],
        },
        {
            id: 'step-shed',
            title: 'Open the shed in Seaside Town',
            text: 'You have the key now. Everybody you let out has a present, so talk to them all.',
            room: 218,
            over: ['7086.6'],
        },
        {
            id: 'step-true-elder',
            title: 'Ask the elder where to go next',
            text: 'He is back in his own house. The shops are open again too.',
            room: 307,
            event: 1167,
            over: ['7088.5', '7067.6'],
        },
    ],
};

const CLIFFS: Chapter = {
    id: 'chapter-cliffs',
    title: 'Past the End of the Land',
    steps: [
        {
            id: 'step-desert',
            title: 'Cross Land’s End and go below',
            text: 'Climb the cliffs, and in the desert let the whirls in the sand pull you under. Down there golden heads tell your fortune. In the deepest room an old enemy makes doubles of your friends, so fell those as they come. When it is over, step on the button behind him.',
            room: 268,
            /* his: the button behind him is at the same spot */
            event: 1768,
            over: ['704F.3'],
        },
        {
            id: 'step-pipe',
            title: 'Leave the temple by its last pipe',
            text: 'It is beyond the deepest room. Nobody there picks a fight with you, nor where it comes out.',
            room: 427,
            event: 1677,
            over: ['7067.7'],
        },
        {
            id: 'step-landlady',
            title: 'Ask about the star in Monstro Town',
            text: 'The house with stairs belongs to somebody who knows everybody. Nobody here means you harm.',
            room: 395,
            event: 2059,
            over: ['708A.0'],
        },
        {
            id: 'step-cliff',
            title: 'Climb the tall cliff at Land’s End',
            text: 'It is the last field of Land’s End. Jump from one shell to the next as they line up. The faster you are up, the better the present, and you may climb as often as you like.',
            room: 407,
            event: 1809,
            over: ['706F.7'],
        },
        {
            id: 'step-valley',
            title: 'Follow the pipes of Bean Valley',
            text: 'Something sits on every pipe, and each pipe has a treasure of its own below. Beyond them somebody waters a flower that grows heads as you cut them: ice hurts them all. Pick up what it leaves.',
            room: 254,
            event: 2556,
            over: ['708C.3'],
        },
        {
            id: 'step-beanstalk',
            title: 'Climb the beanstalks of Bean Valley',
            text: 'Jump against the brick in the field after the fight, and climb what grows. At the top the right one leads on, and the left one ends at a treasure.',
            room: 378,
            over: ['7068.1'],
        },
    ],
};

const CLOUDS: Chapter = {
    id: 'chapter-clouds',
    title: 'The Kingdom in the Clouds',
    steps: [
        {
            id: 'step-statue-maker',
            title: 'Look in at the statue maker’s',
            text: 'His house is in the town of Nimbus Land. Look closely at the golden statues.',
            room: 341,
            event: 3638,
            over: ['705E.4'],
        },
        {
            id: 'step-statue',
            title: 'Get into the castle as a statue',
            text: 'Talk to him again when you are ready. In the hall a bird comes to polish the row: stay still, and jump just as the beak comes for you. If you aren’t caught you win a present.',
            room: 341,
            event: 3640,
            over: ['705F.3'],
        },
        {
            id: 'step-nest',
            title: 'Find the key to the inner castle',
            text: 'A guard who has had enough gives you a first key. In the nest strike the egg, and strike back what is thrown at you. No fire there.',
            room: 409,
            event: 3680,
            over: ['705F.5'],
        },
        {
            id: 'step-throne',
            title: 'Face the queen',
            text: 'She doesn’t stay to talk: go after her, through the castle and out. One of you may have to fight the bird alone. Fire hurts the bird, and ice does nothing to her.',
            room: 430,
            over: ['705F.4'],
        },
        {
            id: 'step-volcano',
            title: 'Jump into Nimbus Land’s hot springs',
            text: 'Look in at the shops of the town first. Then go down the clouds to the springs, and jump in.',
            room: 447,
            over: ['7068.2'],
        },
        {
            id: 'step-dragon',
            title: 'Go down to the heart of the volcano',
            text: 'Don’t stand in the lava. There is a shop on the way, and a room to save in. Ice for the one who lives there; when it gets up again, thunder and jumps, for then ice and fire do nothing.',
            room: 352,
            over: ['707E.0'],
        },
        {
            id: 'step-five',
            title: 'Catch the five who took the star',
            text: 'They wait at the way out. Strike the pink one first, for she heals the others. Then their ship: thunder, and keep your HP up for its great beam.',
            room: 393,
            event: 3338,
            over: ['707D.7'],
        },
        {
            id: 'step-king',
            title: 'Tell the king of the clouds',
            text: 'He is in the throne room of the castle, and knows of a way to the last star.',
            room: 440,
            event: 3778,
            over: ['7099.1'],
        },
        {
            id: 'step-bus',
            title: 'Take the bus from Nimbus Land',
            text: 'The stop is at the edge of the town in the clouds. You can come back later, so nothing is left behind.',
            room: 368,
            event: 3678,
            over: ['7070.2', '7098.1'],
        },
    ],
};

const KEEP: Chapter = {
    id: 'chapter-keep',
    title: 'Back at the Keep',
    steps: [
        {
            id: 'step-doors',
            title: 'Get past the six doors',
            text: 'Four of the six have to be passed: two are for jumping, two for fighting, two for thinking. Once in, you can’t turn back until it is done, and each gives a present. Save at the shop before you go in.',
            room: 266,
            over: ['7093.6'],
        },
        {
            id: 'step-roof',
            title: 'Climb to the roof of the Keep',
            text: 'Whoever you just freed heals you as often as you ask. The next one up changes colour, and what hurt him stops hurting: change with him. Then the sword itself: put out its eyes first, with fire or jumps.',
            room: 400,
            event: 2225,
            over: ['7093.7', '7068.5'],
        },
    ],
};

const FACTORY: Chapter = {
    id: 'chapter-factory',
    title: 'Behind the Sword',
    steps: [
        {
            id: 'step-clock',
            title: 'Cross the islands in the dark',
            text: 'The clock calls a different trick at every hour, and its bells help it: thunder for all three, jumps for the clock.',
            room: 223,
            event: 2596,
            over: ['708F.7'],
        },
        {
            id: 'step-pair',
            title: 'Ride the belts to the square island',
            text: 'Old faces come off the belts again, a little stronger. At the end two fight side by side: whichever falls first, the other climbs onto a great snake. Keep your strongest moves for that.',
            room: 103,
            over: ['7096.0'],
        },
        {
            id: 'step-clerk',
            title: 'Stop the first machine',
            text: 'This is the Factory, and you go up from rank to rank. Strike the one in charge before his hammers.',
            room: 469,
            event: 2606,
            over: ['7059.4'],
        },
        {
            id: 'step-managers',
            title: 'Stop the next two machines',
            text: 'Each boss brings stronger hammers with him than the last. Heal between the fights, for they come close together.',
            room: 471,
            event: 2618,
            over: ['7091.3'],
        },
        {
            id: 'step-chief',
            title: 'Stop the last machine',
            text: 'It is the machine and not the chief that hurts you. It takes ice and thunder, and no fire.',
            room: 470,
            event: 2603,
            over: ['708F.6'],
        },
        {
            id: 'step-forge',
            title: 'Go down to the forge',
            text: 'If something is still open elsewhere, do it first, and fill your bag. The first fight is won by thunder on the furnace beside him, or by going straight for him. In the second his head changes, and with it what he does and what hurts him: heal to full whenever you can.',
            room: 509,
            over: [],
        },
    ],
};

export const CHAPTERS: readonly Chapter[] = [
    START,
    KINGDOM,
    FOREST,
    WEDDING,
    SEA,
    CLIFFS,
    CLOUDS,
    KEEP,
    FACTORY,
];
export const STEPS: readonly Step[] = CHAPTERS.flatMap(({ steps }) => steps);

export const stepWith = (id: Step['id']): Step =>
    need(
        STEPS.find(step => step.id === id),
        `no step ${id}`,
    );
