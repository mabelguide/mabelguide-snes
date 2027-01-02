import type { Condition, StepShow, Walkthrough } from '@mabelguide/sdk';
import { beenIn, itemTaken } from './flags.js';
import { pageOfBoss } from './foes.js';
import { POWER_BOMBS_AT, SUPER_MISSILES_AT } from './kinds.js';
import { portraitId } from './picture-ids.js';
import {
    ACID_GONE,
    BOTWOON,
    CROCOMIRE,
    DRAYGON,
    ESCAPING,
    FIRST_STATUE,
    GLASS_BROKEN,
    GOLD_STATUE,
    KRAID,
    METROIDS_GONE,
    PHANTOON,
    RIDLEY,
    THE_FOUR,
    TUBE_BROKEN,
    WAY_DOWN_OPEN,
    ZEBES_AWAKE,
} from './story.js';
import { WANTS } from './wants.js';

/*
 * The main story, in the order most players take it. Many take another, so nothing ends a step but
 * what it gives or what makes it needless: a boss left behind is what is next, however far she is.
 * The app takes a chapter as behind her once its last step is done, so each ends on what nobody gets
 * round: one of the four, or the bombs that open the way on.
 */

/** Where a step sends her: one of the Map's pins, by its id, or a spot in a room, in pixels. */
export type Spot =
    | { readonly pin: string }
    | { readonly room: number; readonly x: number; readonly y: number };

export interface Step {
    readonly id: string;
    readonly title: string;
    readonly text: string;
    /** any of these: its own first, then what makes it needless. None: the game never says it is done */
    readonly over: readonly Condition[];
    /** what it is about, where that isn't the thing that ends it */
    readonly shows?: StepShow;
    readonly place: string;
    readonly spot: Spot;
}
interface Chapter {
    readonly id: string;
    readonly title: string;
    /** any of these: it is spoken of from here on. None: from the start */
    readonly begun?: readonly [Condition, ...Condition[]];
    readonly steps: readonly [Step, ...Step[]];
}

const boss = (name: string): StepShow => ({ actor: pageOfBoss(name) });

const has = (id: string): Condition => ({ has: id });
const anyOf = (bits: readonly number[]): Condition => ({ any: bits.map(itemTaken) });
/* every place there are some, by the item's own bit: a count she has none of yet isn't read, and a
 * step that waits for it would be one the save says nothing of */
const SUPERS = anyOf(SUPER_MISSILES_AT);
const POWER_BOMBS = anyOf(POWER_BOMBS_AT);
/* only a game well past its first hour has any of these */
const FAR_IN = [WAY_DOWN_OPEN, ...THE_FOUR] as const;
const ON_ZEBES: Condition = {
    any: [0, 1, 2, 3, 4, 5].map(area => ({ flag: beenIn(area) })),
};

const ARRIVAL: Chapter = {
    id: 'arrival',
    title: 'A call for help',
    steps: [
        {
            id: 'station',
            title: 'See what happened on the station',
            text: 'Go to its far end. You can’t win what starts there: hold out until it’s over, then run back the way you came. A clock is ticking.',
            over: [ON_ZEBES],
            shows: { icon: portraitId('hatchling') },
            place: 'ceres',
            spot: { pin: 'boss1-re0b5' },
        },
        {
            id: 'lift',
            title: 'Find a way down',
            text: 'Leave your ship to the left and go down the deepest shaft. A door at its foot leads through empty rooms to a lift.',
            over: [{ flag: beenIn(1) }, has('morph_ball')],
            shows: { icon: portraitId('ship') },
            place: 'crateria',
            spot: { pin: 'way1-r97b5' },
        },
        {
            id: 'ball',
            title: 'Find the Morph Ball',
            text: 'It lies just left of where the lift stops.',
            over: [has('morph_ball')],
            place: 'brinstar',
            spot: { pin: 'item26-r9e9f' },
        },
        {
            id: 'missiles',
            title: 'Get your first missiles',
            text: 'Go right from the lift, under the low wall as a ball, and down through broken ground. A statue holds an orb: shoot it.',
            over: [itemTaken(34), ZEBES_AWAKE, SUPERS, ...FAR_IN],
            shows: { icon: 'missile' },
            place: 'brinstar',
            spot: { pin: 'item34-ra107' },
        },
        {
            id: 'bombs',
            title: 'Take the Bombs',
            text: 'Ride back up: the place has woken. High on the right of the big cave by your ship, roll through a gap to a red door. The statue in there gets up once you’ve taken what it holds. Missiles hurt it.',
            /* the fight begins once she has them. Whoever gets out without it has one of the rest next */
            over: [FIRST_STATUE, has('charge_beam'), SUPERS, POWER_BOMBS, ...FAR_IN],
            shows: { item: 'bombs' },
            place: 'crateria',
            spot: { pin: 'item7-r9804' },
        },
    ],
};

