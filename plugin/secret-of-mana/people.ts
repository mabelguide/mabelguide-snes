import type { Stretch } from './marks.js';
import { asGuest, from, SEED_MARKS } from './marks.js';

/*
 * Who stands about, by the kind the running game has for how they look: it never holds a name. A
 * live mark is drawn at every spoiler level, so everybody is called by what one sees of them, and by
 * a name only once the story has told it. `cartridge.test.ts` finds each of them on a map, and back.
 */

interface Person {
    readonly kind: number;
    /** what one sees of them */
    readonly looks: string;
    readonly name?: string;
    /** the name is theirs to read from here on; without it, from the start */
    readonly since?: Stretch;
}

const [, EARTH, WIND, , LIGHT, DARK, MOON] = SEED_MARKS;
const SPIRIT = 'A spirit';
const PALACE = from(0x11, 11);
const CASTLE = from(0x13, 2);
const SANDSHIP = from(0x28, 12);
const RESISTANCE = from(0x32, 1);
const ICE = from(0x26, 6);

export const PEOPLE: readonly Person[] = [
    /* the three themselves, and as a scene has one of them stand about */
    { kind: 128, looks: 'Hero' },
    { kind: 129, looks: 'Girl' },
    { kind: 130, looks: 'Sprite' },
    { kind: 138, looks: 'Hero' },
    { kind: 139, looks: 'Girl' },
    { kind: 140, looks: 'Sprite' },
    { kind: 144, looks: SPIRIT, name: 'Gnome', since: from(EARTH, 1) },
    { kind: 145, looks: SPIRIT, name: 'Undine', since: from(0xa9, 1) },
    { kind: 146, looks: SPIRIT, name: 'Salamando', since: from(0xaa, 1) },
    { kind: 147, looks: SPIRIT, name: 'Sylphid', since: from(WIND, 1) },
    { kind: 148, looks: SPIRIT, name: 'Lumina', since: from(LIGHT, 1) },
    { kind: 149, looks: SPIRIT, name: 'Shade', since: from(DARK, 1) },
    { kind: 150, looks: SPIRIT, name: 'Luna', since: from(MOON, 1) },
    { kind: 151, looks: SPIRIT, name: 'Dryad', since: from(0x45, 2) },
    { kind: 136, looks: 'Moogle' },
    { kind: 152, looks: 'Moogle' },
    { kind: 153, looks: 'Neko' },
    { kind: 154, looks: 'Dwarf' },
    { kind: 155, looks: 'Elder of the dwarves' },
    { kind: 156, looks: 'Smith', name: 'Watts', since: from(0x14, 2) },
    { kind: 157, looks: 'Old man' },
    { kind: 158, looks: 'King of Matango', name: 'King Truffle', since: from(0x24, 3) },
    { kind: 159, looks: 'Villager' },
    { kind: 160, looks: 'Knight', name: 'Jema', since: PALACE },
    { kind: 161, looks: 'Woman in blue', name: 'Luka', since: PALACE },
    { kind: 162, looks: 'Old man', name: 'Sage Joch', since: from(0x3f, 6) },
    { kind: 163, looks: 'Pupil of the sage', name: 'Jehk', since: from(0x3f, 6) },
    { kind: 164, looks: 'Somebody in a mask', name: 'Scorpion leader', since: from(0x1b, 5) },
    {
        kind: 165,
        looks: 'Somebody in a mask',
        name: 'One of the Scorpion Army',
        since: from(0x1b, 5),
    },
    { kind: 166, looks: 'Young woman', name: 'Phanna', since: CASTLE },
    { kind: 167, looks: 'Young woman', name: 'Krissie', since: RESISTANCE },
    { kind: 168, looks: 'Sailor', name: 'Sergo', since: SANDSHIP },
    { kind: 169, looks: 'Somebody in a daze' },
    { kind: 170, looks: 'Priest' },
    { kind: 171, looks: 'Keeper of the lighthouse' },
    { kind: 172, looks: 'Soldier', name: 'Dyluck', since: CASTLE },
    { kind: 173, looks: 'Reindeer', name: 'Rudolph', since: ICE },
    { kind: 174, looks: 'Old man', name: 'Santa', since: ICE },
    { kind: 175, looks: 'Villager' },
    { kind: 176, looks: 'Man in a cloak', name: 'The Emperor', since: asGuest(2) },
    { kind: 177, looks: 'Officer', name: 'Geshtar', since: SANDSHIP },
    { kind: 178, looks: 'Officer' },
    { kind: 180, looks: 'Officer' },
    { kind: 181, looks: 'Small dragon' },
    { kind: 205, looks: 'Small dragon' },
    { kind: 182, looks: 'Soldier' },
    { kind: 183, looks: 'Soldier' },
    { kind: 184, looks: 'Captain', name: 'Meria', since: SANDSHIP },
    { kind: 185, looks: 'Captain', name: 'Morie', since: SANDSHIP },
    { kind: 186, looks: 'Lady of the castle', name: 'Elinee', since: from(0xd9, 2) },
    { kind: 187, looks: 'Nobleman' },
    { kind: 188, looks: 'Lady' },
    { kind: 189, looks: 'King' },
    { kind: 191, looks: 'Somebody in a hood', name: 'Thanatos', since: from(0x1a, 8) },
    { kind: 192, looks: 'Boy', name: 'Elliott' },
    { kind: 193, looks: 'Boy', name: 'Timothy' },
    { kind: 194, looks: 'Man' },
    { kind: 195, looks: 'Woman' },
    { kind: 196, looks: 'Man' },
    { kind: 197, looks: 'Woman' },
    { kind: 198, looks: 'Woman' },
    { kind: 199, looks: 'Child' },
    { kind: 200, looks: 'Child' },
    { kind: 201, looks: 'Old man' },
    { kind: 202, looks: 'Old woman' },
    { kind: 203, looks: 'Woman', name: 'Mara', since: RESISTANCE },
    { kind: 206, looks: 'Cannon keeper' },
    { kind: 207, looks: 'Merchant' },
];

