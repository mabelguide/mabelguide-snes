import { evaluate } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { GAZETTEER } from './gazetteer.js';
import { reachedWhen } from './reached.js';
import { STEPS } from './steps.js';
import { after, NONE, stateWith, type Marks } from './story.fixtures.js';

const PLACES = GAZETTEER.map(({ id }) => id);
const reachedAt = (marks: Marks): string[] =>
    PLACES.filter(place => {
        const when = reachedWhen(place);
        return when !== undefined && evaluate(when, stateWith(marks)) === 'met';
    });

/* what each step adds by its own mark alone; a step that isn't here adds nothing */
const ADDS: Readonly<Record<string, readonly string[]>> = {
    'step-home': ['potos'],
    /* the way into the witch's castle is what ends it */
    'step-forest': ['witchs-castle'],
    'step-falls': ['underground-cave'],
    'step-ruins': ['pandora-ruins'],
    'step-rope': ['gaias-navel'],
    'step-return': ['water-palace'],
    'step-west': ['upper-land'],
    'step-stove': ['snow-town'],
    'step-halls': ['northtown-ruins'],
    'step-news': ['northtown'],
    'step-thanks': ['matango'],
    /* the same mark was moved in Southtown before */
    'step-gold': ['southtown', 'gold-city'],
    'step-tasnica': ['tasnica'],
    'step-sage': ['sages-cave'],
    'step-tree': ['tree-palace'],
    'step-city': ['lost-continent'],
    'step-clouds': ['pure-land'],
};

/* each mark asked about, where it starts to count, and what it then tells: nothing one short of it */
const TELLS: readonly (readonly [mark: number, least: number, places: readonly string[]])[] = [
    [0x04, 1, ['gaias-navel']],
    [0x04, 2, ['gaias-navel', 'haunted-forest']],
    [0x0c, 1, ['below-the-falls']],
    [0x10, 5, ['potos']],
    [0x12, 11, ['water-palace']],
    [0x17, 1, ['witchs-castle']],
    [0x1a, 1, ['pandora-ruins']],
    [0x1c, 1, ['underground-palace']],
    [0x1d, 1, ['underground-palace']],
    [0x1e, 2, ['water-palace']],
    [0x20, 4, ['upper-land']],
    [0x22, 1, ['sprite-village']],
    [0x24, 10, ['matango']],
    [0x27, 1, ['snow-town']],
    [0x29, 1, ['turtle-island']],
    [0x29, 2, ['kakkara', 'turtle-island']],
    [0x2b, 1, ['fire-palace']],
    [0x2d, 1, ['northtown-ruins']],
    [0x30, 1, ['southtown']],
    [0x30, 3, ['gold-city', 'southtown']],
    [0x32, 2, ['northtown-ruins']],
    [0x32, 3, ['northtown', 'northtown-ruins']],
    [0x36, 2, ['desert']],
    [0x38, 1, ['dark-palace']],
    [0x3c, 1, ['tasnica']],
    [0x3f, 1, ['sages-cave']],
    [0x40, 1, ['lost-continent']],
    [0x41, 1, ['tree-palace']],
    [0x45, 2, ['tree-palace']],
    [0x46, 1, ['pure-land']],
    [0x4e, 1, ['mana-fortress']],
    [0x56, 1, ['ice-castle']],
    [0x59, 1, ['water-palace']],
    [0x5c, 1, ['dwarf-village']],
    [0x5f, 1, ['haunted-forest']],
    [0x60, 1, ['dwarf-village']],
    [0xa9, 1, ['underground-cave']],
    [0xaa, 1, ['snow-town']],
    [0xab, 1, ['wind-palace']],
    [0xac, 1, ['gold-tower']],
    [0xae, 1, ['moon-palace']],
    [0xb1, 1, ['dwarf-village']],
    [0xd3, 1, ['pandora-castle']],
    [0xd4, 1, ['pandora-castle']],
    [0xd5, 1, ['pandora-castle']],
    [0xd6, 1, ['pandora-castle']],
    [0xd7, 1, ['gaias-navel']],
    [0xdd, 1, ['empire-castle']],
];

describe('where they have been, by the save alone', () => {
    it('MANA-79: the whole list after each step, and nothing before the first', () => {
        expect(reachedAt(NONE)).toEqual([]);
        expect(Object.keys(ADDS).filter(id => !STEPS.some(step => step.id === id))).toEqual([]);
        let marks = NONE;
        const due = new Set<string>();
        for (const step of STEPS) {
            marks = after(marks, step);
            for (const place of ADDS[step.id] ?? []) due.add(place);
            expect(new Set(reachedAt(marks)), step.id).toEqual(due);
        }
    });

    it('MANA-79: each mark tells of its own place from the value written here, and no mark of another', () => {
        const told = new Map<string, readonly string[]>();
        for (let mark = 0; mark < 0xf0; mark++)
            for (let value = 1, last = ''; value < 16; value++) {
                const places = reachedAt(new Map([[mark, value]]));
                if (places.join() !== last && places.length > 0)
                    told.set(`${mark.toString(16)} ${value}`, places);
                last = places.join();
            }
        expect([...told.keys()].sort()).toEqual(
            TELLS.map(([mark, least]) => `${mark.toString(16)} ${least}`).sort(),
        );
        for (const [mark, least, places] of TELLS)
            expect(new Set(told.get(`${mark.toString(16)} ${least}`))).toEqual(new Set(places));
    });

    it('MANA-79: what nothing in the save tells of stays as this device saw it', () => {
        expect(PLACES.filter(place => !reachedWhen(place))).toEqual([
            'potos-field',
            'nekos',
            'crossroads',
            'pandora',
            'pandora-field',
            'kippo',
            'iron-ship',
            'moogle-village',
            'matango-cave',
            'sandship',
            'sea-of-stars',
            'frosty-forest',
            'todo',
            'north-house',
            'sewers',
            'lighthouse',
            'mandala',
            'mountain-road',
        ]);
    });
});