const GREEN: Chapter = {
    id: 'green',
    title: 'Under the moss',
    begun: [has('bombs'), SUPERS, POWER_BOMBS, has('varia_suit'), has('speed_booster'), ...FAR_IN],
    steps: [
        {
            id: 'charge',
            title: 'Look for the Charge Beam',
            text: 'Bomb the wall on the left of the big cave to reach another lift, far to the west. Below, find the tall pink cave. The orb is near its foot, under a floor that a bomb breaks.',
            over: [has('charge_beam'), SUPERS, has('varia_suit'), ...FAR_IN],
            place: 'brinstar',
            spot: { pin: 'item23-r9d19' },
        },
        {
            id: 'plant',
            title: 'Win some Super Missiles',
            text: 'The red door at the pink cave’s top right leads to a hall, and a hatch in that hall’s ceiling to a fight. Afterwards leave at the top and keep going: the floor gives way over what you came for.',
            over: [SUPERS, ...FAR_IN],
            shows: { icon: 'super_missile' },
            place: 'brinstar',
            spot: { pin: 'item14-r9b5b' },
        },
        {
            id: 'boots',
            title: 'Get the Hi-Jump Boots',
            text: 'Leave the pink cave by the green door low on its right, cross the green hillside and drop to the foot of the red shaft. Go right to a lift. Near the bottom of the shaft below, take the red door.',
            over: [
                has('hi_jump_boots'),
                has('space_jump'),
                has('varia_suit'),
                has('speed_booster'),
                ...FAR_IN,
            ],
            place: 'norfair',
            spot: { pin: 'item53-ra9e5' },
        },
        {
            id: 'giant',
            title: 'Go through the door with the eye',
            text: 'It is east of the room with the lift. Open the way with a super missile low in the wall, and save first. What waits inside opens its mouth when its eye is hit: aim there, and climb as it grows.',
            over: [KRAID],
            shows: boss('Kraid'),
            place: 'brinstar',
            spot: { pin: 'boss1-ra59f' },
        },
    ],
};

const HOT: Chapter = {
    id: 'hot',
    title: 'Where it burns',
    begun: [
        has('varia_suit'),
        has('gravity_suit'),
        has('speed_booster'),
        has('ice_beam'),
        POWER_BOMBS,
        ...FAR_IN,
    ],
    steps: [
        {
            id: 'varia',
            title: 'Pick up the Varia Suit',
            text: 'It is behind the giant, one door further right. With it, hot rooms stop hurting.',
            over: [has('varia_suit'), has('gravity_suit'), WAY_DOWN_OPEN],
            place: 'brinstar',
            spot: { pin: 'item48-ra6e2' },
        },
        {
            id: 'speed',
            title: 'Get the Speed Booster',
            text: 'Down the lift again, and right through the heat to a cave full of bubbles. Take the highest door on its right. That long hall ends where you want to be, and lava chases you on the way out.',
            over: [has('speed_booster'), DRAYGON, RIDLEY, WAY_DOWN_OPEN],
            place: 'norfair',
            spot: { pin: 'item66-rad1b' },
        },
        {
            id: 'ice',
            title: 'Get the Ice Beam',
            text: 'A green door on the left of the lift’s shaft opens on a hall of closing gates. Run it at full speed. Beyond, a way is hidden under a floor that breaks when shot.',
            over: [has('ice_beam'), WAY_DOWN_OPEN],
            place: 'norfair',
            spot: { pin: 'item50-ra890' },
        },
        {
            id: 'power-bombs',
            title: 'Find Power Bombs',
            text: 'Climb the red shaft you once fell down: freeze what flies there and stand on it. At the top, cross to the next shaft, shoot through its floor and take the green door at the very bottom.',
            over: [POWER_BOMBS, PHANTOON, DRAYGON, RIDLEY, WAY_DOWN_OPEN],
            shows: { icon: 'power_bomb' },
            place: 'brinstar',
            spot: { pin: 'item40-ra3ae' },
        },
    ],
};

