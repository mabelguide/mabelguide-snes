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
import { Gazetteer } from './gazetteer.js';
import { Rom } from './rom.js';
import { roomId } from './places.js';
import { paintRoom } from './room-map.js';
import { Scripts, standsAtFirst, type Cause } from './scripts.fixtures.js';
import { KINDS } from './kinds.js';
import { BOSSES } from './story-pins.js';
import { STEPS, type Spot } from './steps.js';
import { SIDES } from './side-quests.js';
import { moments, stateWith } from './story.fixtures.js';
import { pageLetters } from './text.js';
import { foeCards, readFoe } from './foes.js';
import { ITEM_GUIDE } from './item-guide.js';
import { LEVEL_STEPS } from './levels.js';
import { pinsOf } from './room-pins.js';
import { roomAt } from './rooms.js';
import { ADDS, BETS, CHESTS, DEFENSE, IN_CHESTS, ON_FOES, POWER, STOCKS } from './thing-numbers.js';
import { MAPS, ROM as ROM_AT } from './addresses.js';
import { FOE_KEYS } from './foe-names.js';
import { chestsOf, doorsOf, peopleOf, shopsOf, triggersOf } from './things.js';
import { chestsByRoom, SET_IN, visitedWhen } from './visited.js';

/* Every map from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.FF6_ROM;
/* some 540 rooms are drawn: no time budget is under test */
const ALL_MS = 300_000;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0xffc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0xffdb;
const CHECKSUM_AT = 0xffde;
/* in the air the mark comes first, and the last fight of all has none (README, Limitations) */
const LATE: readonly string[] = ['step-fly-up Ultros and Chupon', 'step-top Kefka'];
/* six letters for each who can be in the party */
const PEOPLE_NAMES = 0xc478c0;
/* 22 bytes for each: from the 16th, what they come in */
const PEOPLE_START = 0xed7ca0;
/* 30 bytes for each thing; what is fought for each thing bet, and won; the steps of the levels */
const THINGS = 0xd85000;
const COLOSSEUM = 0xdfb600;
const LEVELS = 0xed8220;
const NO_THING = 0xff;
/* from here on the marks say who stands where */
const WHO_STANDS = 0x300;
/* what the game's own code writes too, so no script alone says when: who is in the party, which button is held, the Veldt,
 * the airship, who ever joined */
