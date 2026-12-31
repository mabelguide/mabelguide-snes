import type {
    AssetOutput,
    CatalogueCounter,
    CollectibleEntry,
    CollectibleSet,
    Condition,
} from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { memberCounter, MEMBERS, withHim, WORN } from './members.js';
import { MOVES_OF, type Move } from './moves.js';
import { lineAt } from './text.js';
import { KINDS, thingId, THINGS } from './things.js';

/*
 * What Items can say of the things and moves in it, from the player's cartridge: numbers, FP, and the
 * game's own line for each. None of it is in this repo.
 */

export const LISTS_ASSET = 'lists';
const FILE = `notes/${LISTS_ASSET}.json`;

export const LIST_COUNTERS: readonly CatalogueCounter[] = [
    { id: 'thingsHeld', label: 'What your things do' },
    { id: 'movesKnown', label: 'Special moves learned' },
];
export const LISTS: readonly CollectibleSet[] = [
    {
        id: 'moves-known',
        title: 'Special moves learned',
        noun: 'move',
        counter: 'movesKnown',
        localSource: { file: FILE, key: 'moves' },
    },
    {
        id: 'things-held',
        title: 'What your things do',
        noun: 'thing',
        counter: 'thingsHeld',
        localSource: { file: FILE, key: 'things' },
        /* only what he has is in it */
        namesSafe: true,
    },
];

const THING_BYTES = 18;
const VALUES = [
    { at: 10, label: 'Attack' },
    { at: 11, label: 'defense' },
    { at: 12, label: 'magic attack' },
    { at: 13, label: 'magic defense' },
    { at: 9, label: 'speed' },
] as const;
const WEARERS = 2;
const EVERYBODY = 0x1f;

const signed = (byte: number): number => (byte > 0x7f ? byte - 0x100 : byte);
const plus = (value: number): string => (value > 0 ? `+${value}` : `−${-value}`);
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** What it adds to whoever wears it, and who can. */
function wornFacts(rom: Cartridge, thing: number): string[] {
    const at = ROM.thingFacts + thing * THING_BYTES;
    const values = VALUES.flatMap(({ at: place, label }) => {
        const value = signed(rom.byte(at + place));
        return value === 0 ? [] : [`${label} ${plus(value)}`];
    });
    const wearers = rom.byte(at + WEARERS) & EVERYBODY;
    const names = MEMBERS.filter((_, who) => (wearers >> who) & 1);
    return [
        ...(values.length > 0 ? [`${capital(values.join(', '))}.`] : []),
        /* the names of those who may never join are told by nobody */
        ...(names.length === 1 && names[0] === MEMBERS[0] ? [`For ${MEMBERS[0]} only.`] : []),
    ];
}

const isWorn = (thing: number): Condition[] =>
    MEMBERS.flatMap((_, who) =>
        WORN.map(key => ({ counter: memberCounter(who, key), gte: thing, lte: thing })),
    );

const thingsOf = (rom: Cartridge): CollectibleEntry[] =>
    KINDS.flatMap(({ id: kind, title }) =>
        THINGS[kind].map(([number, name]): CollectibleEntry => {
            const canWear = kind !== 'used' && kind !== 'kept';
            const has = { has: thingId(number) };
            /* what is worn isn't in the bag */
            const isHis = canWear ? { any: [has, ...isWorn(number)] } : has;
            const reward = [
                ...(canWear ? wornFacts(rom, number) : []),
                lineAt(rom, ROM.thingLines, number),
            ]
                .filter(Boolean)
                .join(' ');
            return {
                id: thingId(number),
                name,
                locationName: title,
                collectedBy: isHis,
                when: isHis,
                ...(reward === '' ? {} : { reward }),
            };
        }),
    );

const SPELL_BYTES = 12;
const SPELL_FP = 2;

const knows = (who: number, { level }: Move): Condition => ({
    all: [
        { counter: withHim(who), gte: 1 },
        ...(level === undefined ? [] : [{ counter: memberCounter(who, 'level'), gte: level }]),
    ],
});

const movesOf = (rom: Cartridge): CollectibleEntry[] =>
    MOVES_OF.flatMap((moves, who) =>
        moves.map((move): CollectibleEntry => ({
            id: `move_${move.number}`,
            name: move.name,
            locationName: MEMBERS[who] ?? 'Anybody',
            collectedBy: knows(who, move),
            when: knows(who, move),
            reward: `${rom.byte(ROM.spells + move.number * SPELL_BYTES + SPELL_FP)} FP. ${lineAt(rom, ROM.spellLines, move.number)}`,
        })),
    );

export const listsOf = (rom: Cartridge): AssetOutput => ({
    kind: 'notes',
    id: LISTS_ASSET,
    json: JSON.stringify({ things: thingsOf(rom), moves: movesOf(rom) }),
});
