import {
    actorLabelToSlug,
    ActorNotesFileSchema,
    createEvaluationContext,
    evaluate,
    type Condition,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES, isBeaten, LAST_BOSS, metBoss, type Boss } from './bosses.js';
import { fakeCartridge, fileOf } from './cartridge.fixtures.js';
import { CHIPS } from './chips.js';
import { linkToThePastExtractor } from './extractor.js';
import { pack } from './pack.js';
import { FakeGame, type FakeGameOptions } from './running.fixtures.js';

const stateOf = (options: FakeGameOptions) => need(new FakeGame(options).state(), 'no state');
const isMet = (condition: Condition | undefined, options: FakeGameOptions) => {
    const state = stateOf(options);
    const context = createEvaluationContext(pack.catalogue, state);
    return evaluate(need(condition, 'no condition'), state, context) === 'met';
};
const BLIND = 0xac;
/* in its room, with the fight begun where that isn't the same */
const inside = ({ room }: Boss): FakeGameOptions => ({
    indoors: true,
    room,
    palace: 4,
    rooms: { [room]: room === BLIND ? 0x201 : 1 },
});
const fight = (name: string) =>
    need(
        BOSSES.find(b => b.name === name),
        `no ${name}`,
    );

describe('the fights', () => {
    it('ALTTP-80: each has its card, by the name its mark has, that says how it is beaten', () => {
        const { actorNotes } = pack.catalogue;
        const [asset] = linkToThePastExtractor().buildAsset('enemies', [fileOf(fakeCartridge())]);
        if (asset?.kind !== 'notes') throw new Error('no cards were built');
        expect(actorNotes?.file).toBe(`notes/${asset.id}.json`);
        const { actors } = ActorNotesFileSchema.parse(JSON.parse(asset.json));
        /* two marks of one name would share a card */
        expect(new Set(BOSSES.map(boss => actorLabelToSlug(boss.name))).size).toBe(BOSSES.length);
        for (const boss of BOSSES) {
            const card = actors[actorLabelToSlug(boss.name)];
            expect(card?.tip, boss.name).toBe(boss.how);
            expect(isMet(card?.seenWhen, {}), boss.name).toBe(false);
            expect(isMet(card?.seenWhen, inside(boss)), boss.name).toBe(true);
        }
    });

    it('ALTTP-80: one met again on the way up is ticked by what lies behind it', () => {
        const [knights, worms, tail] = ['Armos Knights, again', 'Lanmolas, again', 'Moldorm, again'];
        /* the tower's big key, by its bit; then the rooms after */
        expect(isMet(isBeaten(fight(knights)), { save: { 0x366: 0x04 } })).toBe(true);
        expect(isMet(isBeaten(fight(knights)), { save: { 0x366: 0x08 } })).toBe(false);
        expect(isMet(isBeaten(fight(worms)), { rooms: { 0x6c: 0xf } })).toBe(false);
        expect(isMet(isBeaten(fight(worms)), { rooms: { 0x4d: 1 } })).toBe(true);
        expect(isMet(isBeaten(fight(tail)), { rooms: { 0x4d: 0xf } })).toBe(false);
        expect(isMet(isBeaten(fight(tail)), { rooms: { 0x0d: 1 } })).toBe(true);
    });

    it('ALTTP-81: Chat asks how one is beaten only in its room, and not once it is', () => {
        for (const boss of BOSSES) {
            const chip = need(
                CHIPS.find(c => c.label.endsWith(`beat ${boss.name}?`)),
                boss.name,
            );
            expect(isMet(chip.when, inside(boss)), boss.name).toBe(true);
            expect(isMet(chip.when, { rooms: inside(boss).rooms ?? {} }), boss.name).toBe(false);
            expect(isMet(chip.revealWhen, {}), boss.name).toBe(false);
            expect(chip.revealWhen).toEqual(metBoss(boss));
        }
        const [first] = BOSSES;
        const won = { ...inside(need(first, 'none')), rooms: { 0xc8: 0x801 } };
        expect(isMet(CHIPS[0]?.when, won)).toBe(false);
    });

    it('ALTTP-39: the room that looks empty names nobody until the fight there has begun', () => {
        const thief = need(
            BOSSES.find(b => b.room === BLIND),
            'nobody there',
        );
        const empty = { ...inside(thief), rooms: { [BLIND]: 0xf } };
        const chip = CHIPS.find(c => c.id === `beat-${BLIND}`);
        const told = (options: FakeGameOptions) => pack.describeState?.(stateOf(options)).join('\n');
        expect(isMet(metBoss(thief), empty)).toBe(false);
        expect(isMet(chip?.revealWhen, empty)).toBe(false);
        expect(told(empty)).not.toMatch(/In this room|Blind/);
        expect(isMet(metBoss(thief), inside(thief))).toBe(true);
        expect(told(inside(thief))).toContain(`In this room is ${thief.name}`);
        /* and for good once it is beaten */
        expect(isMet(metBoss(thief), { rooms: { [BLIND]: 0x800 } })).toBe(true);
    });

    it('ALTTP-39: a first step into the other world doesn’t say the wizard is beaten', () => {
        const wizard = fight('Agahnim');
        expect(isMet(isBeaten(wizard), { area: 0x45, save: { 0x3ca: 0x40, 0x3c5: 2 } })).toBe(false);
        expect(isMet(metBoss(wizard), { area: 0x45, save: { 0x3ca: 0x40, 0x3c5: 2 } })).toBe(false);
        expect(isMet(isBeaten(wizard), { save: { 0x3c5: 3 } })).toBe(true);
    });

    it('ALTTP-81: and Chat is told who is in the room, and what beats it', () => {
        const told = (options: FakeGameOptions) => pack.describeState?.(stateOf(options)).join('\n');
        const last = fight(LAST_BOSS);
        expect(told(inside(last))).toContain(`In this room is ${last.name}. ${last.how}`);
        expect(told({})).not.toContain('In this room');
        expect(told({ ...inside(fight('Armos Knights')), rooms: { 0xc8: 0x801 } })).not.toContain('In this room');
    });
});

