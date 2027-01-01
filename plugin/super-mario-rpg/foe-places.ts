import type { Mark } from './marks.js';
import type { Step } from './steps.js';

/*
 * Whom he meets where first, by the numbers the cartridge has for them: from the packs that the
 * rooms' own monsters and the scripts bring. `cartridge.test.ts` asks the cartridge for every one of those.
 */

/** Those who walk about in a place. */
export interface Meeting {
    readonly place: string;
    readonly foes: readonly number[];
    /** once this step is over he has been there */
    readonly since: Step['id'];
    /** they only come at a second visit, so being there isn't enough */
    readonly isLater?: true;
}

export interface Boss {
    readonly foes: readonly number[];
    /** who only comes with him: no boss, and the tip isn't for these */
    readonly others?: readonly number[];
    readonly place: string;
    /** the step he is beaten in */
    readonly over?: Step['id'];
    /** or a mark of his own */
    readonly mark?: Mark;
    /** where he is fought: he is named while it goes on */
    readonly rooms?: readonly number[];
    readonly tip: string;
}

export const MET_IN: readonly Meeting[] = [
    { place: 'bowsers-keep', since: 'step-keep', foes: [0] },
    { place: 'mushroom-way', since: 'step-way', foes: [1, 2, 6] },
    { place: 'mushroom-kingdom', since: 'step-thief', isLater: true, foes: [158] },
    { place: 'bandits-way', since: 'step-thief', foes: [16, 49] },
    { place: 'kero-sewers', since: 'step-sewers', foes: [9, 15, 18, 40, 45] },
    { place: 'rose-way', since: 'step-rose-town', foes: [5, 54, 59, 90, 176] },
    { place: 'forest-maze', since: 'step-maze', foes: [8, 28, 31, 38, 48] },
    { place: 'pipe-vault', since: 'step-mines', foes: [7, 21, 24] },
    { place: 'moleville-mines', since: 'step-mines', foes: [17, 25, 36, 46] },
    { place: 'booster-pass', since: 'step-door', foes: [12, 58, 60, 65, 128] },
    { place: 'booster-tower', since: 'step-tower', foes: [22, 26, 37, 43, 53, 57, 72, 89, 248] },
    { place: 'star-hill', since: 'step-star-hill', foes: [30, 62, 69, 110, 177] },
    { place: 'sea', since: 'step-dive', foes: [10, 32, 34, 73, 178] },
    { place: 'sunken-ship', since: 'step-password', foes: [19, 20, 41, 79, 100, 104] },
    {
        place: 'lands-end',
        since: 'step-desert',
        foes: [42, 71, 80, 92, 94, 112, 113, 118, 122, 123, 143],
    },
    { place: 'bean-valley', since: 'step-beanstalk', foes: [13, 44, 86, 147, 148] },
    {
        place: 'nimbus-castle',
        since: 'step-throne',
        foes: [4, 14, 35, 63, 77, 83, 88, 98, 102, 107, 140],
    },
    { place: 'barrel-volcano', since: 'step-dragon', foes: [55, 81, 85, 106, 138] },
    {
        place: 'bowsers-keep-inside',
        since: 'step-bus',
        foes: [47, 64, 66, 70, 84, 96, 99, 101, 108, 139],
    },
    {
        place: 'weapon-world',
        since: 'step-clock',
        /* from 145 on they are copies of those he beat long ago */
        foes: [
            29, 61, 82, 91, 95, 109, 117, 120, 145, 146, 163, 164, 165, 166, 167, 168, 169, 170,
        ],
    },
];

const JUMPS_ONLY = 'Magic does nothing to it but jumps, which hurt it twice as much.';

