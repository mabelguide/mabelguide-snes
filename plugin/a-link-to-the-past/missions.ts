import type { Catalogue, Condition } from '@mabelguide/sdk';
import { FOUND_PIECES, HEART_PIECES } from './heart-pieces.js';
import { BAG_COUNTERS } from './items.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { chestOpened, quarterSeen, roomSeen } from './room-flags.js';
import { metWhen, spotOf, spotPin, spotPlace } from './spots.js';
import {
    BOTTLE_GIVEN,
    BOTTLE_SOLD,
    HALF_MAGIC,
    PURPLE_CHEST_OPEN,
    SMITH_HOME,
} from './story.js';

/*
 * What the end doesn't ask for: things to be had by helping, trading and looking, each of which the save
 * has a word of. Where each is and what it takes is as the cartridge and two written guides have it; the
 * words are ours. One is named once he has met whoever or whatever it is about, or has what it gives.
 */

type Mission = Catalogue['missions'][number];

const TRADES = 'Trades and favours';
const FINDS = 'Off the main way';
const COLLECT = 'Bigger and better';

const has = (...ids: string[]): Condition => ({ any: ids.map(id => ({ has: id })) });

/* each bag grows seven times */
const BAG_SIZES = 7;

interface Told {
    readonly id: string;
    readonly title: string;
    readonly section: string;
    readonly where: string;
    readonly detail: string;
    /** what it takes, in words that name nothing he can't know of yet */
    readonly needs?: string;
    readonly done: Condition;
    /** who or what it starts with (spots.ts) */
    readonly spot?: string;
    /** its mark, and what tells of it, where no spot does */
    readonly pin?: { readonly pinId: string; readonly locationId: string };
    readonly met?: Condition;
    readonly shows?: string;
}

