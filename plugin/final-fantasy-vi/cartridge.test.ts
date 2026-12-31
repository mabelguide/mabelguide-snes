import fs from 'node:fs';
import {
    ActorNotesFileSchema,
    createEvaluationContext,
    evaluate,
    isValidAssetOutput,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf } from './cartridge.fixtures.js';
import { finalFantasyViExtractor } from './extractor.js';
import { US_BUILD } from './game-id.js';
import { wearable } from './held.js';
import { GUESTS, ITEM_NAMES, PEOPLE } from './names.js';
import { pack } from './pack.js';
import { Rom } from './rom.js';
import { SIDES } from './side-quests.js';
import { moments, stateWith } from './story.fixtures.js';
import { pageLetters } from './text.js';
import { chestsOf, doorsOf } from './things.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.FF6_ROM;
/* some 540 rooms are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;
/* six letters for each who can be in the party */
const PEOPLE_NAMES = 0xc478c0;
/* 22 bytes for each: from the 16th, what they come in */
const PEOPLE_START = 0xed7ca0;

describe.runIf(ROM)('the real cartridge', () => {
    it('FFVI-54: is called what the core calls it, by its own header', () => {
        const file = fs.readFileSync(need(ROM, 'no cartridge'));
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('FFVI-55: guests, and who joins, have the cartridge’s names, by the same numbers', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const named = (who: number): string => pageLetters(rom, PEOPLE_NAMES + who * 6, 6);
        const guests = [...GUESTS].filter(([, { name }]) => name !== 'Ghost');
        expect(guests.length).toBeGreaterThan(10);
        for (const [who, { name }] of guests) expect(named(who)).toBe(name.toUpperCase());
        expect(PEOPLE.map((_, who) => named(who))).toEqual(PEOPLE.map(p => p.toUpperCase()));
    });

    it('FFVI-60: those whose gear the menu won’t change have names for all they come in', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const PLACES = ['hand', 'otherHand', 'head', 'body', 'relic', 'relic2'] as const;
        const NOTHING = 0xff;
        const fixed = [PEOPLE.indexOf('Umaro'), ...GUESTS.keys()];
        const worn = fixed.flatMap(who =>
            PLACES.map((place, n) => ({
                who,
                place,
                item: rom.byte(PEOPLE_START + who * 22 + 15 + n),
            })).filter(({ item }) => item !== NOTHING),
        );
        expect(worn.length).toBeGreaterThan(30);
        for (const { who, place, item } of worn)
            expect(wearable(who, place)[String(item)], `${who} ${place}`).toBe(ITEM_NAMES[item]);
    });

    it('FFVI-44, FFVI-58: what shuts a friend, an errand and the clock is in the cartridge', () => {
        const file = fs.readFileSync(need(ROM, 'no cartridge'));
        const rom = new Rom(new Uint8Array(file));
        /* one script alone sets the mark: it takes him from those who can be chosen and who joined */
        const orders = Buffer.from([0xd5, 0xf3, 0xd5, 0xe3, 0xd0, 0xa3]);
        const at = file.indexOf(orders);
        expect(at).toBeGreaterThan(0);
        expect(file.indexOf(orders, at + 1)).toBe(-1);
        /* the house with the sick is reached from the first world alone */
        const from = [0, 1].map(world => doorsOf(rom, world).some(d => d.to === 157));
        expect(from).toEqual([true, false]);
        const clock = chestsOf(rom, 225).find(c => c.bit === 73);
        expect(clock?.holds).toBe('Chain Saw');
    });

    it(
        'FFVI-01, FFVI-05, FFVI-10, FFVI-11: every map builds, and every way in leads to one that is drawn',
        () => {
            const file = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
            const extractor = finalFantasyViExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            const drawn = new Set(assets.flatMap(a => a.locations ?? []));
            const built = new Set<string>();
            const pins: MapLandmark[] = [];
            const pictures = new Set<string>();
            const notes = new Map<string, unknown>();
            for (const { id } of assets)
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), `${id}: ${output.kind}`).toBe(true);
                    if (output.kind === 'image') pictures.add(output.id);
                    if (output.kind === 'notes') notes.set(output.id, JSON.parse(output.json));
                    if (output.kind !== 'location') continue;
                    built.add(output.id);
                    pins.push(...(output.location.map?.layers[0]?.landmarks ?? []));
                }
            expect(built).toEqual(drawn);
            const opened = pins.flatMap(p => (p.opensPlace === undefined ? [] : [p.opensPlace]));
            expect(opened.length).toBeGreaterThan(0);
            expect(opened.filter(id => !drawn.has(id))).toEqual([]);
            expect(pins.some(p => p.category === 'chests')).toBe(true);

            /* FFVI-40, FFVI-44: where a step or an errand sends him is drawn, and its pin is there */
            const marked = new Map(pins.map(p => [p.id, p]));
            for (const { step, marks } of moments()) {
                expect(drawn.has(step.place), step.id).toBe(true);
                if (step.pin === undefined) continue;
                const pin = need(marked.get(step.pin), `${step.id}: no ${step.pin}`);
                const state = stateWith({ marks });
                const isHidden =
                    pin.hiddenWhen !== undefined &&
                    evaluate(pin.hiddenWhen, state, createEvaluationContext(pack.catalogue, state));
                expect(isHidden, step.id).not.toBe('met');
            }
            expect(SIDES.filter(s => s.pin !== undefined && !marked.has(s.pin))).toEqual([]);

            /* FFVI-49, FFVI-55: every face and esper that Items draws is built */
            const icons = pack.catalogue.items.flatMap(i => i.icon ?? []);
            expect(icons.length).toBeGreaterThan(PEOPLE.length + GUESTS.size);
            expect(icons.filter(id => !pictures.has(id))).toEqual([]);

            /* FFVI-47, FFVI-49: every enemy it lists has a picture, but the one that is scenery */
            const { actors } = ActorNotesFileSchema.parse(notes.get('enemies'));
            expect(Object.keys(actors).length).toBeGreaterThan(300);
            const promised = Object.values(actors).flatMap(a => a.picture ?? []);
            expect(promised).toHaveLength(Object.keys(actors).length - 1);
            expect(promised.filter(id => !pictures.has(id))).toEqual([]);
        },
        ALL_MS,
    );
});
