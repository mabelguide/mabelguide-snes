import type { Condition, ReferenceEntry, ReferenceSection, RowPin } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { metFriend, metSomebody } from './cast.js';
import { findBoss, metBoss } from './bosses.js';
import { LEFT_BY } from './drops.js';
import { foeName, isMet, withDoubles } from './foes.js';
import { FOE_AREAS } from './foe-areas.js';
import { isPast, isPastByMarks } from './guide.js';
import { happened } from './marks.js';
import { HEALS_INTRO, KINDS, MENDS, THING_NOTES, type Kind, type Note } from './thing-notes.js';
import { canReach, isShutForGood } from './reach.js';
import {
    GIVERS,
    type Giver,
    type Keeper,
    KEEPER_TIMES,
    KEEPERS,
    openedMark,
    PRESENTS,
    type Times,
    townOf,
} from './thing-places.js';
import { THING_NAMES } from './things.js';
import { PEOPLE } from './save.js';
import type { Step } from './steps.js';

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
const both = (conditions: readonly Condition[]): Condition => ({ all: [...conditions] });
/** When the game's own marks let him have it: every one of these holds. */
export function atTimes({ once = [], until = [], unless }: Times): Condition[] {
    const none: Condition[] = until.map(mark => ({ not: happened(mark) }));
    return [
        ...once.map(mark =>
            typeof mark === 'number' ? happened(mark) : { any: mark.map(happened) },
        ),
        ...(unless === undefined ? none : [{ any: [both(none), happened(unless)] }]),
    ];
}
/* told once he has been where they are, and the story is far enough: while it can be had, and after he has it */
function tellsWhen(giver: Giver, past: (step: Step['id']) => Condition): Condition {
    const { area, after, givenMark } = giver;
    const times = atTimes(giver);
    const isHis = givenMark === null ? [] : [happened(givenMark)];
    const conditions = [
        beenIn(area),
        ...(after === undefined ? [] : [past(after)]),
        ...(times.length === 0 ? [] : [{ any: [both(times), ...isHis] }]),
    ];
    const [only] = conditions;
    return only && conditions.length === 1 ? only : both(conditions);
}
const notYet = ({ givenMark }: Giver): Condition[] =>
    givenMark === null ? [] : [{ not: happened(givenMark) }];
/** For their mark on the Map: told of, and still to be had. */
export function givesByMarks(giver: Giver): {
    readonly told: Condition;
    readonly waits: Condition;
} {
    const told = tellsWhen(giver, isPastByMarks);
    return { told, waits: both([told, ...notYet(giver)]) };
}

/**
 * He stands in the shop and the keeper is there: what they sell may be read on their card. The mark that he has been
 * in the town can come later, or only once all that happens there is over.
 */
const standsAt = ({ place }: Pick<Keeper, 'place'>, times: Times = {}): Condition =>
    both([{ at: place }, ...atTimes(times)]);
const mayReadOf = (thing: number): Condition[] => [
    ...KEEPERS.filter(({ sells }) => sells.includes(thing)).map(k =>
        standsAt(k, KEEPER_TIMES.get(k.id)),
    ),
    ...GIVERS.filter(giver => giver.sells && giver.thing === thing).map(giver =>
        standsAt(giver, giver),
    ),
];

function inPresents(thing: number): Had[] {
    return PRESENTS.flatMap(({ area, place, presents }) => {
        const mine = presents.filter(([, holds]) => holds === thing);
        if (mine.length === 0) return [];
        const when = beenIn(area);
        const pins = mine.map(([present]) => ({
            when: both([when, canReach(area), { not: happened(openedMark(present)) }]),
            locationId: place,
            pinId: `present-${present}`,
        }));
        const says = mine.length === 1 ? 'in a present' : `in ${mine.length} presents`;
        return [
            {
                town: nameOfTown(area),
                says,
                when,
                presents: isShutForGood(area) ? [] : pins,
                people: [],
            },
        ];
    });
}
const nameOfTown = (area: string): string =>
    `${townOf(area)}${isShutForGood(area) ? ' (no way back)' : ''}`;