const SIDE: readonly Told[] = [
    {
        id: 'powder',
        title: 'A mushroom for the witch',
        section: TRADES,
        where: 'The Lost Woods, then the witch’s hut east of the castle',
        needs: 'The mushroom: it lies on the ground in the woods.',
        detail: 'Give it to the old woman outside. Come back a while later: the powder is on the counter in her shop.',
        done: has('magic_powder'),
        spot: 'witch',
        met: has('mushroom'),
        shows: 'mushroom',
    },
    {
        id: 'half-magic',
        title: 'Wake what sleeps by the smiths’',
        section: TRADES,
        where: 'Down the well by the smiths’ house, east of Kakariko',
        needs: 'What the witch makes, and something to drive the stake in the way into the ground.',
        detail: 'Jump in and sprinkle the powder on the altar. It calls what it does to you a curse: from then on magic lasts twice as long.',
        done: HALF_MAGIC,
        spot: 'altar',
        shows: 'magic_powder',
    },
    {
        id: 'net',
        title: 'The boy sick in bed',
        section: TRADES,
        where: 'A house in Kakariko',
        needs: 'Any bottle.',
        detail: 'Show him you have a bottle and he lends you his net.',
        done: has('bug_net'),
        spot: 'sick-boy',
        shows: 'bug_net',
    },
    {
        id: 'bottle-merchant',
        title: 'Buy the merchant’s bottle',
        section: TRADES,
        where: 'Kakariko, by the west path',
        needs: '100 rupees.',
        detail: 'He has only the one to sell.',
        done: BOTTLE_SOLD,
        spot: 'merchant',
        shows: 'empty_bottle',
    },
    {
        id: 'bottle-inn',
        title: 'The chest in the inn’s back room',
        section: TRADES,
        where: 'Kakariko, the inn',
        detail: 'No way leads to it from inside. Go round to the back door.',
        done: chestOpened(0x103, 0),
        spot: 'inn',
        met: quarterSeen(0x103, 0),
        shows: 'empty_bottle',
    },
    {
        id: 'bottle-camper',
        title: 'The man asleep under the bridge',
        section: TRADES,
        where: 'Under the bridge east of the castle',
        needs: 'To be able to swim.',
        detail: 'Wake him and he gives you a bottle to be left alone.',
        done: BOTTLE_GIVEN,
        spot: 'camper',
        shows: 'empty_bottle',
    },
    {
        id: 'bottle-chest',
        title: 'Get the locked chest opened',
        section: TRADES,
        where: 'Behind the ruined house by the dark village',
        needs: 'The lost smith brought home, and hands strong enough for the dark stones round the house.',
        detail: 'The chest follows you. Walk it over to the Light World, to the man by a sign at the desert’s edge. There is a bottle in it.',
        done: PURPLE_CHEST_OPEN,
        spot: 'locked-chest',
        shows: 'empty_bottle',
    },
    {
        id: 'boomerang',
        title: 'A better boomerang',
        section: COLLECT,
        where: 'The pool behind the waterfall, near the Zoras',
        needs: 'To be able to swim.',
        detail: 'Throw in the one you have, and answer honestly.',
        done: has('magical_boomerang'),
        spot: 'waterfall-pool',
        shows: 'boomerang',
    },
    {
        id: 'shield',
        title: 'A better shield',
        section: COLLECT,
        where: 'The pool behind the waterfall, near the Zoras',
        needs: 'To be able to swim.',
        detail: 'Throw in the one you started with, and answer honestly. A shop in another place sells the same one for 500 rupees.',
        done: has('red_shield', 'mirror_shield'),
        spot: 'waterfall-pool',
        shows: 'fighters_shield',
    },
    {
        id: 'tempered',
        title: 'Have the sword made stronger',
        section: COLLECT,
        where: 'The smiths’, east of Kakariko',
        needs: 'Both smiths at home, a better sword than your first, and 10 rupees.',
        detail: 'They keep it a while: come back for it. Until then you have no sword.',
        done: has('tempered_sword', 'golden_sword'),
        spot: 'smiths',
        met: SMITH_HOME,
        shows: 'master_sword',
    },
    {
        id: 'golden',
        title: 'The strongest sword',
        section: COLLECT,
        where: 'The pool behind the crack in the pyramid',
        needs: 'The sword as the smiths make it.',
        detail: 'Throw the sword in, and answer honestly.',
        done: has('golden_sword'),
        spot: 'crack-pool',
        met: has('silver_bow'),
        shows: 'tempered_sword',
    },
    {
        id: 'bombos',
        title: 'Read the tablet by the desert',
        section: FINDS,
        where: 'A ledge east of the Desert Palace',
        needs: 'A book that reads old writing, a better sword than your first, and a way across from the other world.',
        detail: 'Stand on the same spot in the other world and cross over from there. Then hold up the book before the stone.',
        done: has('bombos'),
        spot: 'bombos-tablet',
    },
    {
        id: 'cape',
        title: 'What lies under the dark stones in the graveyard',
        section: FINDS,
        where: 'The graveyard by the Sanctuary, on the right',
        needs: 'Shoes to run in, and hands strong enough for dark stones, or a way across from the other world.',
        detail: 'Run into the grave behind the stones and go down.',
        done: has('magic_cape'),
        pin: { pinId: 'indoors_91', locationId: LIGHT_WORLD.id },
        /* through the dark stones, or from the other world: a gap to cross there, and the mirror back */
        met: { any: [has('titans_mitt'), { all: ['pegasus_boots', 'hookshot', 'magic_mirror'].map(id => has(id)) }] },
        shows: 'titans_mitt',
    },
    {
        id: 'byrna',
        title: 'A chest past a floor of spikes',
        section: FINDS,
        where: 'A cave on the Dark World’s Death Mountain',
        needs: 'Something to drive stakes in with, hands strong enough for light stones, and a way past the spikes: go unseen, or bring full hearts and a potion.',
        detail: 'A chest at the far end holds a cane that keeps you safe from anything.',
        done: has('cane_of_byrna'),
        pin: { pinId: 'indoors_65', locationId: DARK_WORLD.id },
        met: roomSeen(0x117),
    },
    {
        id: 'blue-mail',
        title: 'The big chest of the Ice Palace',
        section: FINDS,
        where: 'The Ice Palace',
        needs: 'The dungeon’s key to its big chest.',
        detail: 'You can win the crystal without it. In it are clothes that make hits cost less.',
        done: has('blue_mail', 'red_mail'),
        pin: { pinId: 'chest0-158', locationId: 'dungeon-10' },
        met: roomSeen(0x9e),
        shows: 'green_mail',
    },
    {
        id: 'red-mail',
        title: 'The big chest of the last tower',
        section: FINDS,
        where: 'The tower on the Dark World’s Death Mountain, the lower part',
        needs: 'The dungeon’s key to its big chest.',
        detail: 'You can go up without it. In it are the best clothes there are.',
        done: has('red_mail'),
        pin: { pinId: 'chest0-140', locationId: 'dungeon-14' },
        met: roomSeen(0x8c),
        shows: 'green_mail',
    },
];

