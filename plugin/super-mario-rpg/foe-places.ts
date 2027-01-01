import { need } from '../console/need.js';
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
    /** once this step is over he has been there; none for a place he can walk past */
    readonly since?: Step['id'];
    /** in its stead: set inside the place, and nowhere else */
    readonly seenBy?: Mark;
    /** they only come at a second visit, so being there isn't enough */
    readonly isLater?: true;
    /** another place it stands about in, which tells of it as well */
    readonly alsoAt?: string;
}

export interface Boss {
    /** Never changes once released: his mark on the Map is kept by it. */
    readonly id: string;
    /** whose spot in `room` the fight is at; without one it begins as he comes in */
    readonly event?: number;
    /** where several are fought at once, what the fight is called; else the first one's name */
    readonly name?: string;
    /** whose picture stands for the fight, where it isn't the first one's */
    readonly drawnAs?: number;
    /** it can be come to once this step is over, where no step is the fight */
    readonly from?: Step['id'];
    /** or once this is set, for two that are fought at one spot */
    readonly after?: Mark;
    /** some never fight him */
    readonly canBePassed?: true;
    /** fought straight after the one before: one mark is for both */
    readonly follows?: true;
    readonly foes: readonly number[];
    /** who only comes with him: no boss, and the tip isn't for these */
    readonly others?: readonly number[];
    readonly place: string;
    /** the step he is beaten in */
    readonly over?: Step['id'];
    /** or a mark of his own, which then is what ticks him */
    readonly mark?: Mark;
    /** the room he is fought in, as the Map has it */
    readonly room: number;
    readonly tip: string;
}

/** Set as he goes down the last pipe of Pipe Vault, to Yo'ster Isle. The way from Rose Town to Moleville leads past both. */
export const VAULT_PASSED: Mark = '706E.5';