const WRECK: Chapter = {
    id: 'wreck',
    title: 'A ship that never left',
    begun: [
        POWER_BOMBS,
        has('grappling_beam'),
        has('gravity_suit'),
        { flag: beenIn(3) },
        PHANTOON,
        DRAYGON,
        RIDLEY,
        WAY_DOWN_OPEN,
    ],
    steps: [
        {
            id: 'big-red',
            title: 'Drive back what guards the lava',
            text: 'A power bomb breaks the floor of the hall of gates. Below it a very long hall runs right: race along it to the green door. No shot kills what lives there. Hit it in the open mouth until it backs off the edge.',
            over: [
                CROCOMIRE,
                has('grappling_beam'),
                has('gravity_suit'),
                PHANTOON,
                DRAYGON,
                RIDLEY,
                WAY_DOWN_OPEN,
            ],
            /* not who is there: she may have gone round it, and then it isn't named yet */
            shows: { icon: 'power_bomb' },
            place: 'norfair',
            spot: { pin: 'boss2-ra98d' },
        },
        {
            id: 'grapple',
            title: 'Get the Grappling Beam',
            text: 'It is at the bottom, in the far left corner. Drop down the shaft past the save room, then run and jump the wide gap at full speed.',
            over: [
                has('grappling_beam'),
                has('gravity_suit'),
                has('space_jump'),
                PHANTOON,
                DRAYGON,
                RIDLEY,
                WAY_DOWN_OPEN,
            ],
            place: 'norfair',
            spot: { pin: 'item60-rac2b' },
        },
        {
            id: 'wave',
            title: 'Get the Wave Beam',
            text: 'From the cave of bubbles go right into a shaft, then right again and swing over the spikes to a red door.',
            over: [
                has('wave_beam'),
                has('gravity_suit'),
                PHANTOON,
                DRAYGON,
                RIDLEY,
                WAY_DOWN_OPEN,
            ],
            place: 'norfair',
            spot: { pin: 'item68-radde' },
        },
        {
            id: 'ghost',
            title: 'Bring the power back',
            text: 'Go right from your own ship: a green door, a yellow one, then water to swing over. Inside the wreck fall to the very bottom, bomb the right corner and go in. Only an open eye can be hurt.',
            over: [PHANTOON],
            shows: boss('Phantoon'),
            place: 'wrecked-ship',
            spot: { pin: 'boss1-rcd13' },
        },
    ],
};

const WATER: Chapter = {
    id: 'water',
    title: 'Deep water',
    begun: [PHANTOON, has('gravity_suit'), TUBE_BROKEN, BOTWOON, DRAYGON, RIDLEY, WAY_DOWN_OPEN],
    steps: [
        {
            id: 'gravity',
            title: 'Get the Gravity Suit',
            text: 'With the power on, go out through the wreck’s attic, at its left end. Head down and left over the water: two small rooms lead back in lower down. Cross the spikes to a statue and roll into its hands.',
            over: [has('gravity_suit'), DRAYGON, WAY_DOWN_OPEN],
            place: 'wrecked-ship',
            spot: { pin: 'item135-rce40' },
        },
        {
            id: 'tube',
            title: 'Break the glass tunnel',
            text: 'You have walked through it on the way to the giant. Lay a power bomb in the middle and wait.',
            over: [TUBE_BROKEN, BOTWOON, DRAYGON, WAY_DOWN_OPEN],
            place: 'maridia',
            spot: { room: 0xcefb, x: 128, y: 384 },
        },
        {
            id: 'snake',
            title: 'Get past the snake in the walls',
            text: 'Go up, then right, to a shaft with a green door at its foot. Behind it a power bomb breaks the floor. From the wide room below climb round to the way out at the top left: a hall to race through. The snake comes out of holes, and only its head can be hurt.',
            over: [BOTWOON, DRAYGON, has('space_jump'), WAY_DOWN_OPEN],
            shows: { item: 'speed_booster' },
            place: 'maridia',
            spot: { pin: 'boss2-rd95e' },
        },
        {
            id: 'sea',
            title: 'Beat what rules the water',
            text: 'Keep going right to a room with two doors at its far end. The red one leads to a place to save, the green one down to the fight. Shoot the belly, and lie still as a ball when it dives at you.',
            over: [DRAYGON],
            shows: boss('Draygon'),
            place: 'maridia',
            spot: { pin: 'boss1-rda60' },
        },
    ],
};

const DEEP: Chapter = {
    id: 'deep',
    title: 'As far down as it goes',
    begun: [has('space_jump'), DRAYGON, ACID_GONE, GOLD_STATUE, RIDLEY, WAY_DOWN_OPEN],
    steps: [
        {
            id: 'space',
            title: 'Take the Space Jump',
            text: 'It is one door left of that fight. Keep spinning, and press jump each time you start to fall.',
            over: [has('space_jump'), RIDLEY, WAY_DOWN_OPEN],
            place: 'maridia',
            spot: { pin: 'item154-rd9aa' },
        },
        {
            id: 'acid',
            title: 'Drain the acid',
            text: 'South of the cave of bubbles, behind a yellow door, is a second lift. At its foot go left, stay in the air over the pool, and roll into the statue’s hands. It moves only for someone with the Space Jump.',
            over: [ACID_GONE, GOLD_STATUE, has('screw_attack'), RIDLEY, WAY_DOWN_OPEN],
            shows: { icon: portraitId('chozo') },
            place: 'norfair',
            spot: { room: 0xb1e5, x: 56, y: 136 },
        },
        {
            id: 'gold',
            title: 'Beat the golden statue',
            text: 'It steps round missiles and catches a super missile. While it holds one, hit it with the next. Charged shots work too.',
            over: [GOLD_STATUE, has('screw_attack'), RIDLEY, WAY_DOWN_OPEN],
            shows: { icon: 'super_missile' },
            place: 'norfair',
            spot: { pin: 'boss4-rb283' },
        },
        {
            id: 'screw',
            title: 'Take the Screw Attack',
            text: 'Behind the golden statue, at the bottom of the next shaft. From now on a spin cuts through most things.',
            over: [has('screw_attack'), RIDLEY, WAY_DOWN_OPEN],
            place: 'norfair',
            spot: { pin: 'item79-rb6c1' },
        },
        {
            id: 'thief',
            title: 'Find the one who took it',
            text: 'Go far right, down, and back left along the lowest hall. Fill up on everything first. Super missiles do the most; keep away from the tail.',
            over: [RIDLEY],
            shows: boss('Ridley'),
            place: 'norfair',
            spot: { pin: 'boss1-rb32e' },
        },
    ],
};

