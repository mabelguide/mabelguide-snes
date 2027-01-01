import type { ReferenceEntry } from '@mabelguide/sdk';
import { pressed } from './moves.js';
import { hadBy, ITEMS } from './items.js';
import { need } from '../console/need.js';
import { DARK_WORLD, LIGHT_WORLD } from './places.js';
import { spotOf, spotPin, spotPlace } from './spots.js';

/*
 * What each thing he can hold is for and where it is had, in our own words. An entry waits
 * until he has had the thing, or asks to see it: a sword since made better stays named.
 */

interface Note {
    /** what it is for */
    readonly use: string;
    readonly where?: string;
    readonly needs?: readonly string[];
    /** how it is worked, where that isn't as the rest of its page */
    readonly buttons?: string;
    /** its mark: one of spots.ts by its id, or a place and a pin on its map */
    readonly at?: string | readonly [place: string, pin: string];
}

const TOOLS: Readonly<Record<string, Note>> = {
    bow: {
        use: 'Hits from across a room, and opens statues that stare with a single eye. It uses arrows.',
        where: 'The big chest of the Eastern Palace.',
        at: ['dungeon-3', 'chest0-169'],
    },
    silver_bow: {
        use: 'You want these for the last fight of all.',
        where: 'The pool behind the pyramid’s cracked wall, which only the huge bomb breaks.',
        at: 'crack-pool',
    },
    boomerang: {
        use: 'Stuns most enemies and fetches what lies out of reach.',
        where: 'A chest below Hyrule Castle.',
        at: ['dungeon-2', 'chest0-113'],
    },
    magical_boomerang: {
        use: 'Flies further and faster than the blue one.',
        where: 'Throw the blue one into the pool behind the waterfall near the Zoras.',
        needs: ['flippers'],
        at: 'waterfall-pool',
    },
    hookshot: {
        use: 'Pulls you over gaps to a chest, a pot or a block. It stuns, too, and strips some enemies bare.',
        where: 'The big chest of the Swamp Palace.',
        at: ['dungeon-6', 'chest0-54'],
    },
    mushroom: {
        use: 'The witch east of the castle is after one: give it to her, then come back later.',
        where: 'In the Lost Woods, on the ground.',
        at: 'mushroom',
    },
    magic_powder: {
        use: 'Turns some enemies into something else, and wakes one or two things that look like scenery. It uses magic.',
        where: 'The witch’s shop, a while after she gets her mushroom.',
        at: 'witch',
    },
    fire_rod: {
        use: 'Throws fire: it lights torches from afar and melts ice. It uses magic.',
        where: 'The big chest of Skull Woods.',
        at: ['dungeon-9', 'chest0-88'],
    },
    ice_rod: {
        use: 'Freezes what it hits. One of the masters can’t be beaten without it. It uses magic.',
        where: 'A cave by the lake’s east shore, behind a wall to bomb.',
        at: [LIGHT_WORLD.id, 'indoors_132'],
    },
    bombos: {
        use: 'Sets everything on the screen on fire. You need a sword in hand, and plenty of magic.',
        where: 'A stone tablet on a ledge by the desert. The mirror gets you up there from the Dark World. It wants the Master Sword, or a better one.',
        needs: ['book_of_mudora', 'magic_mirror', 'magic_hammer'],
        at: 'bombos-tablet',
    },
    ether: {
        use: 'Freezes everything on the screen, and shows floors you can’t see. You need a sword in hand, and plenty of magic.',
        where: 'A stone tablet high on Death Mountain, over the bridge from the Tower of Hera. It wants the Master Sword, or a better one.',
        needs: ['book_of_mudora'],
        at: 'ether-tablet',
    },
    quake: {
        use: 'Shakes the ground: whatever stands on it is turned into slime. You need a sword in hand, and plenty of magic.',
        where: 'Something asleep in a ring of stones, in the north-east of the Dark World.',
        at: 'ring-of-stones',
    },
    lamp: {
        use: 'Lights torches, and your way in dark rooms. Lighting a torch uses a little magic.',
        where: 'The chest in your own house.',
        at: [LIGHT_WORLD.id, 'indoors_1'],
    },
    magic_hammer: {
        use: 'Drives stakes into the ground, flips turtles and breaks some masks and shells.',
        where: 'The big chest of the Palace of Darkness.',
        at: ['dungeon-7', 'chest0-26'],
    },
    shovel: {
        use: 'Digs. Now and then there is something in the ground.',
        where: 'The flute player in the Dark World lends it to you.',
        at: 'flute-player',
    },
    flute: {
        use: 'Once the bird in Kakariko is awake, play it outside in the Light World to be flown to one of eight places.',
        where: 'Buried among the flowers of the grove where its player used to sit.',
        needs: ['shovel'],
        at: 'grove',
    },
    bug_net: {
        use: 'Catches bees and fairies, to keep in a bottle.',
        where: 'A boy sick in bed in Kakariko lends it to whoever has a bottle.',
        at: 'sick-boy',
    },
    book_of_mudora: {
        use: 'Reads the old writing on stones and tablets.',
        where: 'On top of a shelf in the library, south of Kakariko.',
        needs: ['pegasus_boots'],
        at: 'library',
    },
    cane_of_somaria: {
        use: 'Makes a block to push, stand on a switch or burst. It also starts platforms that run on rails. It uses magic.',
        where: 'The big chest of Misery Mire.',
        at: ['dungeon-8', 'chest0-195'],
    },
    cane_of_byrna: {
        use: 'Nothing can hurt you while its light circles you, and the light hurts what it touches. It drinks magic.',
        where: 'A cave full of spikes on the Dark World’s Death Mountain, with a stone at the far end that the glove lifts.',
        needs: ['magic_hammer'],
        at: [DARK_WORLD.id, 'indoors_65'],
    },
    magic_cape: {
        use: 'Makes you unseen and safe, even from spikes, until the magic runs out.',
        where: 'Under a grave behind dark stones, in the graveyard by the Sanctuary. Lift them, or cross over from the same spot in the other world.',
        needs: ['pegasus_boots'],
        at: [LIGHT_WORLD.id, 'indoors_91'],
    },
    magic_mirror: {
        use: 'In the Dark World it sends you across to the Light World where you stand, and leaves a shimmer to go back by. In a dungeon it takes you to the way in.',
        where: 'The old man you lead home on Death Mountain gives it.',
        at: 'old-man',
    },
};

