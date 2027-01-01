import { BEING } from './addresses.js';

/*
 * The number the game gives a kind isn't the enemy alone: what it throws has the same number, and so
 * has one still under the ground. What tells them apart is a byte of its own, another for each kind,
 * read in an open re-creation of the game's code (README, Sources). A row for each kind that needs one.
 */

/** A byte of one of them, by its place in BEING. */
export type ByteOf = (offset: number) => number;
type Sign = (byte: ByteOf) => boolean;

const marked = (offset: number): Sign => byte => byte(offset) !== 0;
const unmarked = (offset: number): Sign => byte => byte(offset) === 0;
/* its own routine hasn't come so far */
const before = (step: number): Sign => byte => byte(BEING.mind) < step;

/** What an enemy, or a boss, sends out under its own number. */
const SENT: ReadonlyMap<number, Sign> = new Map([
    /* a soldier's eyes, that look for him and that nobody sees */
    [0x41, marked(BEING.c)],
    /* a bomb, whoever threw it */
    [0x4a, marked(BEING.c)],
    /* a Medusa's fire, and what the castle's wizard throws once it bursts: a Zora's by its number */
    [0x55, marked(BEING.e)],
    /* a Beamos' beam */
    [0x61, marked(BEING.c)],
    /* a Wizzrobe's magic */
    [0x9b, marked(BEING.c)],
    /* a Zazak's fire, and the red Goriya's */
    [0xa5, marked(BEING.b)],
    [0xa6, marked(BEING.b)],
    /* a red Stalfos' bone */
    [0xa7, marked(BEING.a)],
    /* a Zirro's bomb */
    [0xa8, marked(BEING.a)],
    [0xa9, marked(BEING.a)],
    /* a Gibo's core: the jelly is the one that is marked */
    [0xc3, marked(BEING.b)],
    /* the pieces knocked off a Hokku-Bokku */
    [0xc7, marked(BEING.c)],
    /* the last fight's bats and its trident: a Tektite's by their number */
    [0xc9, marked(BEING.clock)],
    /* the ripples where a Swamola goes under */
    [0xcf, byte => byte(BEING.mind) >= 0x80],
    /* the wizard's images of himself, the head that flies off and its fire, and the last one's shadows */
    [0x7a, marked(BEING.clock)],
    [0xce, marked(BEING.a)],
    [0xd6, byte => byte(BEING.mind) === 0xff],
]);

/** One that isn't drawn: in the ground, in the water, in the grass or not yet there. */
const HIDDEN: ReadonlyMap<number, Sign> = new Map([
    /* a Bari that waits, in the one room where they do */
    [0x23, byte => byte(BEING.c) >= 0x80],
    [0x24, byte => byte(BEING.c) >= 0x80],
    [0x47, before(1)],
    [0x49, before(1)],
    [0x4c, before(2)],
    [0x4d, before(1)],
    [0x55, before(1)],
    [0x56, unmarked(BEING.b)],
    [0x64, before(1)],
    [0x71, before(1)],
    [0x8f, before(1)],
    [0x91, before(1)],
    [0x9a, before(1)],
    [0x9b, before(1)],
    /* in its hole */
    [0x9d, before(2)],
    [0xa7, marked(BEING.e)],
    [0xcf, before(1)],
]);

/* An Eyegore that never woke: awake it shuts its eye now and then, and is a statue again but for its steps.
 * The copycat has the same number, and a byte that says so. */
const neverWoke: Sign = byte => before(1)(byte) && unmarked(BEING.b)(byte) && unmarked(BEING.moved)(byte);

/** One that passes for a thing until it moves: a mark would give it away. */
const DISGUISED: ReadonlyMap<number, Sign> = new Map([
    /* under a bush or a stone, which it carries about only while he is near */
    [0x17, byte => before(1)(byte) && unmarked(BEING.graphics)(byte)],
    [0x3e, byte => before(1)(byte) && unmarked(BEING.graphics)(byte)],
    /* an Armos among the statues */
    [0x51, before(1)],
    [0x83, neverWoke],
    [0x84, neverWoke],
    /* a Freezor in the wall */
    [0xa1, before(1)],
    /* a Stal that is a skull on the ground */
    [0xd3, before(1)],
]);

/** It is the enemy itself, and there to be seen for what it is. */
export const isThere = (kind: number, byte: ByteOf): boolean =>
    ![SENT, HIDDEN, DISGUISED].some(signs => signs.get(kind)?.(byte));
