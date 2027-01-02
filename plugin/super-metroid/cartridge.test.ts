import fs from 'node:fs';
import {
    ActorNotesFileSchema,
    actorLabelToSlug,
    parseMesh,
    rowPinProblems,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf } from './cartridge.fixtures.js';
import { ENEMIES } from './enemy-list.js';
import { ENEMIES_ASSET } from './enemy-reference.js';
import { superMetroidExtractor } from './extractor.js';
import { JU_BUILD } from './game-id.js';
import { BOSSES, ROM as AT } from './addresses.js';
import { doorsNamed } from './blocks.js';
import { bossBeaten } from './flags.js';
import { BOSSES as FIGHTS, pageOfBoss } from './foes.js';
import { OPTIONAL_BOSSES } from './missions.js';
import { pack } from './pack.js';
import { BEAM_ENTRIES, WORN_ENTRIES } from './item-notes.js';
import { ITEMS as ITEMS_LIST } from './items.js';
import { KINDS, LISTS_ASSET, SUPER_MISSILES_AT } from './kinds.js';
import { rowsIn } from './lists.fixtures.js';
import { TANK_ENERGY } from './on-screen.js';
import { PLACES } from './places.js';
import { Rom } from './rom.js';
import { findRooms } from './rooms.js';
import { TITLE_ASSET } from './title-picture.js';
import { stepPin, STEPS } from './walkthrough.js';

/* Every area from your own cartridge, where it is at hand (.env.local.example). */

const ROM = process.env.SUPER_METROID_ROM;
/* 261 rooms are drawn: no time budget is under test */
const AREAS_MS = 300_000;
/* the most rectangles the app draws as a flat sheet (MAP-598) */
const MOST_PIECES = 400;
/* the game's own ending gives a percentage: one for each item */
const ITEMS = 100;

/* the room of the four statues, and the lift down from the far east of the first area */
const STATUES = 0xa66a;
const FAR_EAST_LIFT = 0x94cc;
const METROID_ROOMS = [0xdae1, 0xdb31, 0xdb7d, 0xdbcd];
/* what the statues do, and the order in it that goes on only if a boss of some area is beaten */
const STATUES_SCRIPT = { from: 0x878380, to: 0x878560, ifBeaten: 0x8303 };
/* the last room of the run home: its door lets nobody in from outside, so it is no way to the end */
const WAY_OUT = 0xdede;
/* the amount in the list the energy tank goes by, after the word that hands it over */
const TANK_GIVES = 0x84e0b8;

/* the cartridge's own header, and where it has its title, version and checksum */
const HEADER_AT = 0x7fc0;
const TITLE_BYTES = 21;
const VERSION_AT = 0x7fdb;
const CHECKSUM_AT = 0x7fde;