const WORN: Readonly<Record<string, Note>> = {
    fighters_sword: {
        buttons: 'B',
        use: 'Enough to begin with. It never throws a beam.',
        where: 'Your uncle’s.',
        at: [LIGHT_WORLD.id, 'indoors_125'],
    },
    master_sword: {
        buttons: 'B',
        use: 'Twice as strong, and it breaks the light across the castle tower’s door. With full hearts it throws a beam.',
        where: 'A grove beyond the Lost Woods, for the bearer of three pendants.',
        at: 'sword-grove',
    },
    tempered_sword: {
        buttons: 'B',
        use: 'Twice as strong again.',
        where: 'The two smiths east of Kakariko, once both are home, for 10 rupees.',
        needs: ['titans_mitt'],
        at: 'smiths',
    },
    golden_sword: {
        buttons: 'B',
        use: 'The strongest there is.',
        where: 'Throw the tempered sword into the pool behind the pyramid’s cracked wall.',
        at: 'crack-pool',
    },
    fighters_shield: {
        use: 'Stops arrows and stones while you face them.',
        where: 'Your uncle’s.',
        at: [LIGHT_WORLD.id, 'indoors_125'],
    },
    red_shield: {
        use: 'Stops fireballs too. One kind of enemy eats it.',
        where: 'The pool behind the waterfall near the Zoras, or a shop in the Dark World.',
        at: 'waterfall-pool',
    },
    mirror_shield: { use: 'Stops beams, too.', where: 'The big chest of Turtle Rock.', at: ['dungeon-13', 'chest0-36'] },
    green_mail: { use: 'What you set out in.' },
    blue_mail: { use: 'Hits cost you less.', where: 'The big chest of the Ice Palace.', at: ['dungeon-10', 'chest0-158'] },
    red_mail: {
        use: 'Hits cost you the least they can.',
        where: 'The big chest of Ganon’s Tower.',
        at: ['dungeon-14', 'chest0-140'],
    },
    pegasus_boots: {
        buttons: 'A held',
        use: 'Hold A to run: into trees, shelves and rocks to shake things down, or sword first into enemies.',
        where: 'The elder Sahasrahla, for showing him the Pendant of Courage.',
        at: 'elder',
    },
    power_glove: { buttons: 'A', use: 'Lifts the light stones.', where: 'The big chest of the Desert Palace.', at: ['dungeon-4', 'chest0-115'] },
    titans_mitt: {
        buttons: 'A',
        use: 'Lifts the dark stones as well.',
        where: 'The big chest of Thieves’ Town.',
        at: ['dungeon-12', 'chest0-68'],
    },
    flippers: {
        use: 'You swim instead of being washed ashore. Under a bridge or by a whirlpool there may be a way through.',
        where: 'The king of the Zoras sells them for 500 rupees.',
        at: 'zora-king',
    },
    moon_pearl: {
        use: 'Keeps your own shape in the Dark World. Without it you are a rabbit there, and rabbits don’t fight.',
        where: 'The big chest of the Tower of Hera.',
        at: ['dungeon-11', 'chest0-39'],
    },
};