const END: Chapter = {
    id: 'end',
    title: 'What the statues guard',
    begun: [{ all: [...THE_FOUR] }, WAY_DOWN_OPEN, ESCAPING],
    steps: [
        {
            id: 'statues',
            title: 'Go to the golden statues',
            text: 'Their room is on the way to the western lift, behind the red door. All four have lost their colour. Stand before them and wait: the floor opens on a lift.',
            over: [WAY_DOWN_OPEN, ESCAPING],
            place: 'crateria',
            spot: { pin: 'way1-ra66a' },
        },
        {
            id: 'cold',
            title: 'Have the Ice Beam with you',
            text: 'What lives down there can only be killed frozen. Ride back up for it if you came without.',
            over: [has('ice_beam'), METROIDS_GONE, GLASS_BROKEN, ESCAPING],
            place: 'norfair',
            spot: { pin: 'item50-ra890' },
        },
        {
            id: 'metroids',
            title: 'Get through the new base',
            text: 'Its Metroids are grown. Freeze one, then hit it with a super missile or five missiles. If one has hold of you, roll up and lay bombs. A grey door opens once its room is empty.',
            over: [METROIDS_GONE, GLASS_BROKEN, ESCAPING],
            shows: { actor: 'metroid' },
            place: 'tourian',
            spot: { pin: 'door94-6-rdb7d' },
        },
        {
            id: 'brain',
            title: 'Break the glass, and what’s in it',
            text: 'Fill up in the room just before. Missiles break the barriers, the glass and what is behind it; beams don’t. Then it stands up: aim for the head, and don’t give up when you can’t move.',
            over: [ESCAPING],
            shows: boss('Mother Brain'),
            place: 'tourian',
            spot: { pin: 'boss2-rdd58' },
        },
        {
            id: 'home',
            title: 'Run for your ship',
            text: 'Follow the only way out, up and up. With time to spare, look in where you found your bombs: someone there needs a way out.',
            /* the game never goes back to a save from here */
            over: [],
            shows: { icon: portraitId('ship') },
            place: 'crateria',
            spot: { room: 0x91f8, x: 1152, y: 1144 },
        },
    ],
};

const CHAPTERS: readonly Chapter[] = [ARRIVAL, GREEN, HOT, WRECK, WATER, DEEP, END];

export const STEPS: readonly Step[] = CHAPTERS.flatMap(c => c.steps);
export const stepPin = (id: string): string => `step-${id}`;

/* escaping, there is one thing left to do */
const isOver = ({ over }: Step): Condition | undefined =>
    over.length === 0 ? undefined : { any: [...over, ESCAPING] };

/** What a step says, with what it asks for. */
export const told = ({ id, text }: Step): string => {
    const want = WANTS[id];
    return want === undefined ? text : `${text} You’ll want ${want}.`;
};

/* a step that gives her something is drawn with it, a fight nobody gets round with whom it is with, and one
 * that some do with what it takes */
const showing = ({ shows, over: [first] }: Step) => {
    const show = shows ?? (first && 'has' in first ? { item: first.has } : undefined);
    return show === undefined ? {} : { shows: [show] };
};

export const WALKTHROUGH: Walkthrough = {
    chapters: CHAPTERS.map(({ id, title, begun, steps }) => ({
        id,
        title,
        ...(begun ? { revealWhen: { any: [...begun, ESCAPING] } } : {}),
        steps: steps.map(step => {
            const done = isOver(step);
            return {
                id: step.id,
                title: step.title,
                text: told(step),
                ...(done ? { done, revealWhen: done } : {}),
                ...showing(step),
                locationId: step.place,
                pinId: stepPin(step.id),
            };
        }),
    })),
};
