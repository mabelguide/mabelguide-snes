import {
    ActorNotesFileSchema,
    actorFilterEntryProblems,
    actorLabelToSlug,
    createEvaluationContext,
    evaluate,
    findPinPicture,
    type ActorFacts,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BEING, RAM, ROM, ROUTINE } from './addresses.js';
import { BOSSES } from './bosses.js';
import { fakeCartridge, fileOf, HOUSE, PALACE } from './cartridge.fixtures.js';
import { ENEMIES_REFERENCE } from './enemy-reference.js';
import { linkToThePastExtractor } from './extractor.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

/* The cards of the enemies, from a made-up cartridge in which one of each kind here lives. */

const at = (address: number) => (((address >> 16) & 0x7f) << 15) | (address & 0x7fff);
const word = (n: number) => [n & 0xff, n >> 8];
const store = (offset: number) => [0x8f, ...word(offset & 0xffff), 0x7e | (offset >> 16)];
const put = (offset: number, value: number) => [0xa9, value, ...store(offset)];
const POPO = 0x4e;
const HARDHAT = 0x26;
const THIEF = 0xc4;
const DEADROCK = 0x27;
const KNIGHT = 0x91;
const CLASSES = 16;
const LEVELS = 8;

/* what the unpacked list says of a kind: how hard each class of harm hits it, 0 to 7 */
type Hurt = Readonly<Record<number, readonly number[]>>;

/* the second level is the class's own number, so harm read from another's place shows; the last is a sign */
const harmAt = (harm: number, level: number) =>
    level === 0 ? 0 : level === 7 ? 253 : level === 1 ? 1 : harm;

function cartridge(hurt: Hurt = {}): Uint8Array {
    const rom = fakeCartridge();
    const things = ROM.roomThings + 0x320;
    const [row, column] = [6, 20];
    const kinds = [POPO, HARDHAT, THIEF, DEADROCK, KNIGHT];
    rom.set([0, ...kinds.flatMap(kind => [row, column, kind]), 0xff], at(things));
    rom.set(word(things & 0xffff), at(ROM.roomThings + PALACE.basement.beside * 2));
    rom.set([0, 3, 3, POPO, 0xff], at(things + 0x20));
    rom.set(word((things + 0x20) & 0xffff), at(ROM.roomThings + HOUSE.room * 2));
    const levels = Object.entries(hurt).flatMap(([kind, by]) =>
        by.flatMap((level, harm) => put(RAM.harmLevels + Number(kind) * CLASSES + harm, level)),
    );
    rom.set([...levels, 0x6b], at(ROUTINE.unpackHarms));
    for (let harm = 0; harm < CLASSES; harm++)
        for (let level = 0; level < LEVELS; level++)
            rom.set([harmAt(harm, level)], at(ROM.harms) + harm * LEVELS + level);
    /* the Popo's touch is the third, with other bits beside it: twelve eighths in the first clothes */
    rom.set([0xf2], at(ROM.touches + POPO));
    rom.set([0xf2], at(ROM.touches + HARDHAT));
    rom.set([12, 6, 3], at(ROM.harmsToHim + 2 * 3));
    return rom;
}

const outputsOf = (rom: Uint8Array) =>
    linkToThePastExtractor().buildAsset('enemies', [fileOf(rom)]);
function actorsOf(rom: Uint8Array) {
    const notes = outputsOf(rom).flatMap(o => (o.kind === 'notes' ? [o.json] : []));
    expect(notes).toHaveLength(1);
    const file = ActorNotesFileSchema.parse(JSON.parse(need(notes[0], 'no notes')));
    expect(actorFilterEntryProblems(ENEMIES_REFERENCE.filters, file)).toEqual([]);
    return file.actors;
}
const cardOf = (key: string, hurt?: Hurt): ActorFacts =>
    need(actorsOf(cartridge(hurt))[key], `no card of ${key}`);