const BOTTLES: Readonly<Record<string, Note>> = {
    empty_bottle: {
        use: 'Holds a potion, a fairy or a bee. There are four.',
        where: 'A merchant in Kakariko sells one for 100 rupees; the inn there has one in its back room; a man camping under a bridge gives one away. The last is for whoever gets a locked purple chest opened.',
        at: 'merchant',
    },
    red_potion: {
        use: 'Fills your hearts.',
        where: 'The witch’s shop, or a shop in the Dark World.',
        at: 'witch',
    },
    green_potion: { use: 'Fills your magic.', where: 'The witch’s shop.', at: 'witch' },
    blue_potion: { use: 'Fills both.', where: 'The witch’s shop.', at: 'witch' },
    bottled_fairy: {
        use: 'Brings you back when your last heart goes.',
        where: 'Catch one with the net at a fairy’s spring.',
        needs: ['bug_net'],
        at: 'fairies-lake',
    },
    bottled_bee: {
        use: 'Let it out and it goes for your enemies, for a while.',
        where: 'Bees live in some bushes and trees. Catch one with the net.',
        needs: ['bug_net'],
    },
    bottled_good_bee: {
        use: 'Goes for your enemies as the other bees do, and stays much longer.',
        where: 'Run into the statue in the cave beside the ice rod’s.',
        needs: ['bug_net', 'pegasus_boots'],
        at: 'bee-cave',
    },
};

const labelOf = (id: string): string =>
    need(
        ITEMS.find(i => i.id === id),
        `no item ${id}`,
    ).label;

const pinOf = (at: NonNullable<Note['at']>) => {
    const [locationId, pinId] =
        typeof at === 'string' ? [spotPlace(spotOf(at)), spotPin(at)] : at;
    return { locationId, pinId };
};

/* what is picked in the menu is worked by one button, whatever it is */
const PICKED = 'Y, once you picked it in the menu (Start)';

const entriesOf = (notes: Readonly<Record<string, Note>>, worked?: string): ReferenceEntry[] =>
    Object.entries(notes).map(([id, { use, where, needs, at, buttons = worked }]) => ({
        id: `about-${id.replaceAll('_', '-')}`,
        title: labelOf(id),
        item: id,
        summary: use,
        ...(buttons === undefined ? {} : pressed(buttons)),
        done: { any: hadBy(id).map(has => ({ has })) },
        ...(where === undefined ? {} : { where }),
        ...(needs === undefined ? {} : { needs: [...needs] }),
        ...(at === undefined ? {} : pinOf(at)),
    }));

export const TOOL_ENTRIES = entriesOf(TOOLS, PICKED);
export const WORN_ENTRIES = entriesOf(WORN);
export const BOTTLE_ENTRIES = entriesOf(BOTTLES, PICKED);
