import type { Catalogue, CatalogueMission, Condition } from '@mabelguide/sdk';
import { happened, type Mark } from './marks.js';
import { floorWith } from './places.js';
import { stepWith, type Step } from './steps.js';
import { need } from '../console/need.js';

/*
 * What the story never asks for, and which mark says it is done. First what can be missed for good:
 * only where the cartridge's own scripts show that the way to it closes. A title names a place, never
 * whoever waits there before he is met.
 */

export interface Side {
    /** Never changes once released. */
    readonly id: string;
    readonly title: string;
    readonly section: string;
    readonly where: string;
    readonly needs?: string;
    readonly reward?: string;
    readonly detail: string;
    readonly done: Mark;
    /** It can be done, so may be told, once this step is over. */
    readonly from: Step['id'];
    /** Once this step is over there is no way back to it. */
    readonly lostWith?: Step['id'];
    /** Set, though `done` isn't, it may have been done in another order: never told as lost. */
    readonly maybeDone?: Mark;
    /** the room it is in, and there the spot or the one whose event it is */
    readonly room: number;
    readonly event?: number;
}

const MISSED = 'Before It’s Too Late';
const ERRANDS = 'Errands and Games';
const FIGHTS = 'Hard Fights';

export const SIDES: readonly Side[] = [
    {
        id: 'guest-room',
        title: 'Look into the castle’s guest room',
        section: MISSED,
        where: 'Mushroom Kingdom, the castle, while it is overrun',
        reward: 'Wake Up Pin',
        detail: 'Free the room, and somebody there has found something in the cellar. Do it before the fight in the throne room.',
        done: '7083.0',
        from: 'step-thief',
        lostWith: 'step-siege',
        room: 330,
        event: 379,
    },
    {
        id: 'princess-room',
        title: 'Look into the princess’s room',
        section: MISSED,
        where: 'Mushroom Kingdom, the castle, while it is overrun',
        reward: 'Flower Tab',
        detail: 'Win the fight there. When the Toad asks whether everybody is safe with you around, say yes. Do it before the fight in the throne room.',
        done: '7082.5',
        from: 'step-thief',
        lostWith: 'step-siege',
        room: 328,
    },
    {
        id: 'family-house',
        title: 'Help the mother and her son',
        section: MISSED,
        where: 'Mushroom Kingdom, a house in the town, while it is overrun',
        reward: 'Flower Tab',
        detail: 'Free her downstairs first and him upstairs after, or it can’t be ticked here. Do it before the fight in the throne room.',
        done: '7082.7',
        maybeDone: '7082.6',
        from: 'step-thief',
        lostWith: 'step-siege',
        room: 481,
        event: 410,
    },
    {
        id: 'inn-toad',
        title: 'Talk to the Toad upstairs at the inn',
        section: MISSED,
        where: 'Rose Town, upstairs in the inn',
        reward: 'Flower Tab',
        detail: 'He gives it only while the arrows still fall.',
        done: '7060.3',
        from: 'step-sage',
        lostWith: 'step-maze',
        room: 95,
        event: 555,
    },
    {
        id: 'wish',
        title: 'Look for the wish about Mallow',
        section: MISSED,
        where: 'Star Hill, a small star on the ground of the third field',
        detail: 'Two people far away made it. Read it while they still wait: it changes once their trouble is over.',
        done: '708C.0',
        from: 'step-news',
        lostWith: 'step-throne',
        room: 157,
        event: 2531,
    },
    {
        id: 'wallet',
        title: 'Give the wallet back',
        section: ERRANDS,
        where: 'Mushroom Kingdom, the Toad who asks everybody about it',
        needs: 'The wallet you got on Bandit’s Way',
        reward: 'Flower Tab',
        detail: 'He was robbed by the same thief. Keep it for him: once it is sold he gives nothing.',
        done: '7083.2',
        from: 'step-thief',
        room: 23,
        event: 293,
    },
    {
        id: 'song-1',
        title: 'Find the composer’s first song',
        section: ERRANDS,
        where: 'Tadpole Pond, the melody bay',
        reward: 'Alto Card, for the bar at the pond',
        detail: 'Jump on the tadpoles as they swim by: the lane is the note. He tells you how close you came. Somebody somewhere hums the right notes.',
        done: '7051.4',
        from: 'step-sage',
        room: 74,
    },
    {
        id: 'song-2',
        title: 'Find the composer’s second song',
        section: ERRANDS,
        where: 'Tadpole Pond, the melody bay',
        reward: 'Tenor Card, for the bar at the pond',
        detail: 'He asks for another once he has the first. Listen to whoever hums on your way.',
        done: '7054.5',
        from: 'step-cart',
        room: 74,
    },
    {
        id: 'song-3',
        title: 'Find the composer’s third song',
        section: ERRANDS,
        where: 'Tadpole Pond, the melody bay',
        reward: 'Soprano Card, for the bar at the pond',
        detail: 'The last of the three. The bar sells its best things to whoever holds this card.',
        done: '7054.6',
        from: 'step-landlady',
        room: 74,
    },
    {
        id: 'cricket-pie',
        title: 'Bring the old one a Cricket Pie',
        section: ERRANDS,
        where: 'Tadpole Pond, the island',
        needs: 'Cricket Pie',
        reward: 'Froggie Stick',
        detail: 'Carry it there, and he remembers something of Mallow’s childhood.',
        done: '7051.3',
        from: 'step-sage',
        room: 75,
        event: 1111,
    },
    {
        id: 'cricket-jam',
        title: 'Bring the old one his favourite jam',
        section: ERRANDS,
        where: 'Tadpole Pond, the island',
        needs: 'Cricket Jam, from the chest in Kero Sewers that hangs out of reach',
        reward: 'Frog Coins',
        detail: 'A spring in the caves under Land’s End throws you back up into the sewers, right beside that chest.',
        done: '709A.0',
        from: 'step-pipe',
        room: 75,
        event: 1111,
    },
    {
        id: 'goombas',
        title: 'Thump Goombas in the pipes',
        section: ERRANDS,
        where: 'Pipe Vault, the side room',
        needs: '10 coins a turn',
        reward: 'Flower Tab, then Flower Jar, then Frog Coins',
        detail: 'Stand in the middle. A gold one counts three, and a spiked one takes a point away.',
        done: '7099.4',
        from: 'step-maze',
        room: 143,
        event: 444,
    },
    {
        id: 'races',
        title: 'Beat the boss of the races',
        section: ERRANDS,
        where: 'Yo’ster Isle, at the far end of Pipe Vault',
        needs: 'A Yoshi Cookie to put in',
        reward: 'Yoshi Cookies',
        detail: 'Press A and B in turn, in time with the drum. Y eats a cookie for a burst of speed.',
        done: '705E.2',
        from: 'step-maze',
        room: 34,
        event: 3600,
    },
    {
        id: 'portraits',
        title: 'Put the portraits in order',
        section: ERRANDS,
        where: 'Booster Tower, the room of portraits',
        reward: 'Elder Key, for the locked room below',
        detail: 'A wrong one costs a fight, and you begin again. The same portraits hang in the lobby with their names.',
        done: '7054.0',
        from: 'step-door',
        room: 195,
        event: 1335,
    },
    {
        id: 'ball-game',
        title: 'Guess which hand has the ball',
        section: ERRANDS,
        where: 'Booster Tower, the steps down to the right',
        reward: 'Mushrooms at first, and Bright Card if you go on winning',
        detail: 'Watch the yellow ball and touch the hand that hides it. What you win grows with every guess.',
        done: '7099.6',
        from: 'step-chapel',
        room: 39,
        event: 2672,
    },
    {
        id: 'casino',
        title: 'Find the casino',
        section: ERRANDS,
        where: 'Bean Valley, below its last pipes',
        needs: 'Bright Card',
        detail: 'Jump where nothing seems to be, and a way opens. Somebody you know from the tower plays a game of looks there. Win a hundred times in all and he gives you Star Egg, which is never used up.',
        done: '7068.6',
        from: 'step-valley',
        room: 347,
        event: 2801,
    },
    {
        id: 'thirty-jumps',
        title: 'Jump thirty times without a miss',
        section: ERRANDS,
        where: 'Monstro Town, the Chow who counts',
        needs: 'Super Jump',
        reward: 'Attack Scarf',
        detail: 'In any fight, press as Mario lands, again and again. The beat never changes: press as his feet touch.',
        done: '7092.0',
        from: 'step-landlady',
        room: 397,
        event: 2063,
    },
    {
        id: 'hundred-jumps',
        title: 'Jump a hundred times without a miss',
        section: ERRANDS,
        where: 'Monstro Town, the Chow who counts',
        needs: 'Super Jump',
        reward: 'Super Suit',
        detail: 'The same again. Use an enemy that jumps do nothing to: the count goes on all the same.',
        done: '7092.2',
        from: 'step-landlady',
        room: 397,
        event: 2063,
    },
    {
        id: 'three-flags',
        title: 'Find the three flags',
        section: ERRANDS,
        where: 'Monstro Town, the inn',
        reward: 'Ghost Medal',
        detail: 'Sleep at the inn and listen to three voices in the night. One flag is by Mario’s own bed, one at the sign in Rose Town, one at the goal where the Yoshis race. Then sleep there again.',
        done: '7089.7',
        from: 'step-landlady',
        room: 324,
    },
    {
        id: 'thwomp',
        title: 'Shake the key off the ledge',
        section: ERRANDS,
        where: 'Monstro Town, the stone that talks',
        reward: 'Temple Key',
        detail: 'Talk to it again and again: each time it comes down harder, until something falls. The key opens the treasure room in Belome Temple.',
        done: '7088.6',
        from: 'step-landlady',
        room: 397,
        event: 2050,
    },
    {
        id: 'temple-treasure',
        title: 'Open the treasure room of the temple',
        section: ERRANDS,
        where: 'Belome Temple, below the golden heads',
        needs: 'Temple Key',
        detail: 'Somebody down there wants to eat the key. Let him.',
        done: '7094.6',
        from: 'step-landlady',
        room: 422,
        event: 1804,
    },
    {
        id: 'gardener',
        title: 'Make the gardener’s wish come true',
        section: ERRANDS,
        where: 'Rose Town, the house set apart from the rest',
        needs: 'The Seed from the last fight in Bean Valley, and the Fertilizer from Nimbus Land',
        reward: 'Lazy Shell, one to throw and one to wear',
        detail: 'He tells his story first. Hear him out. Then climb what grows.',
        done: '708E.7',
        from: 'step-throne',
        room: 418,
        event: 2392,
    },
    {
        id: 'dojo',
        title: 'Win four fights in the dojo',
        section: FIGHTS,
        where: 'Monstro Town, the dojo',
        reward: 'The teacher’s belt',
        detail: 'One pupil, then his teacher three times, stronger each time. Fire, ice and thunder do nothing to the teacher.',
        done: '708A.5',
        from: 'step-landlady',
        room: 255,
        event: 2068,
    },
    {
        id: 'chest-sewers',
        title: 'Open the chest that bites in the sewers',
        section: FIGHTS,
        where: 'Kero Sewers',
        reward: 'Trueform Pin',
        detail: 'Jumps hurt it most, and nothing else but blows does. Come back for it when you are stronger.',
        done: '7057.5',
        from: 'step-advice',
        room: 60,
        event: 3124,
    },
    {
        id: 'chest-ship',
        title: 'Open the chest that bites in the wreck',
        section: FIGHTS,
        where: 'Sunken Ship',
        reward: 'Safety Badge',
        detail: 'It calls four Goombettes. Jumps again.',
        done: '7057.7',
        from: 'step-password',
        room: 184,
        event: 3126,
    },
    {
        id: 'sealed-door',
        title: 'Open the sealed door in Monstro Town',
        section: FIGHTS,
        where: 'Monstro Town',
        needs: 'Shiny Stone. In Moleville a girl trades it for Fireworks, and a house there sells those',
        reward: 'Quartz Charm',
        detail: 'The hardest fight there is, so save it for the end. Four crystals help whoever waits there. Each fears one thing: ice, fire, thunder and jumps. Once he alone is beaten it is over, and he fears nothing special.',
        done: '7093.4',
        from: 'step-landlady',
        room: 324,
        event: 2074,
    },
];

