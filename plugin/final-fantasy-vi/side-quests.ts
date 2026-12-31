import type { Catalogue, CatalogueMission, Condition } from '@mabelguide/sdk';
import { FIRST_ESPERS, happened, isOpened, isWithHim, isWorn } from './flags.js';
import { ITEM_NAMES } from './names.js';
import { WORLD_IDS } from './places.js';
import { SHIP_AGAIN, TURNED } from './steps.js';

/*
 * What the story never asks for, and which mark in the save says it is done. A title names a place
 * people talk of, never who is there: that is told by finding them.
 */

interface Side {
    /** Never changes once released. */
    readonly id: string;
    readonly title: string;
    readonly section: string;
    readonly where: string;
    readonly needs?: string;
    readonly reward?: string;
    readonly detail: string;
    readonly done: Condition;
    /** From when it can be done, so may be told. */
    readonly from: Condition;
    /** Once this holds there is no way back to it. */
    readonly lost?: Condition;
    /** Its pin on World Map 1 or 2. */
    readonly pin?: string;
    /** Whom it is fought against: their numbers in the cartridge. */
    readonly foes?: readonly number[];
}

/* in the bag, or on somebody: what is worn isn't in the bag */
const holds = (name: string): Condition => {
    const item = ITEM_NAMES.indexOf(name);
    return { any: [{ has: `item_${item}` }, isWorn(item)] };
};
const holdsEsper = (esper: number): Condition => ({ has: `esper_${esper}` });
const foundAgain = (person: number): Condition => ({ all: [happened(TURNED), isWithHim(person)] });

const FALLS = happened(0x03f);
const THIEVES = happened(FIRST_ESPERS);
const AIRSHIP = happened(0x06b);
const AFTER = happened(SHIP_AGAIN);
const GONE = happened(TURNED);
/** whoever lay in the cave is seen to: the mark before it is only of coming in */
const CAVE = 0x199;

/** he was left behind on the floating land: somebody else lies in the cave */
const DIED = happened(0x0a3);
/** Thamasa was left behind once whoever lay there was well: only then does he fight at the Colosseum,
 *  or she go to paint in Jidoor */
const MOVED_ON = happened(0x19f);

/** what the clock hides counts among the chests */
const CLOCK = 73;

const ERRANDS = 'Errands';
const OTHERS = 'Looking for the Others';
const DEEPER = 'Places Off the Way';
const DRAGONS = 'Eight Dragons';

const errands: readonly Side[] = [
    {
        id: 'letters',
        title: 'Write for the wounded soldier',
        section: ERRANDS,
        where: 'Mobliz, the house with the sick',
        reward: 'Tintinabar',
        detail: 'Read him his letter, then send what he asks for by the pigeon at the post. Come back until he has nothing more to send. Each costs some GP.',
        done: happened(0x28d),
        from: FALLS,
        lost: GONE,
        pin: 'place-0-157-220-115',
    },
    {
        id: 'clock',
        title: 'Set the stopped clock',
        section: ERRANDS,
        where: 'Zozo, in one of the houses',
        reward: 'Chain Saw',
        detail: 'Everybody in that town lies about the time, so each hour they name is wrong. What nobody names is right: 6:10:50.',
        done: isOpened(CLOCK),
        from: THIEVES,
    },
    {
        id: 'thief',
        title: 'Go after the thief in the mining town',
        section: ERRANDS,
        where: 'Narshe, the house full of chests, then up to the cliffs',
        reward: 'A new friend, or a relic that halves what spells cost',
        detail: 'Follow him up through the mine. At the cliff he holds somebody: wait and do nothing until he lets go, then speak to the one he held. Speak to the thief instead and you get the relic.',
        /* both stand on the cliff until he has the friend or the relic */
        done: { all: [happened(0x23f), { not: happened(0x641) }] },
        from: happened(0x070),
        lost: GONE,
        pin: 'place-0-20-84-33',
    },
    {
        id: 'auction',
        title: 'Buy both stones at the auction',
        section: ERRANDS,
        where: 'Jidoor, the auction house',
        needs: 'About 30,000 GP for the two',
        reward: 'Two espers',
        detail: 'What is offered changes each time. Leave and come in again until a stone comes up, and let the toys go.',
        done: { all: [happened(0x16c), happened(0x16d)] },
        from: AIRSHIP,
    },
    {
        id: 'tzen-stone',
        title: 'Buy from the man hidden in the trees',
        section: ERRANDS,
        where: 'Tzen, among the trees at the edge of town',
        reward: 'An esper',
        detail: 'He is hard to see. Walk along the trees and press A.',
        done: happened(0x27c),
        from: AIRSHIP,
    },
];