const metOf = ({ spot, met, done }: Told): Condition => ({
    any: [done, ...(met ? [met] : []), ...(spot ? [metWhen(spotOf(spot))] : [])],
});
const pinsOf = ({ spot, pin }: Told) => {
    if (pin) return { pins: [pin] };
    return spot ? { pins: [{ pinId: spotPin(spot), locationId: spotPlace(spotOf(spot)) }] } : {};
};

const asMission = (told: Told): Mission => ({
    id: told.id,
    title: told.title,
    group: 'side',
    section: told.section,
    where: told.where,
    ...(told.needs ? { needsText: told.needs } : {}),
    detail: told.detail,
    done: told.done,
    revealWhen: metOf(told),
    ...pinsOf(told),
    ...(told.shows ? { shows: [{ item: told.shows }] } : {}),
});

const POND = spotOf('happiness');
const bag = (id: string, title: string, counter: string, detail: string): Mission => ({
    id,
    title,
    group: 'side',
    section: COLLECT,
    where: 'The pond of happiness, on the island in Lake Hylia',
    needsText: 'To be able to swim, and 100 rupees each time.',
    detail,
    done: { counter, gte: BAG_SIZES },
    progress: { counter, target: BAG_SIZES },
    revealWhen: { any: [metWhen(POND), { counter, gte: 1 }] },
    pins: [{ pinId: spotPin(POND.id), locationId: spotPlace(POND) }],
});

const FROM_THE_START: Condition = { counter: 'heartsMax', gte: 1 };

export const MISSIONS: Mission[] = [
    ...SIDE.map(asMission),
    bag(
        'bomb-bag',
        'Carry more bombs',
        BAG_COUNTERS.bombs,
        'Each 100 rupees lets you carry five more, and the last time ten: 50 at most.',
    ),
    bag(
        'quiver',
        'Carry more arrows',
        BAG_COUNTERS.arrows,
        'Each 100 rupees lets you carry five more, and the last time ten: 70 at most.',
    ),
    {
        id: 'heart-pieces',
        title: 'Find every heart piece',
        group: 'side',
        section: COLLECT,
        shows: [{ icon: 'heart_piece' }],
        detail: 'Four make a heart. Inventory lists them, each named once you have been where it is.',
        done: { counter: FOUND_PIECES, gte: HEART_PIECES.length },
        progress: { counter: FOUND_PIECES, target: HEART_PIECES.length },
        revealWhen: FROM_THE_START,
    },
];

export const MISSION_SECTIONS: NonNullable<Catalogue['missionSections']> = [
    {
        section: TRADES,
        revealWhen: { any: SIDE.filter(t => t.section === TRADES).map(metOf) },
    },
    { section: FINDS, revealWhen: { any: SIDE.filter(t => t.section === FINDS).map(metOf) } },
    { section: COLLECT, revealWhen: FROM_THE_START },
];