export const sidePin = ({ id }: Side): string => `side-${id}`;
export const overStep = (id: Step['id']): Condition => ({ ref: `over-${id.slice('step-'.length)}` });

function lostWhen({ lostWith, maybeDone }: Side): Condition | undefined {
    if (lostWith === undefined) return undefined;
    const over = overStep(stepWith(lostWith).id);
    return maybeDone === undefined ? over : { all: [over, { not: happened(maybeDone) }] };
}

const missionOf = (side: Side): CatalogueMission => ({
    id: `side-${side.id}`,
    title: side.title,
    group: 'side',
    section: side.section,
    where: side.where,
    detail: side.detail,
    done: happened(side.done),
    revealWhen: { any: [overStep(stepWith(side.from).id), happened(side.done)] },
    ...(side.needs === undefined ? {} : { needsText: side.needs }),
    ...(side.reward === undefined ? {} : { reward: side.reward }),
    ...(lostWhen(side) === undefined ? {} : { failed: lostWhen(side) }),
    pins: [
        {
            locationId: need(floorWith(side.room), `${side.id}: its room is in no place`).place.id,
            pinId: sidePin(side),
        },
    ],
});

export const SIDE_QUESTS: Pick<Catalogue, 'missions' | 'missionSections'> = {
    missions: SIDES.map(missionOf),
    missionSections: [
        {
            section: MISSED,
            note: 'The story closes the way to these for good.',
            revealWhen: overStep('step-thief'),
        },
        {
            section: ERRANDS,
            note: 'These wait for you as long as you like.',
            revealWhen: overStep('step-thief'),
        },
        {
            section: FIGHTS,
            note: 'Nobody makes you. Save first.',
            revealWhen: overStep('step-advice'),
        },
    ],
};