const inPart = (part: string | null): string => (part === null ? '' : ` (${part})`);
function sold(thing: number): Had[] {
    return KEEPERS.filter(({ sells }) => sells.includes(thing)).map(({ id, area, part, place }) => {
        const when = beenIn(area);
        const isThere = KEEPER_TIMES.get(id);
        const pin = {
            when: both([when, canReach(area), ...(isThere ? atTimes(isThere) : [])]),
            locationId: place,
            pinId: `shop-${id}`,
        };
        const people = isShutForGood(area) ? [] : [pin];
        return { town: nameOfTown(area), says: `sold${inPart(part)}`, when, presents: [], people };
    });
}
function given(thing: number): Had[] {
    return GIVERS.filter(giver => giver.thing === thing).map(giver => {
        const { id, area, part, place, sells } = giver;
        const when = tellsWhen(giver, isPast);
        const pin = {
            when: both([when, canReach(area), ...notYet(giver)]),
            locationId: place,
            pinId: `gives-${id}`,
        };
        const says = `${sells ? 'sold' : 'from somebody'}${inPart(part)}`;
        const people = isShutForGood(area) ? [] : [pin];
        return { town: nameOfTown(area), says, when, presents: [], people };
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
    /* and what would read the same twice is one row, told once either is */
    const said = new Map<string, { label: string; detail: string; whens: Condition[] }>();
    for (const { town, says, when } of rows.values()) {
        const detail = upper([...says].join(', '));
        const row = said.get(`${town} ${detail}`) ?? { label: town, detail, whens: [] };
        row.whens.push(when);
        said.set(`${town} ${detail}`, row);
    }
    return [...said.values()].map(({ whens, ...row }) => {
        const [only, ...more] = whens;
        return { ...row, revealWhen: only && more.length === 0 ? only : { any: whens } };
    });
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
/* each enemy is named once he has met it */
function leftBy(thing: number): Rows {
    return (LEFT_BY.get(thing) ?? []).map(number => {
        const boss = findBoss(number);
        return {
            label: 'Left by',
            detail: foeName(number),
            revealWhen: boss ? metBoss(boss) : isMet({ numbers: withDoubles([number]) }),
        };
    });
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
/* kept, as those of one name ask for each other's: each is looked for through the whole game */
const HAD = new Map<number, Had[]>();
function hadOf(thing: number): Had[] {
    const found = HAD.get(thing) ?? [...inPresents(thing), ...sold(thing), ...given(thing)];
    HAD.set(thing, found);
    return found;
}
const BY_NAME = new Map<string, number[]>();
for (const [thing, name] of THING_NAMES.entries())
    BY_NAME.set(name, [...(BY_NAME.get(name) ?? []), thing]);
const KIND = 'kind';
function entryOf(thing: number, note: Note): ReferenceEntry {
    const had = hadOf(thing);
    const rows = [...usedBy(note), ...rowsOf(had), ...leftBy(thing)];
    const pins = pinsOfThing(had);
    const notes = notesOf(thing);
    const named = NAMED.get(thing);
    /* some have one name between them: whoever is told of one has read it */
    const alike = BY_NAME.get(nameOf(thing)) ?? [];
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
            any: alike.flatMap(other => [
                { has: `thing_${other}` },
                ...new Set(hadOf(other).map(h => h.when)),
                ...mayReadOf(other),
            ]),
        },
    };
}

const KIND_IDS = Object.keys(KINDS).filter((id): id is Kind => id in KINDS);
export const THINGS: ReferenceSection = {
    id: 'things',
    title: 'Things',
    defaultOpen: false,
    intro: `What each does, and where it is had as far as you have been. ${HEALS_INTRO}`,
    filters: [{ id: KIND, label: 'Kind', choices: KIND_IDS.map(id => ({ id, label: KINDS[id] })) }],
    entries: [...THING_NOTES]
        .sort(([a], [b]) => a - b)
        .map(([thing, note]) => entryOf(thing, note)),
};
