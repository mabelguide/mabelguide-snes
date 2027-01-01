import {
    ActorNotesFileSchema,
    CollectibleEntrySchema,
    type ActorFacts,
    type AssetOutput,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { need } from '../console/need.js';
import {
    BET_FOE,
    fileOf,
    FOE,
    LATE_FOE,
    madeUpCartridge,
    MARKED_BATTLE,
    STORY_FOE,
} from './cartridge.fixtures.js';
import { isFought } from './flags.js';
import { finalFantasyViExtractor } from './extractor.js';

const file = fileOf(madeUpCartridge());
const built = (id: string): AssetOutput[] => finalFantasyViExtractor().buildAsset(id, [file]);
const notesOf = (id: string): unknown => {
    const [output] = built(id);
    return JSON.parse(output?.kind === 'notes' ? output.json : 'null');
};
const pictureOf = (part: string, id: string) => {
    const found = built(part).find(o => o.kind === 'image' && o.id === id);
    return need(found?.kind === 'image' ? found : null, `no picture ${id}`);
};

describe('the enemies', () => {
    const { actors } = ActorNotesFileSchema.parse(notesOf('foes'));
    const foe = (n: number): ActorFacts | undefined =>
        Object.entries(actors).find(([id]) => id.endsWith(`-${n}`))?.[1];

    it('FFVI-47: say what the cartridge does of each', () => {
        expect(foe(FOE)).toMatchObject({
            name: 'Mole, level 3',
            picture: `foe-${FOE}`,
            hp: 21,
            weakTo: ['Fire'],
            absorbs: ['Ice'],
            where: ['River Town', 'World Map, on forest'],
            drops: [
                { item: 'Tonic', itemId: 'item_232', chance: 7 / 8 },
                { item: 'Dirk', itemId: 'item_0', chance: 1 / 8 },
            ],
        });
        expect(foe(FOE)?.immuneTo).toBeUndefined();
        expect(foe(FOE)?.stats).toContainEqual({ label: 'Steal', value: 'Tonic, rarely Dirk' });
        expect(foe(6)?.name).toBe('Mole, level 8');
    });

    it('FFVI-48: are named once fought, by the save’s own mark or the story’s', () => {
        expect(foe(FOE)?.seenWhen).toEqual({
            any: [
                isFought(FOE),
                { bit: { set: 'met', index: MARKED_BATTLE >> 3, mask: 1 << (MARKED_BATTLE & 7) } },
            ],
        });
        /* nothing in the save tells whether this one was met: known while he fights it */
        expect(foe(7)?.seenWhen).toEqual({ any: [isFought(7)] });
        /* and one in no fight has no card */
        expect(Object.keys(actors)).toHaveLength(6);
        expect(foe(10)).toBeUndefined();
        const boss = foe(STORY_FOE);
        expect(boss?.filters).toEqual({ kind: ['boss'] });
        expect(boss?.tip).toBeTruthy();
        expect(JSON.stringify(boss?.seenWhen)).toContain('"set":"events"');
        expect(JSON.stringify(boss?.seenWhen)).not.toContain('"set":"met"');
    });

    it('FFVI-81: one brought in midway, or fought for a bet alone, has a card that says so', () => {
        const comes = (n: number) => foe(n)?.stats?.find(({ label }) => label === 'Comes in')?.value;
        expect(comes(LATE_FOE)).toBe('Midway through the fight with Unmet');
        expect(comes(BET_FOE)).toBe('For a bet at the Colosseum');
        expect(foe(LATE_FOE)?.seenWhen).toEqual({ any: [isFought(LATE_FOE)] });
        expect([FOE, 6, 7, STORY_FOE].map(comes)).toEqual([undefined, undefined, undefined, undefined]);
    });

    it('FFVI-49: are drawn from the cartridge, no wider than they are', () => {
        const picture = pictureOf('foes-0', `foe-${FOE}`);
        expect([picture.width, picture.height]).toEqual([16, 8]);
        expect([...picture.pixels.subarray(0, 4)]).toEqual([255, 0, 0, 255]);
        /* the second tile has nothing in it */
        expect(picture.pixels[8 * 4 + 3]).toBe(0);
    });

    it('FFVI-49: promise no picture of one that has none', () => {
        expect(foe(6)?.name).toBeTruthy();
        expect(foe(6)).not.toHaveProperty('picture');
        expect(
            built('foes-0')
                .filter(o => o.kind === 'image')
                .map(o => o.id),
        ).toEqual([`foe-${FOE}`]);
    });
});

describe('what the things in the bag do', () => {
    const Lists = z.record(z.array(CollectibleEntrySchema));
    const lists = Lists.parse(notesOf('lists'));
    const [thing] = lists.things ?? [];

    it('FFVI-50: is in the game’s own words, with its numbers', () => {
        expect(thing).toMatchObject({
            name: 'Dirk',
            reward: 'Power 26. Cuts through. Thrown too',
            icon: 'sign-d8',
        });
        expect(lists.things?.find(t => t.id === 'item_90')?.reward).toBe(
            'Defense 16, against magic 10.',
        );
        expect(lists.spells?.[0]).toMatchObject({ name: 'Fire', reward: '4 MP. Burns' });
    });

    it('FFVI-50: tells what an esper teaches, how fast, and what it gives at a level', () => {
        expect(lists.espers?.[0]?.reward).toBe(
            'Teaches Fire ×10, Cure ×2. At each new level with it on: Strength 1.',
        );
    });

    it('FFVI-51: keeps no place in any list for what he hasn’t got', () => {
        expect(Object.keys(lists)).toEqual(['things', 'espers', 'spells']);
        for (const [list, entries] of Object.entries(lists)) {
            expect(entries.length, list).toBeGreaterThan(20);
            for (const entry of entries) {
                expect(entry.when, entry.id).toBeDefined();
                expect(entry.when, entry.id).toEqual(entry.collectedBy);
            }
        }
    });

    it('FFVI-49: draws faces, espers and the signs before the names', () => {
        const ids = built('icons').flatMap(o => (o.kind === 'image' ? [o.id] : []));
        expect(ids).toContain('face-0');
        expect(ids).toContain('sign-e7');
        const sign = pictureOf('icons', 'sign-d8');
        expect(sign.width).toBe(32);
        /* the knife's first line, four times as large, and nothing below it */
        expect([sign.pixels[3 * 32 * 4 + 3], sign.pixels[4 * 32 * 4 + 3]]).toEqual([255, 0]);
    });
});