/** Those whose part is told by what they set off, not by how they look. */
const BY_EVENT: readonly (readonly [looks: string, kind: number, ...events: number[]])[] = [
    ['Elder', 201, 268, 276],
    ['Queen', 188, 386],
    ['King of Kakkara', 207, 688],
    ['Innkeeper', 207, 800, 220, 801, 804, 805, 806, 808, 807],
    ['Innkeeper', 159, 804],
    ['Innkeeper', 175, 804],
    ['Merchant', 159, 776],
    ['Merchant', 175, 775],
];

/** Things that stand about: a stove, signs, cannons, seeds, chests, and what only a scene shows. */
export const THINGS: readonly number[] = [
    137, 204, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 226, 235,
];

const BY_KIND: ReadonlyMap<number, Person> = new Map(PEOPLE.map(person => [person.kind, person]));
const PARTS: ReadonlyMap<string, string> = new Map(
    BY_EVENT.flatMap(([looks, kind, ...events]) =>
        events.map(event => [`${kind}:${event}`, looks] as const),
    ),
);

/** Every look a card may need a picture of. */
export const PEOPLE_KINDS: readonly number[] = PEOPLE.map(({ kind }) => kind);
/** For the cartridge's test. */
export const TOLD_BY_EVENT = BY_EVENT;

/** What to call somebody now. Undefined for a thing. `isIn` asks the story's marks. */
export function personName(
    kind: number,
    event: number | undefined,
    isIn: (stretch: Stretch) => boolean,
): string | undefined {
    const person = BY_KIND.get(kind);
    if (!person) return undefined;
    const { looks, name, since } = person;
    if (name !== undefined && (since === undefined || isIn(since))) return name;
    return (event === undefined ? undefined : PARTS.get(`${kind}:${event}`)) ?? looks;
}
