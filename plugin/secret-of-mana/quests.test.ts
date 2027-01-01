import fs from 'node:fs';
import { createEvaluationContext, evaluate, type Condition } from '@mabelguide/sdk';
import { beforeAll, describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { isOver } from './been.js';
import { raisedBy } from './events.js';
import { FIGHTS } from './boss-fights.js';
import { GAZETTEER, partOf } from './gazetteer.js';
import { NEEDED } from './counted.fixtures.js';
import { GIFTS, GIVEN, SPIRITS_AT } from './givers.js';
import { HINTS } from './hints.js';
import { CANNONS, STANDS } from './keepers.js';
import { SEALS } from './guide.js';
import { Maps } from './maps.js';
import { within } from './marks.js';
import { SPELLS, SPIRITS, WEAPONS } from './names.js';
import { OBSTACLES } from './obstacles.js';
import { pack } from './pack.js';
import { SHEET } from './pieces.js';
import { PEOPLE } from './people.js';
import { toWorld } from './places.js';
import { goalPin, isWay, STEPS } from './steps.js';
import { moments, stateWith, type Marks } from './story.fixtures.js';
import { goodId, weaponId, WEAPON_FORMS } from './things.js';
import { thingPins } from './thing-pins.js';
import { Events, WALKED } from './ticked-by.fixtures.js';
import { ORB, ORBS, struckOn } from './usables.js';
import { listOf, walkedLayers, waysOf } from './ways.js';

/* What each quest gives, where each step is done, and where each thing had once was given. */

const ROM = process.env.SOM_ROM;
const ALL_MS = 300_000;
const EVENT = 0x7ff;
const FIELD_PX = 16;
const EACH_SEED = 'All your magic can grow one level further.';

const isMet = (condition: Condition, marks: Marks): boolean => {
    const state = stateWith(marks);
    return evaluate(condition, state, createEvaluationContext(pack.catalogue, state)) === 'met';
};

/* the longest first: a room may be called as the end of a place's name */
const PLACES = GAZETTEER.map(({ name }) => name).sort((a, b) => b.length - a.length);

describe('the quests', () => {
    it('MANA-95: each step has its spot on the Map, and is over by none of its own before it comes', () => {
        const all = (pack.catalogue.walkthrough?.chapters ?? []).flatMap(({ steps }) => steps);
        expect(all.filter(({ pinId }) => pinId === undefined)).toEqual([]);
        /* a spot in another place than the step's own is only where one sets out for it */
        expect(STEPS.filter(({ sets }) => sets !== undefined).map(({ id }) => id)).toEqual([
            'step-desert',
        ]);
        for (const { goal, place, id } of STEPS)
            if (goal) expect(partOf(goal.map)?.place, id).toBe(place);
    });

    it('MANA-101: no step names a spell or a spirit that no step before it can have brought', () => {
        const givenAt = new Map(
            SPIRITS.map(({ name }, spirit) => [
                name,
                need(partOf(need(SPIRITS_AT[spirit], name).map), name).place,
            ]),
        );
        const spells = SPELLS.map(({ id, label, spirit }) => ({ id, label, spirit }));
        const saysOf = ({ id, title, text, needs = [] }: (typeof STEPS)[number]): string[] => {
            const words = [title, text, ...(HINTS[id] ?? [])].join(' ');
            const named = (name: string): boolean => RegExp(`\\b${name}\\b`, 'i').test(words);
            return [
                ...spells
                    .filter(spell => needs.includes(spell.id) || named(spell.label))
                    .map(({ spirit }) => spirit),
                ...SPIRITS.flatMap(({ name }) => (named(name) ? [name] : [])),
            ];
        };
        const all = STEPS.map((step, i) => {
            /* one of several done in any order is told of with the first of them */
            let told = i;
            while (step.isFree && STEPS[told - 1]?.isFree) told--;
            const been = new Set(STEPS.slice(0, told).map(({ place }) => place));
            const said = saysOf(step);
            return { said, early: said.filter(name => !been.has(need(givenAt.get(name), name))) };
        });
        expect(all.filter(({ said }) => said.length > 0).length).toBeGreaterThan(4);
        expect(STEPS.filter((_, i) => all[i]?.early.length !== 0).map(({ id }) => id)).toEqual([]);
    });

    it('MANA-96: each quest says what it gives', () => {
        const { missions } = pack.catalogue;
        expect(missions.filter(({ reward }) => reward === undefined)).toEqual([]);
        expect(SEALS.every(({ reward }) => reward.endsWith(EACH_SEED))).toBe(true);
    });

    it('MANA-97: what was given is told of once it was given, and for good', () => {
        const last = need(moments().at(-1), 'no last step').marks;
        for (const { over, pinId } of GIVEN) {
            expect(isMet(over, new Map()), pinId).toBe(false);
            /* the favours and what lies beside the story end by marks of their own */
            const since = moments().findIndex(({ marks }) => isMet(over, marks));
            if (since < 0) continue;
            expect(
                moments()
                    .slice(since)
                    .filter(({ marks }) => !isMet(over, marks))
                    .map(({ step }) => step.id),
                pinId,
            ).toEqual([]);
            expect(isMet(over, last), pinId).toBe(true);
        }
    });

    it('MANA-94, MANA-96: a fight won and a quest done stay so, whatever the marks pass through', () => {
        const all = new Map<string, Condition>([
            ...FIGHTS.map(({ kind, past }) => [`boss-${kind}`, within(past)] as const),
            ...pack.catalogue.missions.flatMap(({ id, done }) =>
                done ? [[id, done] as const] : [],
            ),
        ]);
        const comeUndone = [...all].filter(([, done]) => {
            const held = moments().map(({ marks }) => isMet(done, marks));
            return held.lastIndexOf(false) > held.indexOf(true) && held.includes(true);
        });
        expect(comeUndone.map(([id]) => id)).toEqual(['seed-1']);
    });

    it('MANA-98: what stands in the way says what moves it, and is open once they have that', () => {
        const openTo = (weapons: readonly string[]): string[] =>
            OBSTACLES.entries
                .filter(({ done }) => {
                    if (!done) return false;
                    const state = { ...stateWith(), inventory: [...weapons] };
                    return (
                        evaluate(done, state, createEvaluationContext(pack.catalogue, state)) ===
                        'met'
                    );
                })
                .map(({ id }) => id);
        expect(OBSTACLES.entries.every(({ needsText }) => needsText)).toBe(true);
        expect(openTo([])).toEqual([]);
        const MOVES: Readonly<Record<string, readonly string[]>> = {
            Sword: ['way-bushes', 'way-switches'],
            Axe: ['way-bushes', 'way-boulders', 'way-figures', 'way-switches'],
            Whip: ['way-posts', 'way-switches'],
        };
        for (const { number, kind, name } of WEAPON_FORMS)
            expect(openTo([weaponId(number)]), name).toEqual(
                MOVES[WEAPONS[kind] ?? ''] ?? ['way-switches'],
            );
    });

    it('MANA-95: a room a step names is the one its spot is in, but for what is told of on the way', () => {
        const ASIDE: Readonly<Record<string, string>> = {
            'step-rope: Lava': 'they have been there, and it says which way to go',
            'step-seasons: Summer': 'on the way round',
            'step-seasons: Autumn': 'on the way round',
            'step-matango: Castle': 'the way to what comes after',
            'step-matango: Bedroom': 'a chest to open now',
            'step-cave: Hollow': 'behind the orb',
            'step-ship: Cabins 2': 'who helps one past the guards',
            'step-ship: Captain’s room': 'after the stores',
            'step-ice: Pool': 'a fight on the way up',
            'step-fire: Pillars': 'an orb on the way',
            'step-number: Cannon': 'the one that flies there, in another place',
            'step-halls: Outside': 'chests to open now',
            'step-invited: Throne room': 'until when what is there can be fetched',
            'step-cellars: Cellars 1': 'a chest to open now',
            'step-throne: Cellars 1': 'a chest to open now',
            'step-throne: Room 1': 'chests to open now',
            'step-moon: Darkness': 'an orb on the way',
            'step-sage: Cave': 'the way there',
            'step-sage: Far end': 'who is met there',
            'step-tree: Hall 3': 'a chest on the way',
            'step-city: Above': 'whom to speak to first',
        };
        const elsewhere = STEPS.flatMap(({ id, title, text, goal, place }) => {
            const spots = goal ? (isWay(goal) ? [goal.map, goal.to] : [goal.map]) : [];
            const rooms = GAZETTEER.find(one => one.id === place)?.parts ?? [];
            const told = PLACES.reduce(
                (all, name) => all.replaceAll(name.toLowerCase(), ''),
                `${title} ${text}`.toLowerCase(),
            );
            return rooms
                .filter(
                    ({ name, map }) =>
                        !spots.includes(map) && RegExp(`\\b${name.toLowerCase()}\\b`).test(told),
                )
                .map(({ name }) => `${id}: ${name}`);
        });
        expect(elsewhere).toEqual(Object.keys(ASIDE));
    });
});

/* who gives something and is neither: by map and event */
const OF_THE_STORY: Readonly<Record<string, string>> = {
    '139 13d': 'the word that ends the step of the seed',
    '142 130': 'the same woman in a scene, before they have been to her',
    '290 1d3': 'the sprite, who comes along',
    '290 1d4': 'the same scene, from the one beside them',
    '38 1da': 'the girl, who comes along',
    '89 2b4': 'the same gift as his king’s',
    '100 532': 'who comes to fetch them after the fight on the bridge',
    '51 2d6': 'the knight, who is in the words of the step',
};

/* each step that an orb of its place has to be answered for */
const ORBS_OF_STEPS: readonly (readonly [step: string, place: string])[] = [
    ['step-lava', 'dwarf-village'],
    ['step-west', 'upper-land'],
    ['step-cave', 'matango-cave'],
    ['step-fire', 'fire-palace'],
    ['step-moon', 'moon-palace'],
    ['step-round', 'tree-palace'],
];

/* the events of the crystal orbs, a spirit each */
const ORB_EVENTS = Array.from({ length: 8 }, (_, i) => 0x350 + i);
/* the spells in the order of their numbers: the Sprite's of a spirit before the Girl's */
const IN_ORDER = SPIRITS.flatMap(({ sprite = [], girl = [] }) => [...sprite, ...girl]);
const LAST_GIFT = 'mana-fortress';
const POST = 0x6f8;
const FIGURES = 0x1ec;
/* what else a blow sets off: skulls, tiles and the like, with any weapon */
const SWITCHES = 9;

const isAt = ({ x, y }: { x: number; y: number }, [px, , py]: readonly number[]): boolean => {
    const [wx, , wy] = toWorld((x + 0.5) * FIELD_PX, (y + 0.5) * FIELD_PX);
    return wx === px && wy === py;
};

/* where the spot is what the rest of the step follows from, and not yet its end */
const LEADS_ON: Readonly<Record<string, string>> = {
    'step-pit': 'the quarrel that ends in the fight below',
    'step-forest': 'the way to the castle, whose lady is met inside',
    'step-return': 'the seed, and then a word with who stands beside it',
    'step-cave': 'the orb that opens the way to the hollow',
    'step-desert': 'the cannon; one is picked up in the sand it lands in',
    'step-southtown': 'the man who lets one into the sewers',
    'step-cellars': 'the guard, and then the fight in the pool',
    'step-throne': 'the way into the throne room, and then the fight on the bridge behind it',
    'step-tasnica': 'the talk before the fight in the same hall',
    'step-round': 'the first of two fights that follow each other',
};

describe.runIf(ROM)('the quests, by the real cartridge', () => {
    let maps: Maps;
    let events: Events;
    beforeAll(() => {
        maps = new Maps(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        events = new Events(maps);
    });

    it(
        'MANA-95: each spot is there as the step comes, and what is done there ends it',
        () => {
            const walked = walkedLayers(maps);
            const gone: string[] = [];
            const open: string[] = [];
            const endless: string[] = [];
            for (const { step, marks } of moments()) {
                const valueOf = (mark: number): number => marks.get(mark) ?? 0;
                const { goal, pin, place, sets, id } = step;
                if (goal && isWay(goal)) {
                    const ways = waysOf(maps, goal.map, walked.get(goal.map) ?? 0, valueOf);
                    if (!ways.some(({ to }) => to.includes(goal.to))) gone.push(id);
                    /* to walk up to it or to come out behind it is the end of it */
                    const [done] = isOver(id);
                    if (!done) endless.push(id);
                    else if (
                        !events.thatTick(done, [goal.map, goal.to]).some(by => by.includes(' '))
                    )
                        open.push(id);
                    continue;
                }
                if (goal) {
                    /* there at once, or as soon as what comes first in the same place is done */
                    const here = GAZETTEER.find(one => one.id === place)?.parts ?? [];
                    const there = maps
                        .things(goal.map)
                        .filter(one => (one.event & EVENT) === goal.event)
                        .some(
                            ({ flag: mark, least, most }) =>
                                (valueOf(mark) >= least && valueOf(mark) <= most) ||
                                events.canBring(
                                    here.map(({ map }) => map),
                                    { mark, least, most },
                                ),
                        );
                    if (!there) gone.push(id);
                    const [done] = isOver(id);
                    if (done && !events.canTick(goal.event, done)) open.push(id);
                    continue;
                }
                const pins = GAZETTEER.filter(one => one.id === (sets ?? place))
                    .flatMap(({ parts }) => parts)
                    .flatMap(part => thingPins(maps, part));
                const spot = need(
                    pins.find(one => one.id === pin),
                    `${id} has no ${pin}`,
                );
                if (spot.hiddenWhen && isMet(spot.hiddenWhen, marks)) gone.push(id);
                if (spot.collectedBy && isMet(spot.collectedBy, marks)) gone.push(`${id}: ticked`);
                const [, on] = (pin ?? '').split('-').map(Number);
                const at = spot.world;
                const byIt = maps.things(need(on, `${id} has no map`)).filter(one => isAt(one, at));
                const [done] = isOver(id);
                expect(byIt.length, id).toBeGreaterThan(0);
                if (done && !byIt.some(one => events.canTick(one.event & EVENT, done)))
                    open.push(id);
            }
            /* the game never saves after the last one */
            expect(endless).toEqual(['step-fortress']);
            expect(gone).toEqual([]);
            expect(open).toEqual(Object.keys(LEADS_ON));
        },
        ALL_MS,
    );

    /* the program's own mark for how far magic may grow, and the sealing of each seed in the order of SEALS */
    const GROWS_BY = 0xfc;
    const SEALING = [0x588, 0x58b, 0x58a, 0x589, 0x58d, 0x58c, 0x58e];
    it('MANA-96: each seed lets magic grow a level further, and the spirits beside them give what is said', () => {
        const LIMIT_AT = 0xd04dcd;
        const LOAD_LIMIT = [0xb9, 0xfb, 0xe1];
        expect(LOAD_LIMIT.map((_, i) => maps.rom.byte(LIMIT_AT + i))).toEqual(LOAD_LIMIT);
        expect(SEALING).toHaveLength(SEALS.length);
        /* the water seed's limit goes up as the sword is first held up to it */
        const raising = [0x204, ...SEALING.slice(1)];
        for (const event of raising)
            expect(raisedBy(maps.rom, event), event.toString(16)).toContain(GROWS_BY);
        for (const { place, reward } of SEALS) {
            const given = new Set(
                GAZETTEER.filter(one => one.id === place)
                    .flatMap(({ parts }) => parts)
                    .flatMap(({ map }) => spellsOn(map).map(({ who }) => who)),
            );
            const says = [
                ...(reward.includes('the Girl') ? [2] : []),
                ...(reward.includes('the Sprite') ? [3] : []),
            ];
            expect([...given].sort(), place).toEqual(says);
        }
    });

    const GIVE_THING = 0x1e;
    const GIVE_SPELLS = 0x39;
    const FIRST_SPIRIT = 0xc8;
    const FIRST_GOOD = 0x40;
    const ordersOn = (map: number): { by: number; bytes: number[] }[] =>
        events.ordersOn(map, new Set([GIVE_THING, GIVE_SPELLS]));
    const spellsOn = (map: number) =>
        ordersOn(map)
            .filter(({ bytes }) => bytes[0] === GIVE_SPELLS)
            .flatMap(({ by, bytes: [, who = 0, slot = 0, mask = 0] }) =>
                SPELLS.filter(
                    one =>
                        one.who === who &&
                        one.index === slot - FIRST_SPIRIT &&
                        (one.mask & mask) !== 0,
                ).map(({ id }) => ({ id, who, by })),
            );

    it(
        'MANA-97: each spell and thing had once is given where its card opens, and nowhere else, from there and back',
        () => {
            const listed = new Set(GIVEN.flatMap(({ items }) => items));
            const found = new Map<string, Set<number>>();
            const givers = new Map<string, number>();
            for (const map of WALKED) {
                const goods = ordersOn(map)
                    .filter(({ bytes }) => bytes[0] === GIVE_THING)
                    .map(({ by, bytes: [, number = 0] }) => ({
                        id: goodId(number - FIRST_GOOD),
                        by,
                    }))
                    .filter(({ id }) => listed.has(id));
                for (const { id, by } of [...goods, ...spellsOn(map)]) {
                    found.set(id, (found.get(id) ?? new Set()).add(map));
                    givers.set(`${id} ${map}`, by);
                }
            }
            /* every spell is given somewhere, and no thing had once is left out */
            expect([...found.keys()].sort()).toEqual([...listed].sort());
            const places = (all: Iterable<number>): string[] => [
                ...new Set([...all].map(map => partOf(map)?.place ?? `map ${map}`)),
            ];
            for (const { items, map } of GIVEN)
                for (const id of items)
                    /* the last gift brings with it whatever of that spirit's magic they had */
                    expect(
                        places(need(found.get(id), id)).filter(
                            place => place !== LAST_GIFT || partOf(map)?.place === LAST_GIFT,
                        ),
                        id,
                    ).toEqual(places([map]));
            /* and a gift marked as one is set off by whoever stands there */
            for (const { map, event } of GIFTS)
                expect(
                    maps.things(map).some(one => (one.event & EVENT) === event),
                    `${map} ${event}`,
                ).toBe(true);
        },
        ALL_MS,
    );

    it('MANA-102: whoever gives a thing or an orb for a weapon does it in the story, or is a favour or a mark of its own', () => {
        const ORB_MARK = [0xb8, 0xc7] as const;
        const GIVES = new Set([GIVE_THING, 0x29]);
        const CHEST = 235;
        const keepers = new Set(STANDS.map(({ map, event }) => `${map} ${event}`));
        const fights = new Set(FIGHTS.flatMap(({ kind, isFrom }) => [kind, isFrom ?? kind]));
        const givers = GAZETTEER.flatMap(({ parts }) => parts).flatMap(({ map }) =>
            maps
                .things(map)
                .filter(({ kind, event }) => {
                    const by = event & EVENT;
                    if (kind === CHEST || fights.has(kind) || keepers.has(`${map} ${by}`))
                        return false;
                    return events
                        .ordersOf(by, GIVES)
                        .some(
                            ([order, one = 0]) =>
                                order === GIVE_THING || (one >= ORB_MARK[0] && one <= ORB_MARK[1]),
                        );
                })
                .map(({ event }) => `${map} ${(event & EVENT).toString(16)}`),
        );
        const marked = new Set(GIFTS.map(({ map, event }) => `${map} ${event.toString(16)}`));
        const steps = new Set(
            STEPS.flatMap(({ goal }) =>
                goal && !isWay(goal) ? [`${goal.map} ${goal.event.toString(16)}`] : [],
            ),
        );
        const left = [...new Set(givers)].filter(one => !marked.has(one) && !steps.has(one));
        expect(left.sort()).toEqual(Object.keys(OF_THE_STORY).sort());
    });

    it('MANA-101: a step that asks for GP says as much as whoever takes it does', () => {
        /* by map and event */
        const ASKED_BY: ReadonlyMap<string, readonly [map: number, event: number]> = new Map([
            ['step-smith', [294, 0x1b0]],
            ['step-show', [297, 0x1cc]],
            ['step-axe', [294, 0x1b0]],
            ['step-upper', [159, 0xce]],
            ['step-desert', [158, 0xd0]],
            ['step-stove', [157, 0xe1]],
            ['step-fire', [156, 0xe0]],
            ['step-number', [157, 0xe1]],
        ]);
        const priced = NEEDED.filter(([, says]) => says instanceof RegExp && says.test('50 GP'));
        expect(priced.map(([id]) => id).sort()).toEqual([...ASKED_BY.keys()].sort());
        for (const [id, [map, event]] of ASKED_BY) {
            const { text } = need(
                STEPS.find(one => one.id === id),
                id,
            );
            const told = [...text.matchAll(/(\d+) GP/g)].map(([, price]) => Number(price));
            const on = [...maps.things(map).map(one => one.event & EVENT), ...listOf(maps, map)];
            expect(on, id).toContain(event);
            expect(told, id).toHaveLength(1);
            expect(events.pricesOf(event), id).toEqual(expect.arrayContaining(told));
        }
        /* a cannon asks one price wherever it stands */
        expect(CANNONS).toHaveLength(7);
        for (const { event } of CANNONS) expect(events.pricesOf(event), `${event}`).toEqual([50]);
    });

    it('MANA-103: each step’s spot has a name, and it tells nobody’s before the story does', () => {
        const spots = GAZETTEER.flatMap(({ parts }) => parts)
            .flatMap(part => thingPins(maps, part))
            .filter(({ kind }) => kind === 'objective');
        expect(spots.length).toBeGreaterThan(STEPS.length / 2);
        const secret = PEOPLE.flatMap(({ name, since }) =>
            name !== undefined && since !== undefined ? [name] : [],
        );
        const wrong = spots.filter(
            ({ label }) =>
                /^(here|man|woman)?$/i.test(label) || secret.some(name => label.includes(name)),
        );
        expect(wrong.map(({ id, label }) => `${id} ${label}`)).toEqual([]);
        /* who comes along is called by nothing but how they look until then: the event in `OF_THE_STORY` */
        const COMES_ALONG = [
            ['Sprite', 'step-show'],
            ['Girl', 'step-forest'],
        ] as const;
        const tooSoon = COMES_ALONG.flatMap(([name, until]) =>
            STEPS.slice(0, STEPS.findIndex(({ id }) => id === until) + 1)
                .map(({ goal }) => spots.find(({ id }) => goal && id === goalPin(goal))?.label)
                .filter(label => label && RegExp(`\\b${name}\\b`, 'i').test(label)),
        );
        expect(tooSoon).toEqual([]);
        /* the app draws "Next" alone where the name has a place's in it that they haven't been to */
        const places = GAZETTEER.map(({ name }) => name.replace(/^The /, '').toLowerCase());
        const held = spots.filter(({ label }) =>
            places.some(place => label.toLowerCase().includes(place)),
        );
        expect(held.map(({ id, label }) => `${id} ${label}`)).toEqual([]);
    });

    it('MANA-101: a step says to take the whip where there are posts, and nowhere else', () => {
        const walked = walkedLayers(maps);
        const withPosts = GAZETTEER.filter(({ parts }) =>
            parts.some(({ map }) =>
                struckOn(maps, map, walked.get(map) ?? 0).some(({ event }) => event === POST),
            ),
        ).map(({ id }) => id);
        const says = STEPS.filter(({ text }) => /\bwhip\b/.test(text)).map(({ id }) => id);
        const wants = STEPS.filter(({ place }) => withPosts.includes(place)).map(({ id }) => id);
        /* found here */
        const FOUND_AT = 'step-witch';
        /* before they have it, and by the door at the top */
        const WITHOUT = ['step-forest', 'step-tree'];
        expect(says.filter(id => id !== FOUND_AT)).toEqual(
            wants.filter(id => !WITHOUT.includes(id)),
        );
    });

    it('MANA-101: a step needs each spell that an orb of its place asks for', () => {
        const first = new Map(ORBS_OF_STEPS);
        const orbs = GAZETTEER.flatMap(({ id, parts }) =>
            parts.flatMap(({ map }) =>
                maps
                    .things(map)
                    .filter(({ kind }) => kind === ORB)
                    .map(({ event }) => [id, ORBS.get(event & EVENT)] as const),
            ),
        );
        const asked = [...first].map(([step, place]) => [
            step,
            [...new Set(orbs.filter(([at]) => at === place).map(([, spirit]) => spirit))].sort(),
        ]);
        /* one is told of before they can have met that spirit, so its words alone say it */
        const IN_WORDS: Readonly<Record<string, readonly [spirit: string, says: RegExp]>> = {
            'step-moon': ['Lumina', /cast the light spirit’s magic on the crystal orb/],
        };
        const told = [...first].map(([step]) => {
            const { needs = [], text = '' } = STEPS.find(({ id }) => id === step) ?? {};
            const [spirit, says] = IN_WORDS[step] ?? [];
            return [
                step,
                [
                    ...needs.map(spell => SPELLS.find(({ id }) => id === spell)?.spirit),
                    ...(says?.test(text) ? [spirit] : []),
                ].sort(),
            ];
        });
        expect(told).toEqual(asked);
        /* and no orb is left that no step is done by */
        expect(orbs.filter(([at]) => ![...first.values()].includes(at))).toEqual([]);
    });

    it('MANA-98: a blow does to each field what is said, and each crystal orb answers to one spirit', () => {
        const LOOKS = 0xd01000;
        const LOOK_BYTES = 12;
        /* the shape a weapon has in hand is its kind */
        for (const { number, kind } of WEAPON_FORMS)
            expect(maps.rom.byte(LOOKS + number * LOOK_BYTES), `${number}`).toBe(kind);
        const [CLEARED, STRUCK, SOLID] = [0xc, 0xf, 3];
        const walked = walkedLayers(maps);
        const cleared = new Set<number>();
        const struck = new Set<number>();
        for (const { map } of GAZETTEER.flatMap(({ parts }) => parts)) {
            const which = walked.get(map);
            const layer = which === undefined ? null : maps.layers(map, () => 0)[which];
            if (!layer || which === undefined) continue;
            const grounds = maps.grounds(map, which);
            for (let i = 0; i < layer.across * layer.down; i++) {
                const at = Math.floor(i / layer.across) * SHEET + (i % layer.across);
                const block = (layer.fields[at] ?? 0) * 4;
                const [floor, does, more] = [0, 2, 3].map(n => grounds[block + n] ?? 0);
                if (floor === undefined || does === undefined || more === undefined) continue;
                if ((floor & 7) !== SOLID) continue;
                if (does >> 4 === CLEARED) cleared.add(does & 15);
                if (does >> 4 === STRUCK) struck.add((more << 4) | (does & 15));
            }
        }
        /* 1: the sword alone, which turns a stone face round and clears no way; 2: the axe; 8: either */
        expect([...cleared].sort()).toEqual([1, 2, 8]);
        /* the posts ask for the whip and the figures for the axe; the rest take any weapon */
        const IS_SAME = 0x4e;
        const IN_HAND = 0xe4;
        const asked = [...struck].flatMap(event =>
            events
                .ordersOf(event, new Set([IS_SAME]))
                .filter(([, who, what]) => who === 0 && what === IN_HAND)
                .map(([, , , kind = 0]) => [event, WEAPONS[kind]]),
        );
        expect(struck.size).toBe(asked.length + SWITCHES);
        expect(Object.fromEntries(asked)).toEqual({ [POST]: 'Whip', [FIGURES]: 'Axe' });
        /* each orb asks for the spells of one spirit */
        const AT_LEAST = 0x49;
        const LAST_CAST = 0x81;
        const answers = ORB_EVENTS.map(event => {
            const bounds = events
                .ordersOf(event, new Set([AT_LEAST]))
                .filter(([, , what]) => what === LAST_CAST)
                .map(([, , , spell = 0]) => spell);
            const lowest = Math.min(...bounds);
            /* under the very first spell there is nothing to ask for */
            const first = lowest === 1 ? 0 : lowest;
            /* the highest asked for is the first that does nothing */
            return Array.from({ length: Math.max(...bounds) - first }, (_, i) => first + i);
        });
        expect(answers.map(all => all.map(spell => IN_ORDER[spell]))).toEqual([
            ['Earth Slide', 'Gem Missile', 'Speed Down'],
            ['Freeze', 'Acid Storm', 'Energy Absorb'],
            ['Air Blast', 'Thunderbolt', 'Silence'],
            ['Fireball', 'Exploder', 'Lava Wave'],
            ['Lucent Beam'],
            ['Evil Gate', 'Dark Force', 'Dispel Magic'],
            ['Change Form', 'Magic Absorb', 'Lunar Magic'],
            ['Sleep Flower', 'Burst'],
        ]);
        /* and one spell only asks the orb which it wants */
        for (const event of ORB_EVENTS) {
            const [asking] = events
                .ordersOf(event, new Set([IS_SAME]))
                .filter(([, , what]) => what === LAST_CAST);
            expect(IN_ORDER[need(asking, 'asks nothing')[3] ?? 0]).toBe('Analyzer');
        }
    });
});
