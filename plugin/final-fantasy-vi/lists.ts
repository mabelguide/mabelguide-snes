import type {
    AssetOutput,
    CatalogueCounter,
    CollectibleEntry,
    CollectibleSet,
} from '@mabelguide/sdk';
import { ROM } from './addresses.js';
import { isWorn, knowsSpell } from './flags.js';
import { KINDS, signOf, signPictureId } from './kinds.js';
import { ESPER_NAMES, ITEM_NAMES, SPELL_NAMES } from './names.js';
import { esperPictureId } from './pictures.js';
import type { Rom } from './rom.js';
import { pageText } from './text.js';

/*
 * What Items can say of the things in it, from the player's cartridge: what each does, what an esper
 * teaches, what a spell costs. The words of the game's own pages stay on the player's PC.
 */

const ASSET = 'lists';
const FILE = `notes/${ASSET}.json`;

export const LIST_COUNTERS: readonly CatalogueCounter[] = [
    { id: 'thingsHeld', label: 'What your things do' },
    { id: 'espersHeld', label: 'Espers and what they teach' },
    { id: 'spellsKnown', label: 'Spells learned' },
];

export const LISTS: readonly CollectibleSet[] = [
    {
        id: 'espers-held',
        title: 'Espers and what they teach',
        noun: 'esper',
        counter: 'espersHeld',
        localSource: { file: FILE, key: 'espers' },
    },
    {
        id: 'spells-known',
        title: 'Spells learned',
        noun: 'spell',
        counter: 'spellsKnown',
        localSource: { file: FILE, key: 'spells' },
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

const THING_BYTES = 30;
const [POWER, SECOND] = [20, 21];
const WEARABLE = new Set(['shields', 'helmets', 'armor']);

function thingsOf(rom: Rom): CollectibleEntry[] {
    return KINDS.flatMap(({ id: kind, title, things }) =>
        things.map((item): CollectibleEntry => {
            const at = ROM.things + item * THING_BYTES;
            const power = rom.byte(at + POWER);
            const facts = [
                ...(kind === 'weapons' && power > 0 ? [`Power ${power}.`] : []),
                ...(WEARABLE.has(kind)
                    ? [`Defense ${power}, against magic ${rom.byte(at + SECOND)}.`]
                    : []),
                pageText(rom, ROM.thingWords, item),
            ];
            const reward = facts.filter(Boolean).join(' ');
            const isHis = { any: [{ has: `item_${item}` }, isWorn(item)] };
            const sign = signOf(item);
            return {
                id: `item_${item}`,
                name: ITEM_NAMES[item] ?? `Item ${item}`,
                locationName: title,
                collectedBy: isHis,
                when: isHis,
                ...(reward === '' ? {} : { reward }),
                ...(sign === null ? {} : { icon: signPictureId(sign) }),
            };
        }),
    );
}

const ESPER_BYTES = 11;
const TEACHES = 5;
const NONE = 0xff;
/* the words before it say so already */
const AT_A_LEVEL = / at next level up$/;

function espersOf(rom: Rom): CollectibleEntry[] {
    return ESPER_NAMES.map((name, esper) => {
        const at = ROM.esperSpells + esper * ESPER_BYTES;
        const teaches = Array.from({ length: TEACHES }, (_, i) => {
            const spell = SPELL_NAMES[rom.byte(at + i * 2 + 1)];
            return spell === undefined ? [] : [`${spell} ×${rom.byte(at + i * 2)}`];
        }).flat();
        const bonus = rom.byte(at + TEACHES * 2);
        return {
            id: `esper_${esper}`,
            name,
            collectedBy: { has: `esper_${esper}` },
            when: { has: `esper_${esper}` },
            icon: esperPictureId(esper),
            reward: [
                `Teaches ${teaches.join(', ')}.`,
                ...(bonus === NONE
                    ? []
                    : [
                          `At each new level with it on: ${pageText(rom, ROM.bonusWords, bonus).replace(AT_A_LEVEL, '')}.`,
                      ]),
            ].join(' '),
        };
    });
}

const SPELL_BYTES = 14;
const SPELL_COST = 5;
/* as the list runs: those that harm, those that change something, those that heal */
const SPELL_KINDS = [
    { upTo: 24, title: 'Attack' },
    { upTo: 45, title: 'Effect' },
    { upTo: SPELL_NAMES.length, title: 'Healing' },
] as const;

function spellsOf(rom: Rom): CollectibleEntry[] {
    return SPELL_NAMES.map((name, spell) => ({
        id: `spell_${spell}`,
        name,
        locationName: SPELL_KINDS.find(({ upTo }) => spell < upTo)?.title ?? 'Attack',
        collectedBy: knowsSpell(spell),
        when: knowsSpell(spell),
        reward: `${rom.byte(ROM.spells + spell * SPELL_BYTES + SPELL_COST)} MP. ${pageText(rom, ROM.spellWords, spell)}`,
    }));
}

export const listsOf = (rom: Rom): AssetOutput => ({
    kind: 'notes',
    id: ASSET,
    json: JSON.stringify({ things: thingsOf(rom), espers: espersOf(rom), spells: spellsOf(rom) }),
});
