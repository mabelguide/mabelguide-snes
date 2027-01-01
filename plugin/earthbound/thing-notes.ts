import { need } from '../console/need.js';
import { THING_NAMES } from './things.js';

/*
 * What each thing does, in our own words. How strong the food and the gear are is told by order and by
 * band, never by the cartridge's numbers: cartridge.test.ts holds each order and band against them.
 */

export const KINDS = {
    weapon: 'Weapons',
    worn: 'To wear',
    food: 'Food and drink',
    cure: 'Cures',
    fight: 'For a fight',
    mend: 'Broken things',
    other: 'Other',
} as const;
export type Kind = keyof typeof KINDS;

/** Who alone can use it, by their number among the four: others may carry it for them. */
type Only = 1 | 2 | 3 | 4;
export interface Note {
    readonly kind: Kind;
    readonly use: string;
    readonly only?: Only;
}

const nameOf = (thing: number): string => need(THING_NAMES[thing], `no thing ${thing}`);

/* ---- gear, each list from the weakest to the strongest ---- */

interface Rank {
    readonly kind: Kind;
    readonly what: string;
    readonly only?: Only;
    readonly stronger: string;
    /** things as strong as each other share a place */
    readonly order: ReadonlyArray<readonly number[]>;
}
const one = (...things: readonly number[]): ReadonlyArray<readonly number[]> =>
    things.map(thing => [thing]);
const HITS = 'Hits harder than';
const GUARDS = 'Guards better than';

export const RANKS: readonly Rank[] = [
    {
        kind: 'weapon',
        what: 'A bat',
        only: 1,
        stronger: HITS,
        order: [...one(17, 18, 19, 20, 21, 212), [22, 213], ...one(23, 214, 24, 26, 25, 27)],
    },
    {
        kind: 'weapon',
        what: 'A pan to hit with',
        only: 2,
        stronger: HITS,
        order: [...one(28, 29, 30, 31), [33, 248], ...one(32, 34)],
    },
    {
        kind: 'weapon',
        what: 'A gun',
        only: 3,
        stronger: HITS,
        order: one(36, 37, 38, 39, 40, 41, 42, 215, 43, 44, 45, 46, 47, 48),
    },
    {
        kind: 'weapon',
        what: 'Anybody can hit with it, but it misses more often than a bat does',
        stronger: HITS,
        order: one(49, 50, 51, 52, 53),
    },
    {
        kind: 'worn',
        what: 'Worn on the arm',
        stronger: GUARDS,
        order: [...one(64, 65, 66, 67), [68, 216], [69, 217], ...one(70, 71, 72)],
    },
    {
        kind: 'worn',
        what: 'Worn on the head, or in its place',
        stronger: GUARDS,
        order: [...one(74, 76, 75, 77, 81, 82, 221, 249), [83, 222], ...one(84, 85, 86)],
    },
    {
        kind: 'worn',
        what: 'A ribbon',
        only: 2,
        stronger: GUARDS,
        order: one(78, 79, 218, 219, 220, 80),
    },
];

const WEAKEST = 'The weakest of its kind.';
const GREAT_BLOWS = 'Great blows come far more often with it.';
const AWAKE = 'Helps against being sent to sleep.';
/* what a piece of gear does beside that */
const BESIDE: ReadonlyMap<number, string> = new Map([
    [26, GREAT_BLOWS],
    [27, 'It misses three times in four.'],
    [33, `${GREAT_BLOWS} It misses more often than other pans.`],
    [70, AWAKE],
    [71, AWAKE],
    [72, AWAKE],
]);

/* its name has somebody's in it, whom he may not have met: nothing is measured by it */
const NAMES_SOMEBODY = 249;
const rankNotes = ({ kind, what, only, stronger, order }: Rank): Array<[number, Note]> =>
    order.flatMap((things, i) => {
        const before = order.slice(0, i).filter(([first]) => first !== NAMES_SOMEBODY).pop()?.[0];
        return things.map((thing): [number, Note] => {
            const parts = [`${what}.`];
            parts.push(before === undefined ? WEAKEST : `${stronger} the ${nameOf(before)}.`);
            const more = BESIDE.get(thing);
            if (more !== undefined) parts.push(more);
            return [thing, { kind, use: parts.join(' '), ...(only ? { only } : {}) }];
        });
    });