const others: readonly Side[] = [
    {
        id: 'held-house',
        title: 'Go into the house that is coming down',
        section: OTHERS,
        where: 'Tzen',
        detail: 'You have six minutes to reach the child at the very bottom. Whoever lets you do it is who you look for.',
        done: foundAgain(5),
        from: AFTER,
        pin: 'place-1-305-130-179',
    },
    {
        id: 'broken-village',
        foes: [363, 364, 365],
        title: 'Go back to the village of children',
        section: OTHERS,
        where: 'Mobliz',
        detail: 'Speak to everybody below the houses, and to the dog. This time the one who comes for them can be beaten: he is weak to poison and takes in lightning.',
        done: foundAgain(0),
        from: AFTER,
        pin: 'place-1-158-237-135',
    },
    {
        id: 'letters-from-zozo',
        title: 'Find who writes to the girl in Maranda',
        section: OTHERS,
        where: 'Zozo, then the mountain behind it',
        needs: 'Rust-Rid, for a door that won’t open',
        detail: 'Look at the flowers and the letter in her house, then see where the bird flies. Somebody in Zozo sells the Rust-Rid for 1,000 GP. A dragon sits on the mountain.',
        done: foundAgain(2),
        from: AFTER,
        pin: 'place-1-221-43-130',
    },
    {
        id: 'cave-on-the-plain',
        foes: [281],
        title: 'Look into the cave on the wild plain',
        section: OTHERS,
        where: 'Cave in the Veldt, in the north-east',
        detail: 'Find the switches in its walls. Somebody lies hurt behind what lives at the end, which is weak to fire and poison and gets up a second time. Afterwards walk into Thamasa and out again, twice: whoever it was goes on from there.',
        done: happened(CAVE),
        from: AFTER,
        pin: 'place-1-353-207-89',
    },
    {
        id: 'striker',
        title: 'Bet what the man in black wants',
        section: OTHERS,
        where: 'Colosseum',
        needs: 'The blade that lay in the cave in the Veldt',
        detail: 'Go there with it and ask who has been looking for it. Bet it, and win. If somebody else lay in that cave, he is not coming back.',
        done: foundAgain(3),
        lost: DIED,
        from: MOVED_ON,
        pin: 'place-1-413-50-17',
    },
    {
        id: 'painter',
        foes: [286, 328],
        title: 'See about the paintings in Jidoor',
        section: OTHERS,
        where: 'Jidoor, the rich man’s house',
        detail: 'Put the light on, look at the pictures, and find the way down. One of them in the last room is no picture: hit it while the demon shows, not the lady. It is weak to fire and pearl.',
        done: happened(0x253),
        /* she lay in the cave herself if he died: till she has moved on, the pictures are only pictures */
        from: { all: [AFTER, { any: [{ not: DIED }, MOVED_ON] }] },
        pin: 'place-1-198-34-156',
    },
    {
        id: 'marching',
        title: 'Look at the people who walk round the tower',
        section: OTHERS,
        where: 'Fanatics’ Tower',
        needs: 'The girl who paints, in your party',
        detail: 'Speak to the old man among them. He hears nobody unless his granddaughter is with you.',
        done: foundAgain(7),
        from: AFTER,
        pin: 'place-1-362-160-126',
    },
    {
        id: 'star-mountains',
        title: 'Land among the mountains shaped like a star',
        section: OTHERS,
        where: 'Phoenix Cave, only by air',
        needs: 'Two parties, so eight friends at best',
        detail: 'Fly in and put two parties together. They open the way for each other by standing on switches. A red dragon in here fears ice and water.',
        done: foundAgain(1),
        from: AFTER,
    },
    {
        id: 'wild-again',
        title: 'Fight on the wild plain once more',
        section: OTHERS,
        where: 'The Veldt',
        needs: 'A free place in your party',
        detail: 'He turns up after a fight, as he did the first time. No meat needed.',
        done: foundAgain(11),
        from: AFTER,
    },
    {
        id: 'mine-again',
        title: 'Go back through the mine in Narshe',
        section: OTHERS,
        where: 'Narshe, the cave you once held with three parties',
        detail: 'If the thief let somebody go at the cliff, he is here either way. Look at the wall behind him afterwards: a charm lies there that keeps every chance fight away.',
        done: foundAgain(10),
        from: AFTER,
        pin: 'place-1-32-115-33',
    },
    {
        id: 'white-cave',
        foes: [272],
        title: 'Follow the tracks above Narshe',
        section: OTHERS,
        where: 'Narshe, the cave behind the ice on the cliffs',
        needs: 'The one from the mine, in your party',
        detail: 'Fight what is in the ice, then jump in where it was. At the end of the cave look at the carved bone: its owner fears fire.',
        done: foundAgain(13),
        from: foundAgain(10),
        pin: 'place-1-32-115-33',
    },
    {
        id: 'swallowed',
        foes: [369],
        title: 'Let yourself be swallowed',
        section: OTHERS,
        where: 'A small island in the north-east',
        detail: 'Fight there and let the big worm take everybody, one after the other. Inside, time your steps under the falling roof.',
        done: foundAgain(12),
        from: AFTER,
    },
];

