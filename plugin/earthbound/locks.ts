import { happened, type MarkIs } from './marks.js';
import type { MapLandmark } from '@mabelguide/sdk';

/*
 * What opens each door that isn't always open, by the mark of the save it asks for: in our own words, and nobody named.
 * cartridge.test.ts holds the rows with a thing or a fight in them to the scripts that make the mark.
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
    [633, 'Opens once both of the neighbours’ boys are home.'],
    [746, 'Opens to whoever buys the house.'],
    [211, 'The ghosts let nobody by on foot: take the band’s bus.'],
    [115, 'After the show, speak to whoever stands before it.'],
    [374, 'After the show, speak to whoever stands before it.'],
    [745, 'Opens once the monkey outside has asked you in.'],
    [146, 'Opens once the band in the theater here is free of its debt.'],
    [58, 'The keeper lets you by for the singer’s autograph.'],
    [362, 'Opens once you have beaten what guards it.'],
    [142, 'The maid lets you by for the Yogurt dispenser.'],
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
const NIGHT = 'Shut for the night. It opens in the morning.';
/** And what a door that shuts is shut by. */
const SHUTS: ReadonlyMap<number, string> = new Map([
    [632, NIGHT],
    [468, NIGHT],
    [211, 'Shut for good: what there was to do here is done.'],
]);

/* marks that nothing in the cartridge makes: a door that asks for one never opens, or never shuts */
const NEVER_MADE: ReadonlySet<number> = new Set([340, 574, 867]);
export const neverOpens = (opensWhen: MarkIs | null): boolean =>
    opensWhen !== null && opensWhen.isMade && NEVER_MADE.has(opensWhen.mark);
const alwaysOpen = (opensWhen: MarkIs | null): boolean =>
    opensWhen === null || (!opensWhen.isMade && NEVER_MADE.has(opensWhen.mark));

export const SHUT_AT_TIMES = 'Shut at times: it opens with the story.';

/** What opens a door, if all there is to it is one mark that this pack knows. */
export const findOpener = ({ mark, isMade }: MarkIs): string | undefined =>
    (isMade ? OPENS : SHUTS).get(mark);

/** For a way out whose doors each wait for a mark: what opens it, told for as long as it is shut. */
export function lockOf(
    doors: ReadonlyArray<{ readonly opensWhen: MarkIs | null }>,
): Pick<MapLandmark, 'context' | 'contextRevealWhen'> {
    const asks = doors.map(({ opensWhen }) => opensWhen);
    const [first] = asks;
    if (!first || asks.some(alwaysOpen)) return {};
    const isOne = asks.every(ask => ask?.mark === first.mark && ask.isMade === first.isMade);
    const opener = isOne ? findOpener(first) : undefined;
    if (opener === undefined) return { context: SHUT_AT_TIMES };
    const made = happened(first.mark);
    return { context: opener, contextRevealWhen: first.isMade ? { not: made } : made };
}