const ENGINE_SETS = [
    [0x180, 0x187],
    [0x1a0, 0x1bf],
    [0x1c8, 0x1cf],
    [0x1e8, 0x1ff],
    [0x248, 0x24f],
    [0x2b8, 0x2cf],
    [0x2f0, 0x2ff],
] as const;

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

    it('FFVI-76: the numbers of things, shops, bets and levels are the cartridge’s own', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const gazetteer = new Gazetteer(rom);
        const stocks = [...gazetteer.maps].flatMap(([map, { rooms, places }]) =>
            shopsOf(rom, map).map(({ x, y, number, kind, marks, sells }) => {
                const room = roomAt(rooms, x, y);
                const place = need(
                    places.find(p => p.room === room),
                    `shop ${number}`,
                );
                return [number, place.id, place.names[0], kind, marks, sells];
            }),
        );
        expect(STOCKS).toEqual(stocks);

        const thing = (item: number, at: number): number => rom.byte(THINGS + item * 30 + at);
        expect(POWER).toEqual(POWER.map((_, item) => thing(item, 20)));
        expect(DEFENSE).toEqual(
            DEFENSE.map((_, i) => [thing(POWER.length + i, 20), thing(POWER.length + i, 21)]),
        );
        /* three bits of each, and a fourth that takes it off */
        const by = (bits: number): number => (bits & 8 ? -1 : 1) * (bits & 7) || 0;
        const worn = KINDS.filter(({ id }) => !['tools', 'throws', 'items'].includes(id));
        const adds = worn
            .flatMap(({ things }) => things)
            .map(item => {
                const [one, two] = [thing(item, 16), thing(item, 17)];
                return [item, by(one & 15), by(one >> 4), by(two & 15), by(two >> 4)];
            });
        expect(ADDS).toEqual(adds.filter(([, ...all]) => all.some(n => n !== 0)));
        /* and a weapon or armor said to have nothing more to it has none of these either */
        const special = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 18, 22, 23, 24, 25];
        const plain = ITEM_GUIDE.flatMap(({ summary, item = '' }) =>
            summary?.endsWith('Nothing more to it.') ? [Number(item.slice('item_'.length))] : [],
        );
        expect(plain.length).toBeGreaterThan(30);
        expect(
            plain.filter(item => special.some(at => thing(item, at) !== 0) || thing(item, 27) >> 4),
        ).toEqual([]);

        const elixir = ITEM_NAMES.indexOf('Elixir');
        const bets = Array.from({ length: NO_THING }, (_, bet) => ({
            bet,
            wins: rom.byte(COLOSSEUM + bet * 4 + 2),
            isDark: rom.byte(COLOSSEUM + bet * 4 + 3) !== 0,
        })).filter(({ wins, isDark }) => wins !== elixir && wins !== NO_THING && !isDark);
        expect(BETS).toEqual(bets.map(({ bet, wins }) => [bet, wins]));
        expect(LEVEL_STEPS).toEqual(LEVEL_STEPS.map((_, i) => rom.word(LEVELS + i * 2) * 8));

        const carried = foeCards(rom, gazetteer).flatMap(({ facts: { drops = [], stats = [] } }) => [
            ...drops.map(({ item }) => item),
            ...(stats.find(({ label }) => label === 'Steal')?.value ?? '').split(/,? ?rarely |, /),
        ]);
        expect(ON_FOES.map(item => ITEM_NAMES[item])).toEqual(
            ITEM_NAMES.filter(name => carried.includes(name)),
        );
    });

    it('FFVI-74, FFVI-76: each shop and chest a thing opens is a mark on that map', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const gazetteer = new Gazetteer(rom);
        const marks = new Map(
            [...gazetteer.maps.values()].flatMap(file =>
                file.places.flatMap(place =>
                    pinsOf(rom, file, place).map(pin => [`${place.id} ${pin.id}`, { pin, place }] as const),
                ),
            ),
        );
        const opens = ITEM_GUIDE.flatMap(({ pins = [] }) => pins);
        expect(opens.length).toBeGreaterThan(400);
        expect(opens.filter(p => !marks.has(`${p.locationId} ${p.pinId}`))).toEqual([]);

        for (const [item, bit, id, name, , isHidden] of CHESTS) {
            const { pin, place } = need(marks.get(`${id} chest-${id.split('-')[1]}-${bit}`), id);
            expect([pin.holds, place.names[0], pin.label === 'Something hidden']).toEqual([
                ITEM_NAMES[item],
                name,
                isHidden,
            ]);
        }
        const inChests = new Set([...marks.values()].map(({ pin }) => pin.holds));
        expect(IN_CHESTS.map(item => ITEM_NAMES[item])).toEqual(
            ITEM_NAMES.filter(name => inChests.has(name)),
        );
        /* of what lies in a fixed place, nearly all of it can be shown there */
        const fixed = ITEM_GUIDE.filter(
            ({ where = '' }) => where.includes('shops') || where.includes('hests'),
        );
        expect(fixed.filter(({ pins }) => pins).length / fixed.length).toBeGreaterThan(0.9);
    });

    it('FFVI-55: guests, and who joins, have the cartridge’s names, by the same numbers', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const named = (who: number): string => pageLetters(rom, PEOPLE_NAMES + who * 6, 6);
        const guests = [...GUESTS].filter(([, { name }]) => name !== 'Ghost');
        expect(guests.length).toBeGreaterThan(10);
        for (const [who, { name }] of guests) expect(named(who)).toBe(name.toUpperCase());
        expect(PEOPLE.map((_, who) => named(who))).toEqual(PEOPLE.map(p => p.toUpperCase()));
    });

    it('FFVI-72: each enemy of a fight has the cartridge’s name, and nearly each a way to beat it', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const cards = foeCards(rom, new Gazetteer(rom));
        const found = cards.flatMap(({ key, numbers }) =>
            numbers.map(n => [n, { key, name: readFoe(rom, n).name }] as const),
        );
        expect(found.length).toBeGreaterThan(350);
        expect(new Map(found)).toEqual(FOE_KEYS);
        const told = cards.filter(({ facts }) => facts.tip !== undefined);
        expect(told.length / cards.length).toBeGreaterThan(0.95);
        const drawn = cards.filter(({ facts }) => facts.picture !== undefined);
        expect(drawn.length / cards.length).toBeGreaterThan(0.95);
    });

    it('FFVI-81: whoever can come into a fight has a card, but for a scene’s own stand-ins', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        /* all six places of each battle, filled or not as it begins: who stands in one is no one's choice here */
        const [BATTLE_BYTES, EMPTY] = [15, 0x1ff];
        const places = Array.from({ length: 576 * 6 }, (_, n) => {
            const [at, i] = [ROM_AT.battles + Math.floor(n / 6) * BATTLE_BYTES, n % 6];
            return rom.byte(at + 2 + i) | (((rom.byte(at + 14) >> i) & 1) << 8);
        });
        const betOn = Array.from({ length: NO_THING }, (_, bet) => rom.byte(COLOSSEUM + bet * 4));
        const all = new Set([...places, ...betOn].filter(foe => foe !== EMPTY));
        const noCard = [...all].filter(foe => !FOE_KEYS.has(foe));
        /* a scene’s own: the cartridge has no name to call them by, and a fight’s window shows none */
        const NAMELESS = [366, 368, 370, 371, 375, 376, 378, 379, 383];
        expect(noCard.sort((a, b) => a - b)).toEqual(NAMELESS);
        expect(NAMELESS.filter(foe => readFoe(rom, foe).name !== '')).toEqual([]);
        for (const late of [55, 64, 264, 303, 326, 328, 341]) expect(all.has(late), String(late)).toBe(true);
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

    it('FFVI-67: each Blitz is pressed as the cartridge wants it, and learnt at its level', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const [presses, levels, aMove] = [0xc47a40, 0xe6f498, 12];
        const NAMED = ['', 'A', '', 'X', 'Y', 'L', 'R', '↙', 'down', '↘', 'right', '↗', 'up', '↖', 'left'];
        const moves = pack.catalogue.reference.find(s => s.id === 'blitz-moves')?.entries ?? [];
        expect(moves).toHaveLength(8);
        moves.forEach(({ title, sequence, summary }, i) => {
            const wanted = [...rom.part(presses + i * aMove, aMove - 1)].filter(code => code > 0);
            expect(sequence, title).toEqual(wanted.map(code => NAMED[code]));
            expect(summary, title).toContain(`From level ${rom.byte(levels + i)}.`);
        });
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

    it('FFVI-02: scenery made of the tile the dark is filled with is drawn with its room', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const map = need(new Gazetteer(rom).maps.get(98), 'no mountain');
        const { room } = need(map.places[0], 'no room');
        const { width, pixels } = paintRoom(rom, map, room);
        /* five pieces of a ledge, one a step down from the next */
        const ledge = Array.from({ length: 5 }, (_, i) => [13 + 2 * i, 32 + i] as const);
        for (const [x, y] of ledge) {
            const at = ((y - room.top) * 16 + 8) * width + (x - room.left) * 16 + 8;
            expect(pixels[at * 4 + 3], `${x},${y}`).toBe(255);
        }
    });

    describe('by its own scripts', () => {
        const open = () => {
            const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
            const gazetteer = new Gazetteer(rom);
            return { rom, gazetteer, scripts: new Scripts(rom, gazetteer) };
        };
        const isAt = (place: string, [x, y]: Spot) => (cause: Cause) =>
            place.startsWith(`map-${cause.map}-`) && cause.x === x && cause.y === y;

        it('FFVI-40: every step has an end that something in play sets', () => {
            const { scripts } = open();
            const never = STEPS.filter(s => !s.over.some(mark => scripts.marking(mark).length > 0));
            expect(never.map(s => s.id)).toEqual(['step-top']);
        });

        it('FFVI-61: each step’s spot is where its mark is set, but for those where that comes later', () => {
            const { gazetteer, scripts } = open();
            const elsewhere = STEPS.flatMap(({ id, place, spot, over }) => {
                if (!spot) return [];
                const [, map] = place.split('-');
                const room = gazetteer.placeAt(Number(map), ...spot)?.room;
                expect(room && roomId(Number(map), room), id).toBe(place);
                const isSet = over.some(mark => scripts.marking(mark).some(isAt(place, spot)));
                return isSet ? [] : [id];
            });
            /* he speaks or steps there first, and the mark comes later; the last one has none */
            expect(elsewhere).toEqual([
                'step-ice',
                'step-stand',
                'step-castle-talk',
                'step-raft',
                'step-aria',
                'step-rafters',
                'step-sky',
                'step-top',
            ]);
        });

        it('FFVI-62: each fight is marked where a script begins it', () => {
            const { scripts } = open();
            const elsewhere = BOSSES.filter(
                ({ place, spot, foes }) =>
                    !foes.some(foe => scripts.fighting(foe).some(isAt(place, spot))),
            );
            /* the last one of all begins by an order of its own */
            expect(elsewhere.map(b => b.id)).toEqual(['boss-top-1']);
            expect(scripts.strayed).toHaveLength(2);
        });

        it('FFVI-62: each fight’s spot sets what ticks it, or clears who stood there from the start', () => {
            const { rom, scripts } = open();
            const fights = STEPS.flatMap(step => (step.fights ?? []).map(f => ({ step, ...f })));
            const late = fights.flatMap(({ step, name, place, spot, won, gone }) => {
                if (place === undefined || spot === undefined) return [];
                const isHere = isAt(place, spot);
                const cleared = gone ?? step.stillThere;
                if (cleared !== undefined)
                    expect(standsAtFirst(rom, cleared), name).toBe(step.id !== 'step-stand');
                const ticks =
                    cleared === undefined
                        ? (won === undefined ? step.over : [won]).some(mark =>
                              scripts.marking(mark).some(isHere),
                          )
                        : scripts.clearing(cleared).some(isHere);
                return ticks ? [] : [`${step.id} ${name}`];
            });
            expect(late).toEqual(LATE);
        });

        it('FFVI-62: a fight is drawn as somebody it is named for', () => {
            const { rom } = open();
            const named = STEPS.flatMap(s => s.fights ?? []).flatMap(({ name }) => name);
            const drawn = BOSSES.filter(b => b.drawnAs !== undefined && named.includes(b.label));
            expect(drawn.length).toBeGreaterThan(20);
            for (const { label, drawnAs = -1, foes } of drawn) {
                expect(foes).toContain(drawnAs);
                expect(label).toContain(readFoe(rom, drawnAs).name);
            }
        });

        it('FFVI-65: a page tells of a night or a flight once its script has shown it', () => {
            const { scripts } = open();
            /* his first words at the gate set one mark, and the night comes after it */
            expect(scripts.marking(0x006)).toEqual([{ by: 'person', map: 55, x: 28, y: 57 }]);
            /* the gate’s own mark is set in the cave, the flight’s outside the base */
            expect(new Set(scripts.marking(0x079).map(c => c.map))).toEqual(new Set([391]));
            expect(new Set(scripts.marking(0x07b).map(c => c.map))).toEqual(new Set([377]));
        });

        it(
            'FFVI-83: a room counts as visited only by what nothing outside it can set',
            () => {
                const { rom, gazetteer } = open();
                const scripts = new Scripts(rom, gazetteer).withTheRest(gazetteer);
                const roomOf = ({ map, x, y }: Cause): string | null => {
                    const rooms = gazetteer.maps.get(map)?.places ?? [];
                    /* coming in tells of the room only where the map has the one */
                    if (x < 0) return rooms.length === 1 ? need(rooms[0], 'no room').id : null;
                    return gazetteer.placeAt(map, x, y)?.id ?? null;
                };
                const setIn: Record<string, number[]> = {};
                for (let mark = 0; mark < WHO_STANDS; mark++) {
                    if (ENGINE_SETS.some(([from, to]) => mark >= from && mark <= to)) continue;
                    const [room, ...others] = new Set(scripts.marking(mark).map(roomOf));
                    if (!room || others.length > 0 || scripts.clearing(mark).length > 0) continue;
                    if (scripts.settingUnread(mark).length === 0) (setIn[room] ??= []).push(mark);
                }
                expect(SET_IN).toEqual(setIn);

                /* a chest told of here stands in this room alone, whichever map has it */
                const chests = chestsByRoom(rom, gazetteer);
                const all = Array.from({ length: MAPS }, (_, map) =>
                    chestsOf(rom, map).map(c => ({ bit: c.bit, room: gazetteer.placeAt(map, c.x, c.y)?.id })),
                ).flat();
                expect(chests.size).toBeGreaterThan(100);
                for (const [room, bits] of chests)
                    for (const bit of bits)
                        expect(new Set(all.filter(c => c.bit === bit).map(c => c.room))).toEqual(new Set([room]));

                const places = [...gazetteer.places.values()];
                const told = places.filter(({ id }) => visitedWhen(id, chests.get(id)) !== undefined);
                expect([told.length, places.length]).toEqual([209, 544]);
                const names = new Set(told.map(p => p.names[0]));
                /* of these the save tells nothing for certain: they count once this device sees him there */
                expect([...new Set(places.map(p => p.names[0]))].filter(name => !names.has(name))).toEqual([
                    'Chocobo Stable',
                    'A Mountaintop',
                    'Phantom Forest',
                    'Baren Falls',
                    'Mt. Crescent',
                    'Owzer’s House',
                    'The Last Scenes',
                    'Out in the World',
                    'Colosseum',
                ]);
            },
            ALL_MS,
        );

        it('FFVI-61, FFVI-63: every spot has somebody at it, or does something', () => {
            const { rom } = open();
            const nothing = [...STEPS, ...SIDES].filter(({ place, spot }) => {
                if (place === undefined || spot === undefined) return false;
                const map = Number(place.split('-')[1]);
                return ![...peopleOf(rom, map), ...triggersOf(rom, map)].some(
                    ({ x, y }) => x === spot[0] && y === spot[1],
                );
            });
            expect(nothing.map(s => s.id)).toEqual([]);
        });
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
            /* each way in from a world is marked on it */
            const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
            for (const world of [0, 1]) {
                const leads = doorsOf(rom, world).flatMap(({ to }) => (to === 'back' ? [] : [to]));
                expect(new Set(leads).size).toBeGreaterThan(20);
                const marked = pins.filter(pin => pin.id.startsWith(`place-${world}-`));
                expect(leads.filter(to => !marked.some(pin => pin.opensPlace?.startsWith(`map-${to}-`)))).toEqual([]);
            }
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
            /* FFVI-61 to FFVI-63: and so is every mark a page or a fight has in a room */
            const sent = [
                ...(pack.catalogue.walkthrough?.chapters ?? []).flatMap(c =>
                    c.steps.flatMap(s => s.pinId ?? []),
                ),
                ...BOSSES.map(b => b.id),
                ...(pack.catalogue.missions ?? []).flatMap(m => (m.pins ?? []).map(p => p.pinId)),
            ];
            expect(sent.filter(id => !marked.has(id))).toEqual([]);
            expect(pins.filter(p => p.category === 'people').length).toBeGreaterThan(400);

            /* FFVI-49, FFVI-55: every face and esper that Items draws is built */
            const icons = pack.catalogue.items.flatMap(i => i.icon ?? []);
            expect(icons.length).toBeGreaterThan(PEOPLE.length + GUESTS.size);
            expect(icons.filter(id => !pictures.has(id))).toEqual([]);
            const drawnBosses = pack.catalogue.pinRules.flatMap(r => r.icon ?? []);
            expect(drawnBosses).toHaveLength(
                BOSSES.filter(b => b.drawnAs !== undefined).length,
            );
            expect(drawnBosses.length).toBeGreaterThan(35);
            expect(drawnBosses.filter(id => !pictures.has(id))).toEqual([]);

            /* FFVI-66, FFVI-68: and so is whoever the manual shows, and the screen it explains */
            const shown = [
                ...pack.catalogue.reference.flatMap(s => s.entries.flatMap(e => e.icon ?? [])),
                ...(pack.catalogue.manual?.sections ?? []).flatMap(s =>
                    'picture' in s ? [s.picture] : [],
                ),
            ];
            expect(shown.length).toBeGreaterThan(PEOPLE.length);
            expect(shown.filter(id => !pictures.has(id))).toEqual([]);

            /* FFVI-47, FFVI-49: every enemy it lists has a picture, but the one that is scenery */
            const { actors } = ActorNotesFileSchema.parse(notes.get('enemies'));
            expect(Object.keys(actors).length).toBeGreaterThan(300);
            /* and those of the story and the errands are found by its filter */
            const isBoss = new Set(
                [...STEPS.flatMap(s => s.fights ?? []), ...SIDES].flatMap(({ foes }) => foes ?? []),
            );
            const numbers = (ids: string[]) => ids.map(id => Number(id.split('-').pop()));
            const found = Object.entries(actors).filter(([, a]) => a.filters?.kind?.includes('boss'));
            expect(new Set(numbers(found.map(([id]) => id)))).toEqual(
                new Set(numbers(Object.keys(actors)).filter(n => isBoss.has(n))),
            );
            expect(found.length).toBeGreaterThan(50);
            const promised = Object.values(actors).flatMap(a => a.picture ?? []);
            expect(promised).toHaveLength(Object.keys(actors).length - 1);
            expect(promised.filter(id => !pictures.has(id))).toEqual([]);
        },
        ALL_MS,
    );
});