const deeper: readonly Side[] = [
    {
        id: 'teacher',
        title: 'Look for the teacher near Narshe',
        section: DEEPER,
        where: 'A cabin on the plain, north-east of Narshe',
        needs: 'The king’s brother, in your party',
        reward: 'The last Blitz',
        detail: 'The cabin stands among five trees. Walk into the middle of them.',
        done: happened(0x2af),
        from: AFTER,
        pin: 'place-1-127-140-20',
    },
    {
        id: 'locked-houses',
        title: 'Open the locked houses in Narshe',
        section: DEEPER,
        where: 'Narshe, the weapon shop',
        needs: 'Somebody who picks locks',
        reward: 'A sword or an esper, as you choose',
        detail: 'The old man has a stone and can make a sword of it. As a stone it teaches the strongest spell there is, and the sword can’t be turned back.',
        done: happened(0x0b6),
        from: AFTER,
        pin: 'place-1-32-115-33',
    },
    {
        id: 'frozen',
        foes: [324],
        title: 'See what is still in the ice',
        section: DEEPER,
        where: 'Narshe, up on the cliffs',
        reward: 'An esper',
        detail: 'It is weak to fire and takes in ice.',
        done: happened(0x29e),
        from: AFTER,
        pin: 'place-1-32-115-33',
    },
    {
        id: 'castle-dream',
        foes: [287, 288, 289, 290],
        title: 'Spend a night in the empty castle',
        section: DEEPER,
        where: 'Doma Castle',
        needs: 'The knight, in a full party of four',
        reward: 'An esper, and every one of his sword skills',
        detail: 'Sleep in the beds. What follows takes a while, so save first.',
        done: happened(0x0da),
        from: foundAgain(2),
        pin: 'place-1-285-171-75',
    },
    {
        id: 'rising-rock',
        foes: [291],
        title: 'Take the old man to his monster',
        section: DEEPER,
        where: 'Ebot’s Rock, north of Thamasa',
        needs: 'The old man and the girl who paints, in your party',
        reward: 'A Lore of his own',
        detail: 'Walk into Thamasa with both first. In the cave the floor throws you about. Pick up coral as you go: the chest that talks wants 22 pieces before it lets you by.',
        done: happened(0x19c),
        from: foundAgain(7),
        pin: 'place-1-405-249-223',
    },
    {
        id: 'halfway',
        title: 'Get off where the castle bumps into something',
        section: DEEPER,
        where: 'Figaro Castle, on its way under the sand',
        reward: 'An esper',
        detail: 'Take the castle from one side to the other until it stops halfway and you are asked. The way leads to a castle much older than this one.',
        done: happened(0x0c8),
        from: AFTER,
    },
    {
        id: 'queen',
        title: 'Look for the queen in the old castle',
        section: DEEPER,
        where: 'Ancient Castle',
        reward: 'A stronger esper, in place of the one you found there',
        detail: 'Stand before the right-hand throne, take five steps down and press A. The stairs that open are somewhere else in the castle.',
        done: happened(0x2dd),
        from: happened(0x0c8),
    },
    {
        id: 'magic-tower',
        foes: [293, 299, 304, 306, 307, 313, 323, 355, 356, 358],
        title: 'Climb the tower with magic alone',
        section: DEEPER,
        where: 'Fanatics’ Tower',
        reward: 'Gem Box, which lets one of you cast twice',
        detail: 'Nobody can strike in here. Whoever waits at the top casts one last spell as he falls that ends the whole party, so have Life 3 on somebody before that.',
        done: happened(0x2db),
        from: AFTER,
        pin: 'place-1-362-160-126',
    },
    {
        id: 'sky-hunter',
        foes: [285],
        title: 'Fight what hunts in the sky',
        section: DEEPER,
        where: 'Anywhere in the air',
        reward: 'An esper',
        detail: 'Fly about, and it finds you. It is weak to fire and pearl. It leaves early, and the harm you did it stays, so meet it again and again.',
        done: holdsEsper(13),
        from: AFTER,
    },
    {
        id: 'cursed',
        title: 'Break the curse on the shield',
        section: DEEPER,
        where: 'Narshe, from an old man in one of the locked houses',
        needs: 'Somebody who picks locks, and somebody to wear it through 256 fights',
        reward: 'Paladin Shld, the best there is',
        detail: 'It harms whoever wears it, so give them a relic that keeps all harm of that kind away, and let the others fight.',
        done: holds('Paladin Shld'),
        from: AFTER,
        pin: 'place-1-32-115-33',
    },
];