export const BOSSES: readonly Boss[] = [
    {
        foes: [244, 159],
        place: 'bowsers-keep',
        over: 'step-keep',
        rooms: [10],
        tip: 'Strike the chain above and leave the king alone.',
    },
    {
        foes: [27],
        place: 'mushroom-way',
        over: 'step-way',
        rooms: [205],
        tip: 'There are two. Bring one down first, and press as each hammer lands.',
    },
    {
        foes: [240],
        place: 'bandits-way',
        over: 'step-thief',
        rooms: [206],
        tip: 'Fire. He eats something to heal, so don’t stretch it out.',
    },
    {
        foes: [224],
        others: [225],
        place: 'mushroom-kingdom',
        over: 'step-siege',
        rooms: [326],
        tip: 'He bounces out of reach at times: then clear away his guards. Otherwise thunder on him.',
    },
    {
        foes: [199],
        place: 'kero-sewers',
        over: 'step-sewers',
        rooms: [302],
        tip: 'He swallows your friend and gives them back later. Heal Mario meanwhile, then thunder.',
    },
    {
        foes: [230],
        place: 'forest-maze',
        over: 'step-maze',
        rooms: [232],
        tip: 'He shuts one button at a time. Let everybody do what the open ones allow.',
    },
    {
        foes: [241],
        place: 'moleville-mines',
        over: 'step-mines',
        tip: 'Fire again. He takes your things for part of the fight, and gives them back.',
    },
    {
        foes: [208],
        others: [184],
        place: 'moleville-mines',
        over: 'step-bombs',
        rooms: [271, 289],
        tip: 'Jumps do nothing to him. His bombs grow from small to huge, so be quick, and strike only him.',
    },
    {
        foes: [192, 193],
        place: 'booster-tower',
        over: 'step-tower',
        rooms: [192],
        tip: 'Fire for the one with the knives, thunder for the other: each is proof against the other kind. Bring one down first.',
    },
    {
        foes: [246],
        place: 'booster-tower',
        over: 'step-tower',
        rooms: [192],
        tip: 'Fell the Snifits first, then jump on him. Whoever wins the game with the curtains needn’t fight him.',
    },
    {
        foes: [194, 215],
        others: [142],
        place: 'marrymore',
        over: 'step-chapel',
        rooms: [154],
        tip: 'Leave the two cooks. Put out the candles with blows, then jump: fire, ice and thunder do nothing.',
    },
    {
        foes: [209, 217, 216],
        place: 'sunken-ship',
        over: 'step-password',
        rooms: [177],
        tip: 'Fire. Take the arms first, for they carry your friends off.',
    },
    {
        foes: [249],
        others: [75, 11],
        place: 'sunken-ship',
        over: 'step-captain',
        rooms: [28],
        tip: 'Fell his crew first. If he calls Mario out alone, press well and heal early.',
    },
    {
        foes: [226, 188],
        place: 'seaside-town',
        over: 'step-beach',
        rooms: [315],
        tip: 'Thunder. When he makes two of himself, strike the one that takes harm.',
    },
    {
        foes: [200],
        others: [153, 154],
        place: 'belome-temple',
        over: 'step-desert',
        rooms: [268],
        tip: 'Fell each double as he makes it: they have what your friends have.',
    },
    {
        foes: [204, 202],
        place: 'bean-valley',
        over: 'step-valley',
        rooms: [254],
        tip: 'Ice that hits them all. Keep somebody who heals out of the silence they cast.',
    },
    {
        foes: [205, 135],
        others: [206],
        place: 'nimbus-castle',
        over: 'step-nest',
        rooms: [107, 409],
        tip: 'Break the egg first. She throws eggs at you: strike them back at her. Fire does nothing.',
    },
    {
        foes: [137],
        place: 'nimbus-castle',
        over: 'step-throne',
        rooms: [437],
        tip: 'Fire.',
    },
    {
        foes: [251, 56],
        place: 'nimbus-land',
        over: 'step-throne',
        rooms: [430],
        tip: 'The bird carries the middle one of you off to a fight of its own: put somebody strong there. Ice does nothing to her.',
    },
    {
        foes: [220, 219],
        others: [189],
        place: 'barrel-volcano',
        over: 'step-dragon',
        rooms: [352],
        tip: 'Ice at first. When it rises again as bones, thunder and jumps, for ice and fire do nothing then.',
    },
    {
        foes: [228, 229, 207, 211, 210, 245],
        place: 'barrel-volcano',
        over: 'step-five',
        rooms: [393],
        tip: 'The pink one first, for she heals, then the green one, who casts. Their ship comes last: heal before its beam.',
    },
    {
        foes: [33],
        place: 'bowsers-keep-inside',
        over: 'step-doors',
        rooms: [266],
        tip: 'He calls up others and heals himself. Strike only him.',
    },
    {
        foes: [52],
        others: [161],
        place: 'bowsers-keep-inside',
        over: 'step-roof',
        rooms: [400],
        tip: 'He turns red and blue. When your blows do little use magic, and the other way round. Leave the ones who hold the lamps.',
    },
    {
        foes: [233, 190, 191, 187],
        place: 'bowsers-keep-inside',
        over: 'step-roof',
        rooms: [400],
        tip: 'Nothing hurts the sword while both its eyes are open. Fire or jumps put one out, and it opens again after a while.',
    },
    {
        foes: [197],
        others: [198],
        place: 'weapon-world',
        over: 'step-clock',
        rooms: [223],
        tip: 'Thunder. Its trick goes by the hour it shows, so keep everybody well healed.',
    },
    {
        foes: [221, 222, 223, 243],
        place: 'weapon-world',
        over: 'step-pair',
        rooms: [103],
        tip: 'The first is strong with blows and the second with magic. Whoever is left climbs onto a snake: fell the rider or the snake, and both are done.',
    },
    {
        foes: [50],
        others: [3],
        place: 'factory',
        over: 'step-clerk',
        rooms: [469, 406],
        tip: 'He goes first and his hammers with him.',
    },
    {
        foes: [76, 114],
        others: [67, 68],
        place: 'factory',
        over: 'step-managers',
        rooms: [471, 472],
        tip: 'Go for the boss, not for the hammers.',
    },
    {
        foes: [74, 51],
        place: 'factory',
        over: 'step-chief',
        rooms: [470],
        tip: 'Ice and thunder on the machine. Fire does nothing to it.',
    },
    {
        foes: [234, 162],
        place: 'factory',
        /* nothing is set after it: he is named while the fight runs */
        rooms: [509, 496],
        tip: 'Thunder on the furnace stops new helpers. Or go straight for him.',
    },
    {
        foes: [23],
        place: 'kero-sewers',
        mark: '7057.5',
        rooms: [60],
        tip: JUMPS_ONLY,
    },
    {
        foes: [87],
        others: [93],
        place: 'sunken-ship',
        mark: '7057.7',
        rooms: [184],
        tip: JUMPS_ONLY,
    },
    {
        foes: [134, 103],
        place: 'bean-valley',
        /* the mark set after it is set after any chest that bites: he is named while the fight runs */
        rooms: [335],
        tip: 'Jumps hurt both. When the box is felled the other goes too.',
    },
    {
        foes: [179],
        place: 'monstro-town',
        mark: '708A.2',
        rooms: [255],
        tip: 'Blows and thunder. Fire and jumps do nothing.',
    },
    {
        foes: [195, 196, 218],
        place: 'monstro-town',
        mark: '708A.5',
        rooms: [255],
        tip: 'Blows and jumps. He strikes hard at one of you at a time, so press well and heal at once.',
    },
    {
        foes: [255],
        others: [149, 150, 151, 152],
        place: 'monstro-town',
        mark: '7093.4',
        rooms: [351, 324],
        tip: 'Each crystal fears one thing. Fell the wind one first, or go straight for the knight: with him gone it is over.',
    },
];

/** Those the big fights are about. */
export const LEADS: ReadonlySet<number> = new Set(BOSSES.flatMap(({ foes }) => foes));
/** And who comes with them: none of these is named before that fight. */
export const BOSS_FOES: ReadonlySet<number> = new Set(
    BOSSES.flatMap(({ foes, others = [] }) => [...foes, ...others]),
);
/** Who has a card: everybody a room or a script sends into a fight, but for a lesson's. */
export const TOLD_FOES: ReadonlySet<number> = new Set([
    ...MET_IN.flatMap(({ foes }) => foes),
    ...BOSS_FOES,
]);