export const MET_IN: readonly Meeting[] = [
    { place: 'bowsers-keep', since: 'step-keep', foes: [0] },
    { place: 'mushroom-way', since: 'step-way', foes: [1, 2, 6] },
    { place: 'mushroom-kingdom', since: 'step-thief', isLater: true, foes: [158] },
    { place: 'bandits-way', since: 'step-thief', foes: [16, 49] },
    { place: 'kero-sewers', since: 'step-sewers', foes: [9, 15, 18, 40, 45] },
    { place: 'rose-way', since: 'step-rose-town', foes: [5, 54, 59, 90, 176] },
    { place: 'forest-maze', since: 'step-maze', foes: [8, 28, 31, 38, 48] },
    { place: 'pipe-vault', seenBy: VAULT_PASSED, foes: [7, 24] },
    /* whoever passes the vault by meets it in the mines */
    { place: 'pipe-vault', seenBy: VAULT_PASSED, alsoAt: 'moleville-mines', since: 'step-mines', foes: [21] },
    { place: 'moleville-mines', since: 'step-mines', foes: [17, 25, 36, 46] },
    { place: 'booster-pass', since: 'step-door', foes: [12, 58, 60, 65, 128] },
    { place: 'booster-tower', since: 'step-tower', foes: [22, 37, 43, 53, 57, 72, 89, 248] },
    /* one of them stands on the pass before it */
    { place: 'booster-tower', alsoAt: 'booster-pass', since: 'step-tower', foes: [26] },
    { place: 'star-hill', since: 'step-star-hill', foes: [30, 62, 69, 110, 177] },
    { place: 'sea', since: 'step-dive', foes: [10, 32, 34, 73, 178] },
    { place: 'sunken-ship', since: 'step-password', foes: [19, 20, 41, 79, 100, 104] },
    {
        place: 'lands-end',
        since: 'step-desert',
        foes: [42, 71, 92, 94, 112, 113, 118, 122, 123],
    },
    /* a fortune told in the temple may bring them, on the first visit too */
    { place: 'lands-end', alsoAt: 'belome-temple', since: 'step-desert', foes: [80, 143] },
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
        id: 'chandelier',
        event: 2502,
        foes: [244, 159],
        name: 'Bowser',
        place: 'bowsers-keep',
        over: 'step-keep',
        room: 10,
        tip: 'Strike the chain above and leave the king alone.',
    },
    {
        id: 'hammers',
        event: 2808,
        foes: [27],
        place: 'mushroom-way',
        over: 'step-way',
        room: 205,
        tip: 'There are two. Bring one down first, and press as each hammer lands.',
    },
    {
        id: 'thief',
        foes: [240],
        place: 'bandits-way',
        over: 'step-thief',
        room: 206,
        tip: 'Fire. He eats something to heal, so don’t stretch it out.',
    },
    {
        id: 'siege',
        event: 373,
        foes: [224],
        others: [225],
        place: 'mushroom-kingdom',
        over: 'step-siege',
        room: 326,
        tip: 'He bounces out of reach at times: then clear away his guards. Otherwise thunder on him.',
    },
    {
        id: 'sewers',
        event: 3121,
        foes: [199],
        place: 'kero-sewers',
        over: 'step-sewers',
        room: 302,
        tip: 'He swallows your friend and gives them back later. Heal Mario meanwhile, then thunder.',
    },
    {
        id: 'maze',
        event: 2448,
        foes: [230],
        place: 'forest-maze',
        over: 'step-maze',
        room: 232,
        tip: 'He shuts one button at a time. Let everybody do what the open ones allow.',
    },
    {
        id: 'thief-again',
        event: 3201,
        foes: [241],
        place: 'moleville-mines',
        over: 'step-mines',
        room: 279,
        tip: 'Fire again. He takes your things for part of the fight, and gives them back.',
    },
    {
        id: 'bombs',
        foes: [208],
        others: [184, 212, 213],
        place: 'moleville-mines',
        over: 'step-bombs',
        room: 271,
        tip: 'Jumps do nothing to him. His bombs grow from small to huge, so be quick, and strike only him.',
    },
    {
        id: 'balcony',
        event: 1364,
        foes: [192, 193],
        name: 'Knife Guy and Grate Guy',
        place: 'booster-tower',
        over: 'step-tower',
        room: 192,
        tip: 'Fire for the one with the knives, thunder for the other: each is proof against the other kind. Bring one down first.',
    },
    {
        id: 'curtains',
        /* only won by who lost the game with the curtains, and left out for good by the rest */
        mark: '7053.4',
        canBePassed: true,
        foes: [246],
        place: 'booster-tower',
        over: 'step-tower',
        room: 192,
        tip: 'Fell the Snifits first, then jump on him. Whoever wins the game with the curtains needn’t fight him.',
    },
    {
        id: 'cake',
        event: 663,
        foes: [194, 215],
        name: 'Bundt',
        others: [142, 254],
        place: 'marrymore',
        over: 'step-chapel',
        room: 154,
        tip: 'Leave the two cooks. Put out the candles with blows, then jump: fire, ice and thunder do nothing.',
    },
    {
        id: 'password',
        event: 3214,
        foes: [209, 217, 216],
        name: 'King Calamari',
        drawnAs: 216,
        place: 'sunken-ship',
        over: 'step-password',
        room: 177,
        tip: 'Fire. Take the arms first, for they carry your friends off.',
    },
    {
        id: 'captain',
        event: 3286,
        foes: [249],
        others: [75, 11],
        place: 'sunken-ship',
        over: 'step-captain',
        room: 28,
        tip: 'Fell his crew first. If he calls Mario out alone, press well and heal early.',
    },
    {
        id: 'beach',
        foes: [226, 188],
        place: 'seaside-town',
        over: 'step-beach',
        room: 315,
        tip: 'Thunder. When he makes two of himself, strike the one that takes harm.',
    },
    {
        id: 'temple',
        event: 1768,
        foes: [200],
        others: [153, 154, 155, 156, 157],
        place: 'belome-temple',
        over: 'step-desert',
        room: 268,
        tip: 'Fell each double as he makes it: they have what your friends have.',
    },
    {
        id: 'pipes',
        event: 2556,
        foes: [204, 202],
        place: 'bean-valley',
        over: 'step-valley',
        room: 254,
        tip: 'Ice that hits them all. Keep somebody who heals out of the silence they cast.',
    },
    {
        id: 'nest',
        event: 3680,
        foes: [205, 135],
        others: [206],
        place: 'nimbus-castle',
        over: 'step-nest',
        room: 409,
        tip: 'Break the egg first. She throws eggs at you: strike them back at her. Fire does nothing.',
    },
    {
        id: 'bird',
        event: 208,
        foes: [137],
        place: 'nimbus-castle',
        over: 'step-throne',
        room: 437,
        tip: 'Fire.',
    },
    {
        id: 'queen',
        foes: [251, 56],
        name: 'Valentina and Dodo',
        place: 'nimbus-land',
        over: 'step-throne',
        room: 430,
        tip: 'The bird carries the middle one of you off to a fight of its own: put somebody strong there. Ice does nothing to her.',
    },
    {
        id: 'volcano',
        foes: [220, 219],
        others: [189],
        place: 'barrel-volcano',
        over: 'step-dragon',
        room: 352,
        tip: 'Ice at first. When it rises again as bones, thunder and jumps, for ice and fire do nothing then.',
    },
    {
        id: 'five',
        event: 3338,
        foes: [228, 229, 207, 211, 210, 245],
        name: 'Axem Rangers',
        drawnAs: 210,
        place: 'barrel-volcano',
        over: 'step-five',
        room: 393,
        tip: 'The pink one first, for she heals, then the green one, who casts. Their ship comes last: heal before its beam.',
    },
    {
        id: 'doors',
        foes: [33],
        others: [144],
        place: 'bowsers-keep-inside',
        over: 'step-doors',
        room: 266,
        tip: 'He calls up others and heals himself. Strike only him.',
    },
    {
        id: 'roof',
        event: 2225,
        foes: [52],
        others: [161],
        place: 'bowsers-keep-inside',
        over: 'step-roof',
        room: 400,
        tip: 'He turns red and blue. When your blows do little use magic, and the other way round. Leave the ones who hold the lamps.',
    },
    {
        id: 'sword',
        /* in one scene with the one before, at the same spot */
        follows: true,
        event: 2225,
        foes: [233, 190, 191, 187],
        place: 'bowsers-keep-inside',
        over: 'step-roof',
        room: 400,
        tip: 'Nothing hurts the sword while both its eyes are open. Fire or jumps put one out, and it opens again after a while.',
    },
    {
        id: 'clock',
        event: 2596,
        foes: [197],
        others: [198],
        place: 'weapon-world',
        over: 'step-clock',
        room: 223,
        tip: 'Thunder. Its trick goes by the hour it shows, so keep everybody well healed.',
    },
    {
        id: 'pair',
        foes: [221, 222, 252, 253, 223, 243],
        name: 'Cloaker and Domino',
        place: 'weapon-world',
        over: 'step-pair',
        room: 103,
        tip: 'The first is strong with blows and the second with magic. Whoever is left climbs onto a snake: fell the rider or the snake, and both are done.',
    },
    {
        id: 'clerk',
        event: 2606,
        foes: [50],
        others: [3],
        place: 'factory',
        over: 'step-clerk',
        room: 469,
        tip: 'He goes first and his hammers with him.',
    },
    {
        id: 'manager',
        event: 2618,
        foes: [76],
        others: [67],
        place: 'factory',
        over: 'step-managers',
        room: 471,
        tip: 'Go for the boss, not for the hammers.',
    },
    {
        id: 'director',
        event: 2627,
        foes: [114],
        others: [68],
        place: 'factory',
        /* nothing is set after this fight, but the next one's own scene is only reached through it */
        over: 'step-chief',
        room: 472,
        tip: 'The boss again, and not the hammers, which are stronger now.',
    },
    {
        id: 'chief',
        event: 2603,
        foes: [74, 51],
        name: 'Factory Chief',
        place: 'factory',
        over: 'step-chief',
        room: 470,
        tip: 'Ice and thunder on the machine. Fire does nothing to it.',
    },
    {
        id: 'forge',
        /* then his second shape, and the heads he makes himself for it */
        foes: [234, 162, 237, 236, 181, 182, 238, 239],
        others: [235],
        place: 'factory',
        /* nothing is set after it, and the fight itself is in a room no map has */
        room: 509,
        tip: 'Thunder on the furnace stops new helpers. Or go straight for him.',
    },
    {
        id: 'chest-sewers',
        from: 'step-advice',
        event: 3124,
        foes: [23],
        place: 'kero-sewers',
        mark: '7057.5',
        room: 60,
        tip: JUMPS_ONLY,
    },
    {
        id: 'chest-ship',
        from: 'step-password',
        event: 3126,
        foes: [87],
        others: [93],
        place: 'sunken-ship',
        mark: '7057.7',
        room: 184,
        tip: JUMPS_ONLY,
    },
    {
        id: 'chest-pipes',
        from: 'step-valley',
        event: 2493,
        foes: [134, 103],
        place: 'bean-valley',
        /* the mark set after it is set after any chest that bites: he is named while the fight runs */
        room: 335,
        tip: 'Jumps hurt both. When the box is felled the other goes too.',
    },
    {
        id: 'pupil',
        from: 'step-landlady',
        event: 2066,
        foes: [179],
        place: 'monstro-town',
        mark: '708A.2',
        room: 255,
        tip: 'Blows and thunder. Fire and jumps do nothing.',
    },
    {
        id: 'teacher',
        from: 'step-landlady',
        after: '708A.2',
        event: 2068,
        foes: [195, 196, 218],
        place: 'monstro-town',
        mark: '708A.5',
        room: 255,
        tip: 'Blows and jumps. He strikes hard at one of you at a time, so press well and heal at once.',
    },
    {
        id: 'sealed-door',
        from: 'step-landlady',
        event: 2074,
        foes: [255],
        others: [149, 150, 151, 152],
        place: 'monstro-town',
        mark: '7093.4',
        room: 324,
        tip: 'Each crystal fears one thing. Fell the wind one first, or go straight for the knight: with him gone it is over.',
    },
];

/** Those the big fights are about. */
export const LEADS: ReadonlySet<number> = new Set(BOSSES.flatMap(({ foes }) => foes));
/** By whose number a fight is known. */
export const leadOf = ({ foes }: Boss): number => need(foes[0], 'a boss');
/** The fight one of them is the boss of. */
export const fightOf = (foe: number): Boss | undefined => BOSSES.find(({ foes }) => foes.includes(foe));
/** And who comes with them: none of these is named before that fight. */
export const BOSS_FOES: ReadonlySet<number> = new Set(
    BOSSES.flatMap(({ foes, others = [] }) => [...foes, ...others]),
);
/** Who has a card: everybody a room or a script sends into a fight, but for a lesson's. */
export const TOLD_FOES: ReadonlySet<number> = new Set([
    ...MET_IN.flatMap(({ foes }) => foes),
    ...BOSS_FOES,
]);