/* each is there until it is beaten: the game hides it by a mark of its own, once it can be met */
const dragon = (
    id: string,
    where: string,
    there: number,
    standing: number,
    foe: number,
    detail: string,
    from: Condition = AFTER,
): Side => ({
    id: `dragon-${id}`,
    title: `The dragon in ${where}`,
    foes: [foe],
    section: DRAGONS,
    where,
    detail,
    done: { all: [happened(there), { not: happened(standing) }] },
    from,
});
const dragons: readonly Side[] = [
    dragon(
        'narshe',
        'Narshe',
        TURNED,
        0x695,
        329,
        'On the cliffs. Weak to fire, and it takes in ice.',
    ),
    dragon('zozo', 'Mt. Zozo', 0x29a, 0x686, 331, 'Weak to lightning, and it takes in wind.'),
    dragon(
        'opera',
        'the Opera House',
        SHIP_AGAIN,
        0x387,
        332,
        'On the stage. Weak to wind and water.',
    ),
    dragon(
        'fanatics',
        'Fanatics’ Tower',
        TURNED,
        0x694,
        36,
        'Only magic works there. It uses pearl.',
    ),
    dragon(
        'phoenix',
        'Phoenix Cave',
        0x2d0,
        0x69c,
        339,
        'Weak to ice and water, and it takes in fire.',
    ),
    dragon(
        'ancient',
        'the Ancient Castle',
        0x2df,
        0x6a1,
        338,
        'Weak to lightning, and it takes in water.',
        happened(0x2df),
    ),
    dragon(
        'tower-gold',
        'the Tower, on one way',
        TURNED,
        0x6b3,
        336,
        'Weak to water, and it takes in lightning.',
        happened(0x2be),
    ),
    dragon(
        'tower-skull',
        'the Tower, on another way',
        TURNED,
        0x6b4,
        337,
        'Weak to fire and pearl. It is undead.',
        happened(0x2be),
    ),
];

export const SIDES: readonly Side[] = [...errands, ...others, ...deeper, ...dragons];

const missionOf = (side: Side): CatalogueMission => ({
    id: `side-${side.id}`,
    title: side.title,
    group: 'side',
    section: side.section,
    where: side.where,
    detail: side.detail,
    done: side.done,
    revealWhen: side.from,
    ...(side.needs === undefined ? {} : { needsText: side.needs }),
    ...(side.reward === undefined ? {} : { reward: side.reward }),
    ...(side.lost === undefined ? {} : { failed: side.lost }),
    ...(side.pin === undefined
        ? {}
        : {
              pins: [
                  {
                      locationId: WORLD_IDS[side.pin.startsWith('place-0') ? 0 : 1],
                      pinId: side.pin,
                  },
              ],
          }),
});

export const SIDE_QUESTS: Pick<Catalogue, 'missions' | 'missionSections'> = {
    missions: SIDES.map(missionOf),
    missionSections: [
        { section: ERRANDS, note: 'The story asks for none of these.', revealWhen: FALLS },
        {
            section: OTHERS,
            note: 'In any order, and as many as you like. Each of them makes the end easier.',
            revealWhen: AFTER,
        },
        { section: DEEPER, note: 'For a strong party.', revealWhen: AFTER },
        {
            section: DRAGONS,
            note: 'Beat all eight and an esper is yours.',
            revealWhen: AFTER,
        },
    ],
};
