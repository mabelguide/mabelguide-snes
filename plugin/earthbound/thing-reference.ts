import type { Condition, ReferenceEntry, ReferenceSection, RowPin } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { metFriend, metSomebody } from './cast.js';
import { FOE_AREAS } from './foe-areas.js';
import { isPast, isPastByMarks } from './guide.js';
import { happened } from './marks.js';
import { HEALS_INTRO, KINDS, MENDS, THING_NOTES, type Kind, type Note } from './thing-notes.js';
import { GIVERS, type Giver, KEEPERS, openedMark, PRESENTS, townOf } from './thing-places.js';
import { THING_NAMES } from './things.js';
import { PEOPLE } from './save.js';

/*
 * Every thing there is: what it does, and where it is had. A place is told once he has been there, and
 * a thing once he has one or has been where it is had. An item tapped in the Inventory opens the same.
 */


/* one place a thing is had in: what it says there, and the marks on the Map for it, the best first */
type Rows = NonNullable<ReferenceEntry['rows']>;
interface Had {
    readonly town: string;
    readonly says: string;
    readonly when: Condition;
    readonly presents: readonly RowPin[];
    readonly people: readonly RowPin[];
}

export const beenIn = (area: string): Condition =>
    need(FOE_AREAS.get(townOf(area)), `no mark of ${area}`).been;
/* once he has been where they are, and the story is far enough for them to give it */
const givesWhen = ({ area, after }: Giver): Condition =>
    after === undefined ? beenIn(area) : both(beenIn(area), isPast(after));
/** The same for their mark on the Map. */
export const givesWhenByMarks = ({ area, after }: Giver): Condition =>
    after === undefined ? beenIn(area) : both(beenIn(area), isPastByMarks(after));
const both = (...conditions: readonly Condition[]): Condition => ({ all: [...conditions] });

function inPresents(thing: number): Had[] {
    return PRESENTS.flatMap(({ area, place, presents }) => {
        const mine = presents.filter(([, holds]) => holds === thing);
        if (mine.length === 0) return [];
        const when = beenIn(area);
        const pins = mine.map(([present]) => ({
            when: both(when, { not: happened(openedMark(present)) }),
            locationId: place,
            pinId: `present-${present}`,
        }));
        const says = mine.length === 1 ? 'in a present' : `in ${mine.length} presents`;
        return [{ town: townOf(area), says, when, presents: pins, people: [] }];
    });
}
const inPart = (part: string | null): string => (part === null ? '' : ` (${part})`);
function sold(thing: number): Had[] {
    return KEEPERS.filter(({ sells }) => sells.includes(thing)).map(({ id, area, part, place }) => {
        const when = beenIn(area);
        const pin = { when, locationId: place, pinId: `shop-${id}` };
        return { town: townOf(area), says: `sold${inPart(part)}`, when, presents: [], people: [pin] };
    });
}
function given(thing: number): Had[] {
    return GIVERS.filter(giver => giver.thing === thing).map(giver => {
        const { id, area, part, place, givenMark } = giver;
        const when = givesWhen(giver);
        const isLeft = givenMark === null ? when : both(when, { not: happened(givenMark) });
        const pin = { when: isLeft, locationId: place, pinId: `gives-${id}` };
        return { town: townOf(area), says: `from somebody${inPart(part)}`, when, presents: [], people: [pin] };
    });
}

const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
/* a row for each town; what a later step brings waits in a row of its own */
function rowsOf(had: readonly Had[]): Rows {
    const rows = new Map<string, { town: string; says: Set<string>; when: Condition }>();
    for (const { town, says, when } of had) {
        const key = `${town} ${JSON.stringify(when)}`;
        const row = rows.get(key) ?? { town, says: new Set<string>(), when };
        row.says.add(says);
        rows.set(key, row);
    }
    return [...rows.values()].map(({ town, says, when }) => ({
        label: town,
        detail: upper([...says].join(', ')),
        revealWhen: when,
    }));
}

const MOST_PINS = 40;
/* a present that is still shut, and else whoever is furthest along the way has it for sale */
function pinsOfThing(had: readonly Had[]): RowPin[] | null {
    const pins = [...had.flatMap(h => h.presents), ...had.flatMap(h => h.people).reverse()];
    return pins.length === 0 ? null : pins.slice(0, MOST_PINS);
}

const MENDED: ReadonlyMap<number, number> = new Map([...MENDS].map(([from, to]) => [to, from]));
const nameOf = (thing: number): string => need(THING_NAMES[thing], `no thing ${thing}`);

/* who alone can use it, named once they are in the story */
function usedBy({ only }: Note): Rows {
    if (only === undefined) return [];
    const when = metFriend(only);
    const row = { label: 'Only for', detail: need(PEOPLE[only - 1], 'nobody') };
    return [when ? { ...row, revealWhen: when } : row];
}
/* what is mended is told where it is had as well: there, and nowhere else perhaps */
function notesOf(thing: number): string[] {
    const mended = MENDED.get(thing);
    return mended === undefined ? [] : [`The ${nameOf(mended)} is this, once it is mended.`];
}

/* with somebody's name in theirs, which waits until he has met them */
const NAMED: ReadonlyMap<number, string> = new Map([
    [167, 'tony'],
    [249, 'saturn'],
]);
const KIND = 'kind';
function entryOf(thing: number, note: Note): ReferenceEntry {
    const had = [...inPresents(thing), ...sold(thing), ...given(thing)];
    const rows = [...usedBy(note), ...rowsOf(had)];
    const pins = pinsOfThing(had);
    const notes = notesOf(thing);
    const named = NAMED.get(thing);
    return {
        id: `about-${thing}`,
        title: nameOf(thing),
        item: `thing_${thing}`,
        summary: note.use,
        ...(notes.length > 0 ? { notes } : {}),
        ...(rows.length > 0 ? { rows } : {}),
        ...(pins ? { pins } : {}),
        filters: { [KIND]: [note.kind] },
        revealWhen: (named === undefined ? null : metSomebody(named)) ?? {
            any: [{ has: `thing_${thing}` }, ...new Set(had.map(h => h.when))],
        },
    };
}

const KIND_IDS = Object.keys(KINDS).filter((id): id is Kind => id in KINDS);
export const THINGS: ReferenceSection = {
    id: 'things',
    title: 'Things',
    defaultOpen: false,
    intro: `What each does, and where it is had as far as you have been. ${HEALS_INTRO}`,
    filters: [
        { id: KIND, label: 'Kind', choices: KIND_IDS.map(id => ({ id, label: KINDS[id] })) },
    ],
    entries: [...THING_NOTES]
        .sort(([a], [b]) => a - b)
        .map(([thing, note]) => entryOf(thing, note)),
};
