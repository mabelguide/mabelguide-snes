import { happened, type MarkIs } from './marks.js';
import type { Condition, MapLandmark } from '@mabelguide/sdk';

/*
 * What opens each door that isn't always open, by the mark of the save it asks for: in our own words, and nobody named.
 * doors.test.ts holds every row to the scripts that make its mark and take it back.
 */

const GUARDED = 'Opens once you have beaten what guards this place.';
const monkey = (mark: number, wants: string): readonly [number, string] => [
    mark,
    `The monkey beside it lets you by for ${wants}.`,
];

const OPENS: ReadonlyMap<number, string> = new Map<number, string>([
    ...Array.from({ length: 8 }, (_, i) => [190 + i, GUARDED] as const),
    [541, 'Locked. A machine that opens doors without a key does it, in the right hands.'],
    [516, 'Use the Pencil eraser on the iron statue before it.'],
    [664, 'Opens once you have heard out whoever is in this room.'],
    [337, 'Ring the club first. Its number is to be had in town.'],
    [40, 'Opens once you have beaten whoever stands before it.'],
    [108, 'Locked. The mayor has the key.'],
    [633, 'Opens once you have brought the neighbours’ boys home and heard their father.'],
    [746, 'Opens to whoever buys the house.'],
    [211, 'The ghosts let nobody by on foot: take the band’s bus.'],
    [115, 'After the show, speak to whoever stands before it.'],
    [374, 'After the show, speak to whoever stands before it.'],
    [745, 'Opens once the small dark one by the cafe in the big city has told you of this place.'],
    [146, 'Opens once the band in the theater here is free of its debt.'],
    [58, 'The keeper lets you by for the singer’s autograph.'],
    [362, 'Opens once you have beaten what guards it.'],
    [142, 'Opens once you have given the Yogurt dispenser to the maid who waits out in the city.'],
    [347, 'A switch in the floor of another room here opens it.'],
    [348, 'Opens once you have the treasure of the great casket.'],
    [435, 'Opens once you have looked into the casket here.'],
    [652, 'The rabbits of stone stand in the way. A key shaped like a carrot moves them.'],
    [153, 'Opens once the big stone is lifted: speak to whoever stands by it.'],
    [649, 'Opens once you have heard out the one who talks here.'],
    monkey(451, 'a Skip sandwich, either kind'),
    monkey(452, 'a Picnic lunch'),
    monkey(453, 'a Wet towel'),
    monkey(454, 'a pizza of either size'),
    monkey(455, 'a Protein drink'),
    monkey(456, 'a pizza of either size'),
    monkey(457, 'a Hamburger or a Double burger'),
    monkey(458, 'a Hamburger or a Double burger'),
    monkey(459, 'a King banana'),
    monkey(460, 'a Hamburger or a Double burger'),
    monkey(461, 'a Fresh Egg'),
    monkey(462, 'a Ruler'),
]);
/* late in the story one script shuts the first town, and only the end of the journey opens it again */
const TOWN_SHUT = 632;
const SHUT_WITH_TOWN: ReadonlySet<number> = new Set([TOWN_SHUT, 108, 468, 633, 746]);
export const TOWN_IS_SHUT = 'Shut for now. It opens again once your journey is done.';
/** And what a door that shuts is shut by. */
const SHUTS: ReadonlyMap<number, string> = new Map([
    [TOWN_SHUT, TOWN_IS_SHUT],
    [468, 'Opens once you have found the younger of the boys who live here.'],
    [211, 'Shut for good: what there was to do here is done.'],
    [38, 'Opens once you have beaten the officers in here.'],
    [294, 'Opens once you have heard out who calls you back.'],
    [761, 'The ghosts let nobody by. They go once you have beaten who sent them.'],
]);

/* marks that nothing in the cartridge makes: a door that asks for one never opens, or never shuts */
const NEVER_MADE: ReadonlySet<number> = new Set([340, 574, 867]);
export const neverOpens = (opensWhen: MarkIs | null): boolean =>
    opensWhen !== null && opensWhen.isMade && NEVER_MADE.has(opensWhen.mark);
const alwaysOpen = (opensWhen: MarkIs | null): boolean =>
    opensWhen === null || (!opensWhen.isMade && NEVER_MADE.has(opensWhen.mark));

export const SHUT_AT_TIMES = 'Shut at times: it opens with the story.';
/** All that is ever said of a door. */
export const DOOR_WORDS: readonly string[] = [
    ...new Set([...OPENS.values(), ...SHUTS.values(), SHUT_AT_TIMES]),
];
/** The marks with words of their own: of doors that open by one, and of doors that shut by one. */
export const TOLD_MARKS = { opens: [...OPENS.keys()], shuts: [...SHUTS.keys()] };

/** A door that stays shut until he does something: it is worth a look, whatever is behind it. */
export const waitsForHim = (doors: Waiting): boolean =>
    doors.every(
        ({ opensWhen }) => opensWhen?.isMade === true && findOpener(opensWhen) !== undefined,
    );

type Waiting = ReadonlyArray<{ readonly opensWhen: MarkIs | null }>;
export const isAlwaysOpen = (doors: Waiting): boolean =>
    doors.some(({ opensWhen }) => alwaysOpen(opensWhen));
/** For a door that is shut with the whole first town, late in the story: when that is. */
export const shutWithTown = (doors: Waiting): Condition | null =>
    doors.some(({ opensWhen }) => opensWhen !== null && SHUT_WITH_TOWN.has(opensWhen.mark))
        ? happened(TOWN_SHUT)
        : null;

/** What opens a door, if all there is to it is one mark that this pack knows. */
export const findOpener = ({ mark, isMade }: MarkIs): string | undefined =>
    (isMade ? OPENS : SHUTS).get(mark);

/** For a way out whose doors each wait for a mark: what opens it, told for as long as it is shut. */
export function lockOf(doors: Waiting): Pick<MapLandmark, 'context' | 'contextRevealWhen'> {
    const asks = doors.map(({ opensWhen }) => opensWhen);
    const [first] = asks;
    if (!first || isAlwaysOpen(doors)) return {};
    const isOne = asks.every(ask => ask?.mark === first.mark && ask.isMade === first.isMade);
    if (!isOne) return { context: SHUT_AT_TIMES };
    const made = happened(first.mark);
    return {
        context: findOpener(first) ?? SHUT_AT_TIMES,
        contextRevealWhen: first.isMade ? { not: made } : made,
    };
}