/* ---- food, by how much HP it gives back ---- */

interface Heals {
    readonly says: string;
    /** the most HP it gives back; the next band begins above it */
    readonly upTo: number;
    readonly things: readonly number[];
}
export const CONDIMENTS = [118, 119, 120, 121, 122, 123, 124, 126] as const;
export const HEALS: readonly Heals[] = [
    { says: 'Gives back a little HP.', upTo: 30, things: [88, 89, 106, ...CONDIMENTS, 190, 224, 225, 232, 251, 103, 189, 198] },
    { says: 'Gives back some HP.', upTo: 70, things: [90, 91, 102, 107, 191, 223, 237] },
    { says: 'Gives back a good deal of HP.', upTo: 130, things: [92, 93, 94, 95, 108, 233, 234, 238, 239, 240] },
    { says: 'Gives back a lot of HP.', upTo: 360, things: [96, 235, 236, 241, 242, 243, 244, 245] },
];
export const HEALS_INTRO =
    'Of food, a little is up to 30 HP, some up to 70, a good deal up to 130, and a lot is more.';

const WITH_FOOD =
    'Keep it in the same bag as food: it is used up with the next meal, and the right one makes that better.';
const FOOD_BESIDE: ReadonlyMap<number, string> = new Map<number, string>([
    ...CONDIMENTS.map((thing): [number, string] => [thing, WITH_FOOD]),
    [92, 'Keep it long enough and it hatches.'],
    [224, 'You walk faster for a short while.'],
    [225, 'You walk faster for a while, longer than with the plain one.'],
]);
const foodNotes = ({ says, things }: Heals): Array<[number, Note]> =>
    things.map(thing => {
        const more = FOOD_BESIDE.get(thing);
        return [thing, { kind: 'food', use: more === undefined ? says : `${says} ${more}` }];
    });

/* ---- broken things ---- */

/** What each is once it is mended. */
export const MENDS: ReadonlyMap<number, number> = new Map([
    [4, 131],
    [5, 215],
    [6, 39],
    [7, 161],
    [8, 41],
    [9, 138],
    [10, 132],
    [11, 44],
    [12, 136],
    [13, 134],
    [14, 157],
    [15, 46],
    [16, 48],
]);
const BROKEN: Note = {
    kind: 'mend',
    use: 'Of no use as it is, but don’t sell it. Somebody clever with machines can mend it while you sleep, if it is in their own bag.',
};

/* ---- all the rest, each by itself ---- */

const note = (kind: Kind, use: string, only?: Only): Note => ({ kind, use, ...(only ? { only } : {}) });
const LUCKY = 'A surprise: it gives back some HP or all of it, or PP, and only eating it tells.';
const ALONG = 'It walks behind you and takes some of the blows in your place, until it falls apart.';
const AGAIN = 'It can be used again and again.';
const QUICKER = 'It may miss one who is quicker.';
const HOLDS = 'May keep an enemy from doing anything for a turn.';
const KINGS = 'Anything else there makes him weaker.';
const LETTER = 'A letter to read.';
const ONLY_THERE = 'Of no use to you.';

