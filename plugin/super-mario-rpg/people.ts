/*
 * Who can be talked to, by the picture the field draws of them: the running game holds that and the
 * event a talk starts, never a name. One the game itself names as he speaks is told by both.
 * A name here is drawn at every spoiler level, so nobody has the name of a boss he is still to be.
 * `cartridge.test.ts` finds each of them in a room.
 */

/** Ordinary folk, one name for all who look so. */
const FOLK: ReadonlyArray<readonly [name: string, ...sprites: number[]]> = [
    [
        'Toad',
        ...[0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77],
        ...[0x78, 0x79, 0x7c, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9],
    ],
    /* who they really are is the story's to tell */
    ['Villager', 0xa2, 0x14b],
    ['Mole', 0x47, 0x48, 0x49, 0x4a],
    ['Somebody of Nimbus Land', 0x4b, 0x4c, 0x4d, 0x4e, 0x4f],
    ['Yoshi', 0x2d, 0x31, 0x33, 0x7a],
    ['Tadpole', 0x3b],
    ['Student', 0x7d],
    ['Boshi', 0x2f],
    ['Croco', 0x30],
    ['Booster', 0x32],
    ['King Nimbus', 0x35],
    ['Queen Nimbus', 0x36],
    /* three who fight him in that very room before they talk */
    ['Captain', 0x37],
    ['Wizard', 0x81],
    ['Teacher', 0xcf],
    ['Frogfucius', 0x3a],
    ['Thwomp', 0x3c],
    ['Toadofsky', 0x50],
    ['Hinopio', 0x6b],
    ['Knife Guy', 0x86],
    ['Elder', 0xa3, 0xa4],
    ['Monstermama', 0xa5],
    ['Garro', 0xa6],
    ['Dr. Topper', 0xaa],
    ['Grate Guy', 0xb1],
    ['Toadstool', 0x07],
    ['Bowser', 0x0d],
    /* he says who he is once he is spoken to */
    ['Somebody in tears', 0x13],
    /* two who only sleep there: whoever finds them should see for himself */
    ['Somebody asleep', 0xf5, 0xf6],
    /* some who are enemies elsewhere */
    ['Terrapin', 0x100],
    ['Shaman', 0x104],
    ['Goomba', 0x106],
    ['Piranha Plant', 0x107],
    ['Goby', 0x109],
    ['One of the crew', 0x10b],
    ['Rat Funk', 0x10f],
    ['Dry Bones', 0x113],
    ['Chow', 0x150],
    ['The Big Boo', 0x152],
    ['Vomer', 0x153],
    ['Triplets', 0x15d],
    ['Chester', 0x18b],
    ['Starslap', 0x1b0],
    ['Snifit', 0x1f8],
];

/** Those with a name of their own: what starts as he talks to them, and how they look. */
const NAMED: ReadonlyArray<readonly [name: string, sprite: number, ...events: number[]]> = [
    ['Raz', 0x41, 308, 309, 483, 688],
    ['Raini', 0x42, 314, 315, 484, 689],
    ['Chancellor', 0x46, 330, 374],
    ['Pa’ Mole', 0x47, 1617, 1630, 3133, 3159, 3185],
    ['Ma’ Mole', 0x48, 1629],
    ['Dyna', 0xa1, 1631],
    ['Gaz', 0xb9, 516, 560],
    ['Gardener', 0x77, 2392],
    ['Mushroom Boy', 0xb3, 1172],
    ['Chef Torte', 0x18e, 630],
    ['Apprentice', 0x18e, 631],
    ['Pupil', 0x100, 2066],
    ['One of the crew', 0x14b, 3301, 3302],
];

/* the event of somebody who says nothing, and that of a lamp */
const SAYS_NOTHING: readonly number[] = [0, 256, 2081];

const FOLK_NAMES: ReadonlyMap<number, string> = new Map(
    FOLK.flatMap(([name, ...sprites]) => sprites.map(sprite => [sprite, name] as const)),
);
const keyOf = (sprite: number, event: number): string => `${sprite}:${event}`;
const OWN_NAMES: ReadonlyMap<string, string> = new Map(
    NAMED.flatMap(([name, sprite, ...events]) =>
        events.map(event => [keyOf(sprite, event), name] as const),
    ),
);

/** Every look a card may need a picture of. */
export const PEOPLE_SPRITES: readonly number[] = [
    ...new Set([...FOLK_NAMES.keys(), ...NAMED.map(([, sprite]) => sprite)]),
];
/** For the cartridge's test: each own name, its look and its events. */
export const NAMED_PEOPLE = NAMED;

/** Undefined for a sign, a lamp, and whoever has nothing to say. */
export const personName = (sprite: number, event: number): string | undefined =>
    SAYS_NOTHING.includes(event)
        ? undefined
        : (OWN_NAMES.get(keyOf(sprite, event)) ?? FOLK_NAMES.get(sprite));
