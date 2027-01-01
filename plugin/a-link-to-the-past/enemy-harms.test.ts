import { ActorNotesFileSchema } from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { Machine } from '../console/machine.js';
import { need } from '../console/need.js';
import { BEING, RAM, ROM, ROUTINE } from './addresses.js';
import { CARTRIDGE, realCartridge } from './cartridge.fixtures.js';
import { ENEMIES, findEnemy } from './enemy-list.js';
import { enemyOutputs, harmsOf, withHarms } from './enemy-notes.js';

/*
 * What hurts whom, on the real cartridge: the game's own routine for a hit is asked about every enemy
 * and every class of harm, and what does each class is held to the game's own lists of it.
 */

const LONG_MS = 300_000;
/* the game's routine that says what a hit does, the class it goes by, and the harm it gave */
const HIT = 0x06ed89;
const CLASS_OF_HIT = 0xcf2;
const HARM_GIVEN = 0xce2;
/* of the bits that say how a being is: nothing hurts it while it sleeps, or is a statue */
const FLAGS = 0xe60;
const ASLEEP = 0x40;
/* the class of harm of each thing he lets fly, by the game's number for the thing; and of a swing of each sword */
const CLASS_OF_THING = 0x06ec7e;
const CLASS_OF_SWING = 0x06ed33;
const THINGS = { arrow: 0x09, bomb: 0x07, fireRod: 0x02, lamp: 0x2f, iceRod: 0x0b } as const;
/* harm that turns it into something else, a fairy or a blob, and so has no number */
const TURNED: readonly number[] = [249, 250];

/** What a hit of a class gives one of a kind, as the game works it out; none for one it turned. */
function gives(machine: Machine, kind: number, harm: number): number | undefined {
    const { wram } = machine;
    wram.fill(0, 0, 0x2000);
    wram[RAM.module] = 0x07;
    wram[RAM.indoors] = 1;
    wram[BEING.state] = 8;
    wram[BEING.kind] = kind;
    machine.run(ROUTINE.oneBeing, { x: 0, bank: 6 });
    wram[BEING.kind] = kind;
    wram[BEING.state] = 9;
    wram[FLAGS] = (wram[FLAGS] ?? 0) & ~ASLEEP;
    wram[HARM_GIVEN] = 0;
    wram[CLASS_OF_HIT] = harm;
    machine.run(HIT, { x: 0, a: 0x20, bank: 6 });
    return wram[BEING.kind] === kind ? wram[HARM_GIVEN] : undefined;
}

describe.runIf(CARTRIDGE)('what hurts whom, on the real cartridge', () => {
    it(
        'ALTTP-91: each class of harm does to each enemy what the game’s own hit does',
        () => {
            const machine = withHarms(realCartridge());
            const wrong: string[] = [];
            for (const { key, kinds } of ENEMIES) {
                const ours = harmsOf(machine, kinds[0]);
                for (let harm = 1; harm < ours.length; harm++) {
                    const given = gives(machine, kinds[0], harm);
                    const said = ours[harm] ?? 0;
                    const isTurned = given === undefined || said === 250;
                    if (isTurned ? !TURNED.includes(said) : given !== said)
                        wrong.push(`${key}, class ${harm}: ${given}, and we say ${said}`);
                }
            }
            expect(wrong).toEqual([]);
        },
        LONG_MS,
    );

    it('ALTTP-91: the classes a card speaks of are those of his first sword, arrows, bombs, fire and ice', () => {
        const machine = new Machine(realCartridge());
        const classOf = (thing: number) => machine.read(CLASS_OF_THING + thing);
        expect(machine.read(CLASS_OF_SWING)).toBe(1);
        expect(classOf(THINGS.arrow)).toBe(6);
        expect(classOf(THINGS.bomb)).toBe(8);
        expect([classOf(THINGS.fireRod), classOf(THINGS.lamp)]).toEqual([11, 11]);
        expect(classOf(THINGS.iceRod)).toBe(12);
    });

    it(
        'ALTTP-91: fire ends a Gibdo, and a Freezor that little else hurts; only arrows hurt a red Eyegore',
        () => {
            const notes = enemyOutputs(realCartridge()).flatMap(o => (o.kind === 'notes' ? [o.json] : []));
            const { actors } = ActorNotesFileSchema.parse(JSON.parse(notes.join('')));
            const card = (key: string) => need(actors[key], key);
            expect(card('gibdo').weakTo).toContain('Fire');
            expect(card('gibdo').immuneTo).toEqual(['Arrows']);
            expect(card('freezor').weakTo).toEqual(['Fire']);
            expect(card('freezor').immuneTo).toEqual(['Your first sword', 'Arrows', 'Bombs', 'Ice']);
            expect(card('eyegore-red').immuneTo).toEqual(['Your first sword', 'Bombs', 'Fire', 'Ice']);
            /* any hit that harms it ends it, and a bomb doesn't */
            expect(card('kodongo')).toMatchObject({
                stats: [{ label: 'Hits from your first sword', value: '1' }, expect.anything()],
                weakTo: ['Your first sword', 'Arrows', 'Fire', 'Ice'],
                immuneTo: ['Bombs'],
            });
            /* the crow and its like in the dark world have one number of kind, and the game gives them two touches */
            const touch = (key: string) => card(key).stats?.find(stat => stat.label === 'Damage by touch')?.value;
            expect([touch('crow'), touch('dacto')]).toEqual(['½ heart in green clothes', '3 hearts in green clothes']);
            /* nor does having been in its room name one that passes for a thing */
            for (const key of ['freezor', 'eyegore', 'eyegore-red', 'armos', 'stal', 'hoarder'])
                expect(JSON.stringify(card(key).seenWhen), key).not.toContain('rooms');
            expect(JSON.stringify(card('gibdo').seenWhen)).toContain('rooms');
            expect(card('beamos').immuneTo).toEqual(['Every weapon']);
        },
        LONG_MS,
    );

    it('ALTTP-91: one with no health on the list is one nothing wears down, or one the first hit ends', () => {
        const machine = withHarms(realCartridge());
        const without = ENEMIES.filter(e => e.health.length === 0);
        for (const { key, kinds, oneHit, hasOwnRules } of without) {
            const has = machine.read(ROM.healths + kinds[0]);
            /* 250 and up are signs, and no number of health */
            const isWorn = harmsOf(machine, kinds[0]).some((harm, i) => i > 0 && harm > 0 && harm < 249);
            expect(oneHit === true, key).toBe(isWorn && has === 0);
            if (isWorn && !oneHit) expect(hasOwnRules, key).toBe(true);
        }
        expect(without.filter(e => e.oneHit).map(e => e.key)).toEqual(['kodongo']);
        expect(findEnemy(0x86, { room: 0x19, isDark: false })?.key).toBe('kodongo');
    });
});
