import {
    createEvaluationContext,
    evaluate,
    findPinIcon,
    isPinCollected,
    isPinHidden,
    resolveNamedConditions,
    type PinRef,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { pack } from './pack.js';
import { sidePin, SIDES } from './side-quests.js';
import { CHAPTERS, STEPS } from './steps.js';
import { moments, stateWith } from './story.fixtures.js';
import { BOSSES, storyPinsIn, STORY_PIN_RULES } from './story-pins.js';

/* as the app does before it asks anything of it */
const catalogue = resolveNamedConditions(pack.catalogue);
const rules = catalogue.pinRules;
const places = new Set([...STEPS, ...BOSSES, ...SIDES].flatMap(({ place }) => place ?? []));
const pins: PinRef[] = [...places].flatMap(storyPinsIn).map(p => p.pin);
const pinOf = (id: string): PinRef =>
    need(
        pins.find(p => p.id === id),
        `no ${id}`,
    );
const momentOf = (id: string) =>
    need(
        moments().find(m => m.step.id === id),
        id,
    );

describe('what the story marks in a room', () => {
    it('FFVI-61: each step but those with no one spot has its mark, which Missions opens', () => {
        const steps = need(catalogue.walkthrough, 'no story').chapters.flatMap(c => c.steps);
        const unmarked = steps.filter(s => s.pinId === undefined).map(s => s.id);
        expect(unmarked).toEqual([
            'step-east-chase',
            'step-roads',
            'step-search',
            'step-fly-up',
            'step-others',
            'step-three-ways',
        ]);
        for (const { id, spot, place } of STEPS)
            if (spot) {
                const pinId = need(steps.find(s => s.id === id)?.pinId, id);
                const pin = storyPinsIn(place).find(p => p.pin.id === pinId);
                expect(pin, id).toMatchObject({ spot });
                if (pinId === id)
                    expect(pin?.pin.goal, id).toEqual({ locationId: place, pinId: id });
                /* one mark to a spot: where he fights there, it is the fight’s own, with its picture */
                else expect(pin?.pin.category, id).toBe('bosses');
                const atSpot = storyPinsIn(place).filter(p => p.spot.join() === spot.join());
                expect(atSpot.filter(p => p.pin.id.startsWith('step-')).length, id).toBe(
                    pinId === id ? 1 : 0,
                );
            }
    });

    it('FFVI-62: a fight isn’t marked before he has come to its step, and is beaten after it', () => {
        const before = momentOf('step-mountain');
        const at = momentOf('step-ridge');
        const after = momentOf('step-hideout');
        const boss = pinOf('boss-ridge-1');
        const look = ({ marks }: { marks: readonly number[] }) => {
            const state = stateWith({ marks });
            return [isPinHidden(boss, rules, state), isPinCollected(boss, rules, state)];
        };
        expect(look(before)).toEqual([true, false]);
        expect(look(at)).toEqual([false, false]);
        expect(look(after)).toEqual([false, true]);
    });

    it.each([
        ['boss-three-ways-1', 'step-three-ways', { won: 0x0bd }],
        ['boss-three-ways-3', 'step-three-ways', { won: 0x072 }],
        ['boss-three-ways-4', 'step-three-ways', { won: 0x073 }],
        ['boss-three-ways-5', 'step-three-ways', { won: 0x074 }],
        ['boss-statues-1', 'step-statues', { won: 0x095 }],
        ['boss-tomb-1', 'step-tomb', { won: 0x2b2 }],
        ['boss-tower-1', 'step-tower', { gone: 0x34a }],
        ['boss-lab-1', 'step-lab', { gone: 0x649 }],
        ['boss-sky-1', 'step-sky', { gone: 0x35f }],
        ['boss-edge-1', 'step-edge', { gone: 0x361 }],
    ])('FFVI-62: %s is ticked as it is won, while %s goes on', (id, step, { won = -1, gone = -1 }: { won?: number; gone?: number }) => {
        const { marks } = momentOf(step);
        const boss = pinOf(id);
        const isTicked = (now: readonly number[]) =>
            isPinCollected(boss, rules, stateWith({ marks: now }));
        expect(isPinHidden(boss, rules, stateWith({ marks }))).toBe(false);
        expect(isTicked(marks)).toBe(false);
        expect(isTicked([...marks.filter(m => m !== gone), ...(won < 0 ? [] : [won])])).toBe(true);
        /* nor before he has come to it */
        expect(isTicked([])).toBe(false);
    });

    it('FFVI-62: no spot ever shows two fights', () => {
        for (const { step, marks } of moments())
            for (const errands of [[], [0x0cd]]) {
                const state = stateWith({ marks: [...marks, ...errands] });
                const shown = BOSSES.filter(b => !isPinHidden(pinOf(b.id), rules, state)).map(
                    b => `${b.place} ${b.spot.join()}`,
                );
                expect(new Set(shown).size, step.id).toBe(shown.length);
            }
    });

    it('FFVI-62: every fight is held back at the start but the first ones', () => {
        const state = stateWith({ marks: moments()[0]?.marks ?? [] });
        const told = BOSSES.filter(b => !isPinHidden(pinOf(b.id), rules, state));
        expect(told.map(b => b.id)).toEqual([]);
        for (const { id } of BOSSES) {
            const found = need(
                rules.find(r => r.match.ids?.includes(id)),
                id,
            );
            /* its name and how it is beaten wait as well */
            expect(found.revealWhen, id).toBeDefined();
            expect(found.contextRevealWhen, id).toEqual(found.revealWhen);
            const when = need(found.revealWhen, id);
            expect(evaluate(when, state, createEvaluationContext(catalogue, state)), id).toBe(
                'unmet',
            );
        }
    });

    it('FFVI-62: each says how it is beaten, and is drawn as the cartridge draws it', () => {
        const told = CHAPTERS.flatMap(c => c.steps.flatMap(s => s.fights ?? []));
        const marked = told.filter(f => f.spot !== undefined);
        /* one has no spot of its own, one is met on a ride, one follows another at once */
        expect(told.length - marked.length).toBe(3);
        /* by the cartridge’s own names in cartridge.test.ts: the one it is named for, not a helper */
        expect(BOSSES.find(b => b.id === 'boss-ridge-1')?.drawnAs).toBe(259);
        expect(BOSSES.find(b => b.id === 'boss-three-ways-1')?.drawnAs).toBe(268);
        expect(BOSSES.length).toBeGreaterThan(marked.length);
        for (const { id, foes, drawnAs, tip } of BOSSES) {
            expect(pinOf(id), id).toMatchObject({ context: tip });
            expect(tip.length, id).toBeGreaterThan(10);
            expect(findPinIcon(pinOf(id), rules, stateWith()), id).toBe(
                drawnAs === undefined ? undefined : `boss-${drawnAs}`,
            );
            if (drawnAs !== undefined) expect(foes, id).toContain(drawnAs);
        }
        /* the last of all stands for three before it, so has no one picture */
        expect(BOSSES.filter(b => b.foes.length === 0).map(b => b.id)).toEqual(['boss-top-1']);
    });

    it('FFVI-63: an errand is marked where it ends, from when it can be done', () => {
        const spots = SIDES.filter(s => s.spot !== undefined);
        const unmarked = SIDES.filter(s => s.pin === undefined && s.spot === undefined);
        expect(unmarked.map(s => s.id)).toEqual(['wild-again', 'sky-hunter']);
        const start = stateWith();
        for (const side of spots) {
            expect(isPinHidden(pinOf(sidePin(side)), rules, start), side.id).toBe(true);
            const mission = pack.catalogue.missions?.find(m => m.id === `side-${side.id}`);
            expect(mission?.pins?.at(-1)).toEqual({
                locationId: side.place,
                pinId: sidePin(side),
            });
        }
        const teacher = need(
            SIDES.find(s => s.id === 'teacher'),
            'no teacher',
        );
        const open = stateWith({ marks: [0x0cd] });
        expect(isPinHidden(pinOf(sidePin(teacher)), rules, open)).toBe(false);
        expect(isPinCollected(pinOf(sidePin(teacher)), rules, open)).toBe(false);
        const done = stateWith({ marks: [0x0cd, 0x2af] });
        expect(isPinCollected(pinOf(sidePin(teacher)), rules, done)).toBe(true);
    });

    it('FFVI-62: no two marks have one id, and each rule has its mark', () => {
        expect(new Set(pins.map(p => p.id)).size).toBe(pins.length);
        for (const { match } of STORY_PIN_RULES)
            for (const id of match.ids ?? []) expect(pinOf(id).id).toBe(id);
    });
});
