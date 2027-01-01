import fs from 'node:fs';
import {
    actorFilterEntryProblems,
    ActorNotesFileSchema,
    isValidAssetOutput,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { Cartridge, hirom } from '../console/rom.js';
import { BOSSES } from './bosses.js';
import { ROM as WHERE } from './addresses.js';
import { fileOf } from './cartridge.fixtures.js';
import { earthboundExtractor } from './extractor.js';
import { CAST_FIGURES } from './cast.js';
import { FIGHTS } from './fights.js';
import { FOE_AREAS } from './foe-areas.js';
import { FOE_NAMES } from './foe-names.js';
import { foeOutputs } from './foe-notes.js';
import { FOES_REFERENCE } from './foe-reference.js';
import { foeRecord, foesInFight, homesOf } from './foe-table.js';
import { FOES } from './foes.js';
import { US_BUILD } from './game-id.js';
import { Gazetteer } from './gazetteer.js';
import { WEARABLE } from './held.js';
import { WORN_PLACES } from './save.js';
import { ordersOf } from './scripts.js';
import { PSI, STRENGTHS } from './psi.js';
import { STEPS } from './steps.js';
import { THING_NAMES } from './things.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.EB_ROM;
/* some 380 rooms are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;
/* 39 bytes for each thing: 25 for its name, then what kind of thing it is */
const THINGS = 0xd55000;
const THING_BYTES = 39;
const NAME_BYTES = 25;
/* and as many for each enemy, its name after one byte */
const FOES_AT = 0xd59589;
const FOE_BYTES = 0x5e;
/* orders of a script */
const STARTS_FIGHT = 0x1f23;
const MAKES_MARK = 0x04;
/* kinds of one such row are what can be worn: where, in the four places' order */
const KIND_WORN = 1;

const read = (): Uint8Array => new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge')));
/** The game's letters are the usual ones, 48 further on. */
const lettersOf = (bytes: Uint8Array): string =>
    [...bytes.subarray(0, Math.max(0, bytes.indexOf(0)))]
        .map(c => String.fromCharCode(c - 0x30))
        .join('');

describe.runIf(ROM)('the real cartridge', () => {
    it('EB-06: is called what the core calls it, by its own header', () => {
        const file = Buffer.from(read());
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(US_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it('EB-31: things have the cartridge’s own names, by the same numbers', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (name: string): string => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        const named = THING_NAMES.map((_, i) =>
            plain(lettersOf(rom.part(THINGS + i * THING_BYTES, NAME_BYTES))),
        );
        expect(THING_NAMES.slice(1).map(plain)).toEqual(named.slice(1));
    });

    it('EB-30: what can be worn where is what the cartridge says', () => {
        const rom = new Cartridge(read(), hirom);
        const isWorn = (thing: number, place: (typeof WORN_PLACES)[number]): boolean =>
            WEARABLE[place].some(([from, to]) => thing >= from && thing <= to);
        for (let thing = 1; thing < THING_NAMES.length; thing++) {
            const kind = rom.byte(THINGS + thing * THING_BYTES + NAME_BYTES);
            const place = kind >> 4 === KIND_WORN ? WORN_PLACES[(kind >> 2) & 3] : undefined;
            expect(
                WORN_PLACES.filter(p => isWorn(thing, p)),
                `thing ${thing}`,
            ).toEqual(place === undefined ? [] : [place]);
        }
    });

    it('EB-50, EB-56: enemies have the cartridge’s own names, by the same numbers', () => {
        const rom = new Cartridge(read(), hirom);
        const plain = (name: string): string => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        /* where the player's own name goes the cartridge has a sign */
        const named = FOE_NAMES.map((_, i) =>
            lettersOf(rom.part(FOES_AT + i * FOE_BYTES + 1, NAME_BYTES)).replace('|', 'Ness'),
        );
        expect(FOE_NAMES.slice(1).map(plain)).toEqual(named.slice(1).map(plain));
        /* and the two that differ only in how loud they are */
        const loud = (name: string): string => name.replace(/[^!]/g, '');
        expect(FOE_NAMES.slice(1).map(loud)).toEqual(named.slice(1).map(loud));
        /* two under one card are as strong, but for the last of all, who changes */
        for (const { name, numbers } of FOES.filter(f => f.numbers.length > 1)) {
            const hps = new Set(numbers.map(n => foeRecord(rom, n).hp));
            if (hps.size > 1) expect(['Giygas', 'Heavily Armed Pokey'], name).toContain(name);
        }
    });

    it('EB-52: who stands and fights, and the mark of it, are as their own scripts have it', () => {
        const gazetteer = new Gazetteer(read());
        const { rom } = gazetteer.world;
        const found = new Map<number, { foes: Set<number>; marks: Set<number>; until: number }>();
        for (const { id, script, thereWhen } of gazetteer.floors.flatMap(f => f.people)) {
            if (script < 0xc50000 || script >= 0xf00000) continue;
            const foes = new Set<number>();
            const marks = new Set<number>();
            for (const { order, at } of ordersOf(rom, script)) {
                if (order === STARTS_FIGHT)
                    for (const foe of foesInFight(rom, rom.word(at))) foes.add(foe);
                if (order === MAKES_MARK) marks.add(rom.word(at));
            }
            if (foes.size > 0) found.set(id, { foes, marks, until: thereWhen?.mark ?? 0 });
        }
        for (const { person, foe, won } of FIGHTS) {
            const is = need(found.get(person), `${person} fights nobody`);
            expect([...is.foes], `${person}`).toContain(foe);
            expect(is.marks.has(won) || is.until === won, `${person}: mark ${won}`).toBe(true);
        }
        /* the officer a second time, one met at another place than his house, one who sends others, and a sailor */
        const listed = new Set(FIGHTS.map(f => f.person));
        expect([...found.keys()].filter(id => !listed.has(id)).sort()).toEqual([1065, 254, 439, 71]);
    });

    /* what the bosses' advice may claim of PSI, and the byte of the enemy's record each is held to */
    const CLAIMS: ReadonlyArray<readonly [says: RegExp, which: readonly number[], is: readonly number[]]> = [
        [/PSI Fire (?:and PSI Freeze )?do(?:es)? all/, [0], [0]],
        [/PSI Freeze do all/, [1], [0]],
        [/PSI Fire does next to nothing/, [0], [3]],
        [/ice (?:only a )?little|ice not much/i, [1], [2, 3]],
        [/Ice does next to nothing/, [1], [3]],
        [/PSI does little/, [0, 1], [2]],
        [/[Ff]lashes nearly always/, [2], [0]],
        [/Paralysis and flashes nearly always/, [2, 3], [0]],
        [/paralysis works half the time/, [3], [1]],
        [/[Pp]aralysis and hypnosis work half the time/, [3, 4], [1]],
        [/Paralysis and hypnosis seldom/, [3, 4], [2, 3]],
        [/Paralysis works one time in ten/, [3], [2]],
        [/\bparalysis nearly always/, [3], [0]],
    ];
    it('EB-57: what a boss’s advice says of PSI is what the cartridge has', () => {
        const rom = new Cartridge(read(), hirom);
        const held = new Set<RegExp>();
        for (const { numbers, how } of BOSSES) {
            const { resists, startsWith } = foeRecord(rom, numbers[0]);
            for (const [says, which, is] of CLAIMS) {
                if (!says.test(how)) continue;
                held.add(says);
                for (const i of which) expect(is, how).toContain(resists[i]);
            }
            /* a shield that PSI breaks on, and one that throws blows back */
            if (/PSI (?:does nothing|comes back)/.test(how)) expect([1, 2], how).toContain(startsWith);
            if (/^Half of each blow/.test(how)) expect(startsWith, how).toBe(4);
        }
        expect(held.size).toBeGreaterThan(9);
    });

    it('EB-63: who learns which PSI, and at which level, is the cartridge’s', () => {
        const rom = new Cartridge(read(), hirom);
        const PSI_KINDS = 52;
        const levels = (who: 1 | 2 | 4): string[] =>
            Array.from({ length: PSI_KINDS }, (_, i) => {
                const at = WHERE.psi + (i + 1) * 15;
                const level = rom.byte(at + { 1: 6, 2: 7, 4: 8 }[who]);
                return level === 0 ? '' : `${rom.byte(at)} ${STRENGTHS[rom.byte(at + 1) - 1]} ${level}`;
            })
                /* the one Poo learns by level to go about with is Ness's too: how is told apart */
                .filter(line => line !== '' && !line.startsWith('17 '));
        for (const who of [1, 2, 4] as const) {
            const ours = PSI.flatMap(({ number, learnt }) =>
                (learnt[who] ?? []).map(([strength, level]) => `${number} ${strength} ${level}`),
            );
            expect(ours.sort(), `${who}`).toEqual(levels(who).sort());
        }
    });

    it('EB-62: everybody who has a picture stands somewhere in the game with it, by the game’s name', () => {
        const { rom } = new Gazetteer(read()).world;
        /* some are with him, in a scene, or the prince himself: nobody stands for them */
        const PEOPLE_COUNT = 1584;
        const figures = Array.from({ length: PEOPLE_COUNT }, (_, i) =>
            rom.word(WHERE.people + i * 17 + 1),
        );
        expect(CAST_FIGURES.filter(figure => !figures.includes(figure))).toEqual([]);
        /* whom a step is done with wears the figure this page gives them */
        const AT: ReadonlyArray<readonly [person: number, figure: number]> = [
            [86, 154],
            [221, 176],
            [376, 159],
        ];
        for (const [person, figure] of AT) expect(figures[person], `${person}`).toBe(figure);
    });

    it('EB-57, EB-59: every enemy has a card the app takes, with its picture but for who is never drawn', () => {
        const gazetteer = new Gazetteer(read());
        const outputs = foeOutputs(gazetteer);
        for (const output of outputs) expect(isValidAssetOutput(output), output.id).toBe(true);
        const notes = need(
            outputs.find(o => o.kind === 'notes'),
            'no cards',
        );
        const { actors } = ActorNotesFileSchema.parse(
            JSON.parse(notes.kind === 'notes' ? notes.json : ''),
        );
        expect(Object.keys(actors)).toHaveLength(FOES.length + 1);
        expect(actorFilterEntryProblems(FOES_REFERENCE.filters, { actors })).toEqual([]);
        const unseen = Object.values(actors).filter(a => a.picture === undefined);
        expect(unseen.map(a => a.name)).toEqual(['Magic Butterfly']);
        const pictures = outputs.flatMap(o => (o.kind === 'image' ? [o] : []));
        for (const { id, pixels } of pictures) {
            const painted = pixels.filter((value, i) => i % 4 === 3 && value !== 0).length;
            expect(painted, id).toBeGreaterThan(80);
        }
        /* each that walks about is listed by a place */
        const homes = homesOf(gazetteer);
        expect(homes.length).toBeGreaterThan(150);
        const unlisted = homes.filter(h => !FOE_AREAS.has(h.area)).map(h => h.area);
        expect([...new Set(unlisted)]).toEqual([]);
        for (const { foe } of homes) {
            const key = FOES.find(f => f.numbers.includes(foe))?.key ?? 'magic_butterfly';
            expect(actors[key]?.filters?.area, `${foe}`).toBeDefined();
        }
    });

    it(
        'EB-01, EB-07, EB-10, EB-14: every place is built, each door leads on, and each step has its pin',
        () => {
            const file = fileOf(read());
            const extractor = earthboundExtractor();
            const { assets } = extractor.listAssets([file], 'folder');
            expect(assets.length).toBeGreaterThan(140);
            const pins = new Map<string, MapLandmark[]>();
            const floors: string[] = [];
            for (const { id } of assets.filter(a => a.id.startsWith('place-')))
                for (const output of extractor.buildAsset(id, [file])) {
                    expect(isValidAssetOutput(output), id).toBe(true);
                    if (output.kind !== 'location') continue;
                    const layers = output.location.map?.layers ?? [];
                    pins.set(id, layers.flatMap(l => l.landmarks));
                    floors.push(...layers.map(l => l.name));
                }
            /* a number of ours is left only where rooms in a row or a maze have nothing to tell them apart */
            const numbered = floors.flatMap(name => /^(.*) \d+$/.exec(name)?.[1] ?? []);
            expect([...new Set(numbered)].sort()).toEqual([
                'A Memory',
                'A Scene of the Story',
                'Fourside, Monotoli Building',
                'Monkey Caves',
                'Pyramid',
                'Stonehenge Base',
            ]);
            const all = [...pins.values()].flat();
            const opened = all.flatMap(p => p.opensPlace ?? []);
            expect(opened.length).toBeGreaterThan(300);
            expect(opened.filter(id => !pins.has(id))).toEqual([]);
            const heard = all.filter(p => p.id.startsWith('sanctuary-'));
            expect(heard.map(p => p.id).sort()).toHaveLength(8);
            for (const { id, place, pin } of STEPS) {
                const there = need(pins.get(place), `${id}: no ${place}`);
                if (pin !== undefined) expect(there.map(p => p.id), id).toContain(pin);
            }
        },
        ALL_MS,
    );
});