describe('the questions Chat offers', () => {
    const offered = (options: FakeGameOptions) =>
        CHIPS.filter(c => isMet(c.when, options) && (!c.revealWhen || isMet(c.revealWhen, options))).map(c => c.id);
    const [HEARTS, STEP, BIG_KEYS] = [0x36d, 0x3c5, 0x366];
    const PALACE = { indoors: true, room: 0xa9, palace: 4 };

    it('ALTTP-82: each is there only while it fits', () => {
        expect(offered({})).toEqual(['heart-pieces', 'money']);
        expect(offered({ save: { [HEARTS]: 16 } })).toContain('hearts');
        expect(offered(PALACE)).toEqual(['big-key', 'dungeon-stuck']);
        /* the dungeon's own bit of the big keys, and another's */
        expect(offered({ ...PALACE, save: { [BIG_KEYS + 1]: 0x20 } })).toEqual(['dungeon-stuck']);
        expect(offered({ ...PALACE, save: { [BIG_KEYS + 1]: 0x10 } })).toContain('big-key');
        /* the castle's tower has no big chest */
        expect(offered({ ...PALACE, room: 0xe0, palace: 8 })).toEqual(['dungeon-stuck']);
        expect(offered({ save: { [STEP]: 3 } })).toContain('cross-over');
        expect(offered({ module: 0x01 })).toEqual([]);
    });
});

describe('what Chat knows of the game', () => {
    it('ALTTP-83: is told his hearts, his money and what he shoots with, as they are', () => {
        const state = stateOf({ save: { 0x36c: 40, 0x36d: 20, 0x362: 0x2c, 0x363: 1, 0x343: 7, 0x377: 30 } });
        expect(pack.describeState?.(state)).toEqual(['2.5 of 5 hearts', '300 rupees', '7 bombs', '30 arrows']);
        /* and nothing at all on the title */
        expect(pack.describeState?.(stateOf({ module: 0x01 }))).toEqual([]);
    });
});