const OWN: ReadonlyArray<readonly [thing: number, note: Note]> = [
    [1, note('other', 'Just keep it in your bag: lightning thrown at whoever carries it goes back.')],
    [2, note('fight', ALONG)],
    [3, note('fight', `${ALONG} It lasts longer than the plain one.`)],
    [35, note('weapon', `The one weapon that suits him. ${KINGS}`, 4)],
    [54, note('worn', 'Guards a little, and helps against paralysis.')],
    [55, note('worn', 'Guards a little, and helps more against paralysis than the Travel charm.')],
    [56, note('worn', 'Guards a little, and helps against paralysis best.')],
    [57, note('worn', 'Guards a little, helps against paralysis best, and makes you a good deal quicker.')],
    [58, note('worn', 'Helps against fire.')],
    [59, note('worn', 'Helps against ice.')],
    [60, note('worn', 'Helps against flashes.')],
    [61, note('worn', 'Helps against fire, ice and flashes all at once.')],
    [62, note('worn', 'The best there is against fire, ice, flashes and paralysis.')],
    [63, note('worn', `For his body. ${KINGS}`, 4)],
    [73, note('worn', `For his arm. ${KINGS}`, 4)],
    [87, note('worn', `For his head. ${KINGS}`, 4)],
    [194, note('worn', 'Helps against fire, ice and flashes, less than the Sea pendant.')],
    [97, note('food', 'Gives everybody back a lot of HP at once.')],
    [98, note('food', 'Gives back some PP.')],
    [99, note('food', 'Gives back a lot of PP.')],
    [207, note('food', 'Gives back some PP, as much as a PSI caramel.')],
    [247, note('food', 'Gives back a good deal of PP.')],
    [110, note('food', 'Gives back a drop of PP, and more to somebody who lives simply.')],
    [246, note('food', 'Gives back a drop of PP, and a good deal to somebody who lives simply.')],
    [100, note('food', 'Gives back a lot of both HP and PP.')],
    [101, note('food', 'Raises something about you for good, a little, and you can’t choose what.')],
    [109, note('food', 'Gives back all HP.')],
    [113, note('food', 'Raises IQ for good, a little.')],
    [114, note('food', 'Raises Guts for good, a little.')],
    [115, note('food', 'Raises Speed for good, a little.')],
    [116, note('food', 'Raises Vitality for good, a little.')],
    [117, note('food', 'Raises Luck for good, a little.')],
    ...[226, 227, 228, 229, 230, 231].map((thing): [number, Note] => [thing, note('food', LUCKY)]),
    [111, note('cure', 'Cures a cold.')],
    [112, note('cure', 'Cures poison.')],
    [127, note('cure', 'Cures sunstroke. Have a few with you in the desert.')],
    [128, note('cure', 'Cures the smaller ills: a cold, sunstroke, sleep.')],
    [129, note('cure', 'Cures more than the Refreshing herb does: poison, sickness, crying and being muddled as well.')],
    [130, note('cure', 'Brings back somebody who has fallen.')],
    [252, note('cure', 'Brings back somebody who has fallen.')],
    [188, note('cure', 'Gives back all HP.')],
    [131, note('fight', `May stop an enemy from using PSI. ${AGAIN}`, 3)],
    [132, note('fight', `May take an enemy’s shield away. ${AGAIN}`, 3)],
    [133, note('fight', `Hurts one enemy, and those beside it less. ${AGAIN}`, 3)],
    [134, note('fight', `Hurts one enemy more than the Bazooka does, and those beside it less. ${AGAIN}`, 3)],
    [135, note('fight', `Takes HP from an enemy for whoever uses it. ${AGAIN}`, 3)],
    [136, note('fight', `Takes HP from every enemy for whoever uses it. ${AGAIN}`, 3)],
    [138, note('fight', `${HOLDS} ${AGAIN}`, 3)],
    [139, note('fight', 'Does next to no harm in a fight. Somebody in the city longs for what it makes.', 3)],
    [157, note('fight', `Raises everybody’s Defense for the fight. ${AGAIN}`, 3)],
    [195, note('fight', `Undoes what makes anybody in the fight stronger, shields too, on both sides. ${AGAIN}`, 3)],
    [149, note('fight', 'Hurts insects, every one in the fight.')],
    [137, note('fight', 'Hurts insects, every one in the fight, and more than the Insecticide spray.')],
    [150, note('fight', 'Hurts what is made of metal, every one in the fight.')],
    [151, note('fight', 'Hurts what is made of metal, every one in the fight, and more than the plain one.')],
    [144, note('fight', `Hurts one enemy. ${QUICKER}`, 3)],
    [145, note('fight', `Hurts one enemy, far more than the plain one. ${QUICKER}`, 3)],
    [146, note('fight', `One of the hardest blows there is: keep it for somebody who stands in your way. ${QUICKER}`, 3)],
    [147, note('fight', 'Hurts one enemy, and those beside it less.')],
    [148, note('fight', 'Hurts one enemy far more than the plain one, and those beside it less.')],
    [141, note('fight', `Next to no harm, but it may poison an enemy. ${AGAIN}`)],
    [199, note('fight', 'Next to no harm, but it may poison an enemy.')],
    [200, note('fight', 'May poison an enemy.')],
    [156, note('fight', 'May poison an enemy.')],
    [142, note('fight', `Hurts an enemy, and may hold it still. ${QUICKER}`)],
    [155, note('fight', `Hurts an enemy a little, and may hold it still. ${QUICKER}`)],
    [152, note('fight', HOLDS)],
    [153, note('fight', HOLDS)],
    [154, note('fight', HOLDS)],
    [209, note('fight', HOLDS)],
    [159, note('fight', 'Doubles your Guts for one fight, so that great blows come often.')],
    [160, note('fight', 'You breathe fire on all of them.')],
    [161, note('fight', 'Raises one’s Defense for the fight.')],
    [104, note('other', 'A certain monkey does nearly anything for it.')],
    [105, note('fight', 'For something big and hungry that can’t be hurt until it gets this.')],
    [125, note('other', 'Lets you behind the stage of the theater in Twoson.')],
    [140, note('other', 'Measures things, and that is all.')],
    [143, note('other', 'Measures corners, and that is all.')],
    [158, note('other', LETTER)],
    [167, note('other', LETTER)],
    [179, note('other', LETTER)],
    [162, note('other', 'Tells you whether magic truffles grow near.')],
    [163, note('other', 'Put it up, and somebody comes to buy your things.')],
    [164, note('other', 'For people too shy to talk.')],
    [165, note('other', 'Pretty to look at, and that is all.')],
    [166, note('other', 'Nothing to eat for you. Somebody else may like it.')],
    [168, note('other', 'Keep it long enough and it grows.')],
    [169, note('other', 'Sells for a good price.')],
    [170, note('other', 'Opens the shack on the hill in the north of Onett.')],
    [171, note('other', 'Opens the cabin where somebody is held.')],
    [172, note('other', 'Opens a door that no key does.')],
    [174, note('other', 'Spread it in the big tent in Threed, then sleep at the hotel.')],
    [175, note('other', 'Use it where it is too dark to see.')],
    [176, note('other', 'Ride it, as long as you are alone.')],
    [177, note('other', 'Takes money out at any cash machine.')],
    [178, note('other', 'Lets you in to a show.')],
    [180, note('other', 'Pays somebody’s debt in Twoson.')],
    [181, note('other', 'People can ring you up on it, wherever you are.')],
    [182, note('other', 'Worth far more than money to the owner of a theater.')],
    [183, note('other', 'The keeper of a museum wants one dearly.')],
    [184, note('other', 'Rubs out an iron thing in the shape of a pencil.')],
    [210, note('other', 'Rubs out an iron thing in the shape of an eraser.')],
    [185, note('other', 'Look at it to read the old writing again.')],
    [186, note('other', 'Sell it: it fetches a great deal.')],
    [250, note('other', 'Sell it: it fetches a good deal.')],
    [187, note('other', 'Somebody lost it, and would like it back.')],
    [192, note('other', 'Opens a tower that looks like a man.')],
    [193, note('other', 'What a certain machine still lacks.')],
    [196, note('other', 'Keeps the melodies you have heard. Use it to hear them.')],
    [197, note('other', 'Leads you out of a cave or a house, once.')],
    [202, note('other', 'Shows the map of the town you are in. X does the same.')],
    [205, note('other', 'For the lockers at the school in the snow.')],
    [208, note('other', 'The price of a look at the old writing in Summers.')],
    [253, note('other', 'Moves rabbits made of stone.')],
    ...[173, 201, 203, 204, 206, 211].map((thing): [number, Note] => [thing, note('other', ONLY_THERE)]),
];

const ALL: ReadonlyArray<readonly [number, Note]> = [
    ...RANKS.flatMap(rankNotes),
    ...HEALS.flatMap(foodNotes),
    ...[...MENDS.keys()].map((thing): [number, Note] => [thing, BROKEN]),
    ...OWN,
];

/** What each does, by its number. */
export const THING_NOTES: ReadonlyMap<number, Note> = new Map(ALL);
/** For the test that none has two. */
export const NOTES_WRITTEN = ALL.length;