const isNamed = ({ seenWhen }: ActorFacts, options: FakeGameOptions) => {
    const state = need(new FakeGame(options).state(), 'no state');
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(seenWhen, 'always named'), state, context) === 'met';
};
/* by class: 1 the first sword, 6 arrows, 8 bombs, 11 fire, 12 ice */
const byClass = (levels: Readonly<Record<number, number>>) =>
    Array.from({ length: CLASSES }, (_, harm) => levels[harm] ?? 0);

describe('the card of an enemy', () => {
    it('ALTTP-91: what it can take, its touch and what hurts it are the cartridge’s own', () => {
        expect(cardOf('popo', { [POPO]: byClass({ 1: 1, 6: 2, 8: 1, 11: 7 }) })).toMatchObject({
            name: 'Popo',
            hp: 2,
            stats: [
                { label: 'Hits from your first sword', value: '2' },
                { label: 'Damage by touch', value: '1½ hearts in green clothes' },
            ],
            weakTo: ['Arrows', 'Fire'],
            immuneTo: ['Ice'],
        });
    });

    it('ALTTP-91: says “every weapon” only where it is so', () => {
        const all = new Array<number>(CLASSES).fill(7);
        expect(cardOf('popo', { [POPO]: all }).weakTo).toEqual(['Every weapon']);
        expect(cardOf('thief').immuneTo).toEqual(['Every weapon']);
        /* a spell hurts this one, though nothing he carries in his hand does */
        expect(cardOf('deadrock', { [DEADROCK]: byClass({ 15: 7 }) }).immuneTo).toEqual([
            'Your first sword',
            'Arrows',
            'Bombs',
            'Fire',
            'Ice',
        ]);
    });

    it('ALTTP-91: of a kind that comes in two strengths says both, and no touch', () => {
        const card = cardOf('hardhat', { [HARDHAT]: byClass({ 1: 1 }) });
        expect(card.hp).toBeUndefined();
        expect(card.stats).toEqual([
            { label: 'Health', value: '6 or 32' },
            { label: 'Hits from your first sword', value: '6 or 32' },
        ]);
    });

    it('ALTTP-91: of one that has its own rules, leaves what hurts it to the tip', () => {
        const card = cardOf('stalfos-knight', { [KNIGHT]: byClass({ 1: 1 }) });
        for (const field of ['hp', 'weakTo', 'immuneTo']) expect(card).not.toHaveProperty(field);
        expect(card.tip).toContain('Lay a bomb');
    });

    it('ALTTP-89: is named once he has been in a part of a room where it lives', () => {
        const popo = cardOf('popo');
        const { beside } = PALACE.basement;
        /* it stands in the top right quarter there, and in the top left one of the house */
        expect(popo.filters?.area).toEqual([PALACE.id, 'under-roofs']);
        expect(isNamed(popo, {})).toBe(false);
        expect(isNamed(popo, { rooms: { [beside]: 0x8 } })).toBe(false);
        expect(isNamed(popo, { rooms: { [beside]: 0x4 } })).toBe(true);
        expect(isNamed(popo, { rooms: { [HOUSE.room]: 0x8 } })).toBe(true);
    });

    it('ALTTP-80: is there for each boss too, with what it can take where one body has it', () => {
        const actors = actorsOf(cartridge());
        expect(BOSSES.map(b => actors[actorLabelToSlug(b.name)]?.tip)).toEqual(BOSSES.map(b => b.how));
        expect(actors['moldorm']).toMatchObject({ hp: 12, filters: { kind: ['boss'] } });
        expect(actors['armos_knights']).not.toHaveProperty('hp');
    });
});