describe.runIf(ROM)('the real cartridge', () => {
    it('SMETROID-26: is called what the core calls it, by its own header', () => {
        const file = fs.readFileSync(need(ROM, 'no cartridge'));
        const title = file
            .toString('latin1', HEADER_AT, HEADER_AT + TITLE_BYTES)
            .replace(/[^A-Za-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const checksum = file.readUInt16LE(CHECKSUM_AT).toString(16).toUpperCase().padStart(4, '0');
        expect(JU_BUILD).toBe(`SNES-${title}.${checksum}.v${file.readUInt8(VERSION_AT)}`);
    });

    it(
        'SMETROID-01, SMETROID-02, SMETROID-08, SMETROID-16, SMETROID-36, SMETROID-38, SMETROID-40, SMETROID-41: every area is drawn as a sheet, with each item pinned once',
        () => {
            const file = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
            const extractor = superMetroidExtractor();
            const pinned: { place: string; pin: MapLandmark }[] = [];
            for (const { id } of PLACES) {
                const outputs = extractor.buildAsset(id, [file]);
                const kinds = outputs.map(o => o.kind).sort();
                expect([id, kinds]).toEqual([id, ['floorplan', 'image', 'location', 'mesh']]);
                for (const output of outputs) {
                    if (output.kind === 'floorplan') expect(output.drawing.layers.length, id).toBeGreaterThan(0);
                    if (output.kind === 'mesh')
                        expect(parseMesh(output.data).opaqueCount / 6).toBeLessThan(MOST_PIECES);
                    if (output.kind !== 'location') continue;
                    const [layer] = output.location.map?.layers ?? [];
                    pinned.push(...(layer?.landmarks ?? []).map(pin => ({ place: id, pin })));
                    for (const { id: pin, collectedBy } of layer?.landmarks ?? [])
                        if (collectedBy)
                            expect(collectedBy, pin).toMatchObject({
                                all: [layer?.exploredWhen?.[need(pin.split('-').at(-1), pin)], {}],
                            });
                }
            }
            const pins = pinned.map(p => p.pin);
            const items = pins.filter(p => ['items', 'tanks', 'ammo'].includes(p.category ?? ''));
            expect(items).toHaveLength(ITEMS);
            expect(new Set(items.map(p => JSON.stringify(p.collectedBy))).size).toBe(ITEMS);
            /* a step with no place in the cartridge would point nowhere */
            expect(pins.flatMap(p => (p.goal ? [p.id] : [])).sort()).toEqual(
                STEPS.map(s => stepPin(s.id)).sort(),
            );
            const bitsOf = (label: string) =>
                items
                    .filter(p => p.label === label || p.holds === `Holds: ${label}.`)
                    .map(p => Number(/^item(\d+)-/.exec(p.id)?.[1]))
                    .sort((a, b) => a - b);
            /* each kind there are many of, and nothing left over but the things there is one of */
            for (const { label, bits } of KINDS) expect([label, bitsOf(label)]).toEqual([label, bits]);
            expect(KINDS.flatMap(k => k.bits)).toHaveLength(ITEMS - ITEMS_LIST.length);
            /* a row for each, opening the very pin; the hidden ones wait */
            const { rooms: _rooms = [], ...found } = rowsIn(extractor.buildAsset(LISTS_ASSET, [file]));
            const rows = Object.values(found);
            expect(rows.map(r => r.length)).toEqual(KINDS.map(k => k.bits.length));
            for (const { pinId, locationId, id, when } of rows.flat()) {
                const it = need(pinned.find(p => p.pin.id === pinId), id);
                expect(it.place).toBe(locationId);
                expect([id, when !== undefined]).toEqual([id, it.pin.cell?.startsWith('h')]);
            }
            /* what each suit, beam and other thing opens on the Map is where that very thing lies */
            const gear = [...WORN_ENTRIES, ...BEAM_ENTRIES];
            expect(gear).toHaveLength(ITEMS_LIST.length);
            for (const { title, pinId, locationId } of gear) {
                const it = pinned.find(p => p.pin.id === pinId);
                expect([title, it?.place]).toEqual([title, locationId]);
                expect([it?.pin.label, it?.pin.holds]).toEqual(
                    it?.pin.holds ? ['Chozo orb', `Holds: ${title}.`] : [title, undefined],
                );
            }
            /* each boss has its mark, and its page and picture by the very way the app finds them */
            const bosses = pins.filter(p => p.category === 'bosses');
            expect(bosses).toHaveLength(BOSSES.length);
            const built = extractor.buildAsset(ENEMIES_ASSET, [file]);
            const actorPictures = new Set(
                built.flatMap(o => (o.kind === 'image' && o.purpose === 'actor' ? [o.id] : [])),
            );
            const notes = need(built.flatMap(o => (o.kind === 'notes' ? [o.json] : []))[0], 'no notes');
            const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes));
            for (const { id, label } of bosses) {
                const page = actors[actorLabelToSlug(label)];
                expect([id, page?.name, actorPictures.has(page?.picture ?? '')]).toEqual([id, label, true]);
                expect(page?.tip, id).toBeTruthy();
                /* SMETROID-57: the Map draws a boss's pin with the picture kept under its name */
                expect(actorPictures.has(actorLabelToSlug(label)), id).toBe(true);
            }
            /* a mission's place is a mark on that place's map */
            const places = PLACES.map(({ id }) => ({
                locationId: id,
                pinIds: pinned.filter(p => p.place === id).map(p => p.pin.id),
            }));
            const missionPins = pack.catalogue.missions.flatMap(({ id, pins: at }) =>
                at ? [{ where: id, pins: at }] : [],
            );
            expect(missionPins.length).toBeGreaterThan(OPTIONAL_BOSSES.length);
            expect(rowPinProblems(missionPins, places)).toEqual([]);
            /* both ways between two areas are marked, or neither */
            const areas = new Set(pins.filter(p => p.kind === 'exit').map(p => p.opensPlace));
            expect([...areas].sort()).toEqual(
                PLACES.map(p => p.id).filter(id => id !== 'ceres').sort(),
            );
        },
        AREAS_MS,
    );

    describe('the fights she can leave out', () => {
        const romNow = () => new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const roomOf = (id: string) => need(FIGHTS.find(b => b.id === id), id).room.id;
        /* by the rooms and their doors alone: not what a door or a gap on the way takes */
        const roomsReached = () => {
            const rooms = new Map(findRooms(romNow(), doorsNamed).map(r => [r.id, r]));
            return (without: number | undefined, from = AT.landingSite & 0xffff) => {
                const seen = new Set<number>();
                for (const left = [from]; left.length > 0; ) {
                    const id = need(left.pop(), 'none left');
                    if (seen.has(id) || id === without || id === WAY_OUT) continue;
                    seen.add(id);
                    const { doors } = need(rooms.get(id), `no room ${id}`);
                    left.push(...doors.flatMap(d => (d.to ? [d.to] : [])));
                }
                return seen;
            };
        };

        it('SMETROID-51: the way down asks for four bosses, and none of the fights she can leave out', () => {
            const rom = romNow();
            /* the statues' own script: this order, then the bit of who must be beaten and the area */
            const asked: string[] = [];
            for (let at = STATUES_SCRIPT.from; at < STATUES_SCRIPT.to; at++) {
                if (rom.word(at) !== STATUES_SCRIPT.ifBeaten) continue;
                const mask = rom.word(at + 2) & 0xff;
                const area = rom.word(at + 2) >> 8;
                const beaten = bossBeaten(area, mask);
                asked.push(
                    ...FIGHTS.filter(b => JSON.stringify(b.beaten) === JSON.stringify(beaten)).map(
                        b => b.id,
                    ),
                );
            }
            expect(asked.sort()).toEqual(['draygon', 'kraid', 'phantoon', 'ridley']);
            expect(OPTIONAL_BOSSES.filter(id => asked.includes(id))).toEqual([]);
        });

        it('SMETROID-51: no room the end needs lies only behind one of them', () => {
            const reached = roomsReached();
            const needed = ['kraid', 'phantoon', 'draygon', 'ridley', 'mother-brain'];
            const lost = (id: string) => {
                const left = reached(roomOf(id));
                return [
                    ...needed.filter(other => !left.has(roomOf(other))),
                    ...(left.has(STATUES) ? [] : ['statues']),
                ];
            };
            expect(Object.fromEntries(FIGHTS.map(({ id }) => [id, lost(id)]))).toEqual({
                'bomb-torizo': [],
                'spore-spawn': [],
                crocomire: [],
                botwoon: [],
                'golden-torizo': [],
                kraid: ['kraid'],
                phantoon: ['phantoon'],
                draygon: ['draygon'],
                ridley: ['ridley'],
                'mother-brain': ['mother-brain'],
            });
            /* so five pass, and one of them isn't listed: its room holds the Bombs, and it wakes as she takes them */
            const free = FIGHTS.map(b => b.id).filter(id => lost(id).length === 0);
            expect(free.filter(id => !OPTIONAL_BOSSES.includes(id))).toEqual(['bomb-torizo']);
            expect(need(STEPS.find(s => s.id === 'bombs'), 'no step').spot).toEqual({
                pin: `item7-r${roomOf('bomb-torizo').toString(16)}`,
            });
            /* the check can fail: nobody gets to the end but past the statues and each room of Metroids */
            for (const room of [STATUES, ...METROID_ROOMS])
                expect([room, reached(room).has(roomOf('mother-brain'))]).toEqual([room, false]);
        });

        it('SMETROID-51: what is said of each is so', () => {
            const reached = roomsReached();
            const onlyBehind = (id: string) => {
                const left = reached(roomOf(id));
                return [...reached(undefined)].filter(r => r !== roomOf(id) && !left.has(r));
            };
            expect(onlyBehind('spore-spawn')).toEqual([]);
            expect(onlyBehind('botwoon')).toEqual([]);
            expect(onlyBehind('golden-torizo')).toEqual([]);
            const roomOfStep = (id: string) => {
                const { spot } = need(STEPS.find(s => s.id === id), id);
                return 'pin' in spot ? parseInt(spot.pin.replace(/.*-r/, ''), 16) : spot.room;
            };
            expect(onlyBehind('crocomire')).toContain(roomOfStep('grapple'));
            /* one door on: the first super missiles, and the Screw Attack */
            const rooms = new Map(findRooms(romNow(), doorsNamed).map(r => [r.id, r]));
            const next = (id: string) => need(rooms.get(roomOf(id)), id).doors.map(d => d.to);
            expect(next('spore-spawn')).toContain(roomOfStep('plant'));
            expect(next('golden-torizo')).toContain(roomOfStep('screw'));
            expect(SUPER_MISSILES_AT.length).toBeGreaterThan(1);
            expect(reached(roomOf('botwoon'), FAR_EAST_LIFT).has(roomOf('draygon'))).toBe(true);
        });
    });

    it('SMETROID-55: the bar’s picture is the title’s own', () => {
        const file = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
        const [logo] = superMetroidExtractor().buildAsset(TITLE_ASSET, [file]);
        expect(logo).toMatchObject({ kind: 'image', purpose: 'icon', id: pack.theme?.logo });
        if (logo?.kind !== 'image') throw new Error('no picture');
        expect(logo.width).toBeGreaterThan(logo.height * 2);
        expect(pack.catalogue.manual?.logo).toBe(logo.id);
    });

    it('SMETROID-49: a tank gives her as much as Ref says', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        expect(rom.word(TANK_GIVES)).toBe(TANK_ENERGY);
    });

    it(
        'SMETROID-46, SMETROID-47: every enemy on the list lives somewhere, and has its page and picture',
        () => {
            const file = fileOf(fs.readFileSync(need(ROM, 'no cartridge')));
            const outputs = superMetroidExtractor().buildAsset(ENEMIES_ASSET, [file]);
            const pictures = outputs.flatMap(o => (o.kind === 'image' ? [o.id] : []));
            const json = outputs.flatMap(o => (o.kind === 'notes' ? [o.json] : []));
            const { actors } = ActorNotesFileSchema.parse(JSON.parse(need(json[0], 'no notes')));
            for (const { key, name } of ENEMIES)
                expect(actors[key], key).toMatchObject({ name, picture: key });
            /* and those said to outlast everything are all whom every weapon is said to do nothing to */
            expect(ENEMIES.filter(e => e.outlasts === 'everything').map(e => e.key)).toEqual(
                ENEMIES.filter(e => actors[e.key]?.immuneTo?.includes('Every weapon')).map(e => e.key),
            );
            const bosses = [...new Set(BOSSES.map(({ name }) => pageOfBoss(name)))];
            const built = outputs.flatMap(o => (o.kind === 'image' && o.purpose === 'actor' ? [o.id] : []));
            expect([...built].sort()).toEqual([...ENEMIES.map(e => e.key), ...bosses].sort());
            /* and who is who, with the steps that give her nothing */
            const icons = pictures.filter(id => !built.includes(id));
            const named = JSON.stringify(pack.catalogue).match(/"(who|your)_[a-z]+"/g) ?? [];
            expect([...icons].sort()).toEqual([...new Set(named.map(id => id.slice(1, -1)))].sort());
        },
        AREAS_MS,
    );
});