describe('the picture of an enemy', () => {
    /* the routine for one draws a big part and, in front of it, a small one; the part of the list
     * after them is left as it was cleared */
    /* under its feet, and no part of it: it would make the picture taller */
    const SHADOW = [100, 60, 0x6c, 0x08];
    const DRAWS = [
        ...[...[100, 50, 0, 0x00], ...[92, 54, 2, 0x40], ...SHADOW].flatMap((byte, i) => put(0x800 + 4 + i, byte)),
        ...put(0xa20 + 1, 2),
        ...put(0xa20 + 3, 2),
        0x6b,
    ];

    it('ALTTP-92: is what its own routine draws, cut out of what is round it', () => {
        const rom = cartridge();
        rom.set(DRAWS, at(ROUTINE.oneBeing));
        const tile = [0x80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const toChip = (port: number, value: number) => [0xa9, value, 0x8f, port & 0xff, 0x21, 0];
        /* tile 0 and tile 2: a full page of colour 1, but for tile 2, which has one point top left */
        const words = [...new Array<number>(8).fill(0x00ff), ...new Array<number>(8).fill(0)];
        rom.set(
            [
                ...toChip(0x15, 0x80),
                ...toChip(0x16, 0x00),
                ...toChip(0x17, 0x40),
                ...words.flatMap(w => [...toChip(0x18, w & 0xff), ...toChip(0x19, w >> 8)]),
                ...new Array(16).fill(0).flatMap(() => [...toChip(0x18, 0), ...toChip(0x19, 0)]),
                ...tile.flatMap(b => [...toChip(0x18, b), ...toChip(0x19, 0)]),
                0x6b,
            ],
            at(ROUTINE.loadTiles),
        );
        const pictures = outputsOf(rom).flatMap(o => (o.kind === 'image' ? [o] : []));
        const popo = need(
            pictures.find(p => p.id === 'popo'),
            'no picture of the popo',
        );
        expect(popo).toMatchObject({ purpose: 'actor', width: 24, height: 16 });
        const painted = Array.from({ length: 16 }, (_, y) =>
            Array.from({ length: 24 }, (_, x) => (popo.pixels[(y * 24 + x) * 4 + 3] ? '#' : '.')).join(''),
        );
        expect(painted[0]).toBe('........########........');
        /* turned over: its one point is on its right */
        expect(painted[4]).toBe('.......#########........');
        expect(painted[5]).toBe('........########........');
        expect(painted[8]).toBe('........................');
    });

    it('ALTTP-99: is the mark of a live enemy on the Map, and one with no picture keeps the plain mark', () => {
        const actors = actorsOf(cartridge());
        const marksWith = (pictures: readonly string[], options: FakeGameOptions, screenX: number) => {
            const game = new FakeGame({ x: 600, y: 700, ...options });
            game.word(RAM.screenX, screenX);
            game.word(RAM.screenY, 600);
            game.ram[BEING.kind] = HARDHAT;
            game.ram[BEING.state] = 9;
            game.ram[BEING.health] = 6;
            game.ram[BEING.xLow] = 592 & 0xff;
            game.ram[BEING.xHigh] = 592 >> 8;
            game.ram[BEING.yLow] = 760 & 0xff;
            game.ram[BEING.yHigh] = 760 >> 8;
            const art = { actors: new Set(pictures), icons: new Set<string>(), actorNotes: actors };
            const state = need(game.state(), 'no state');
            const context = { pinRules: pack.catalogue.pinRules, locationId: state.locationId };
            return (state.enemies ?? []).map(({ id, label, notes }) => ({
                drawn: findPinPicture({ id, kind: 'enemy', label, notes }, art, context)?.id,
                /* what Ref goes by at both lower levels */
                isMet:
                    evaluate(
                        need(actors[notes ?? '']?.seenWhen, 'always named'),
                        state,
                        createEvaluationContext(pack.catalogue, state),
                    ) === 'met',
            }));
        };
        const all = ['hardhat', 'popo'];
        expect(marksWith(all, {}, 500)).toEqual([{ drawn: 'hardhat', isMet: true }]);
        expect(marksWith(['popo'], {}, 500)).toEqual([{ drawn: undefined, isMet: true }]);
        /* not on the screen yet, and never met: no mark at all */
        expect(marksWith(all, {}, 0)).toEqual([]);
    });

    it('ALTTP-92: is left out, card and all else kept, when nothing is drawn', () => {
        const rom = cartridge();
        expect(outputsOf(rom).filter(o => o.kind === 'image')).toEqual([]);
        expect(cardOf('popo')).not.toHaveProperty('picture');
    });
});

it('ALTTP-91: the offsets of one being are apart by the sixteen there are', () => {
    for (const offset of Object.values(BEING)) expect(offset % 16).toBe(0);
});
