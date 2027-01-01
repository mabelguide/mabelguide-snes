import type { RecordedCount } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import hintFile from '../registry/games/secret-of-mana/hints.json';
import { FIRST_BOSS, FIRST_HERO, HELPERS, TOLD_FOES } from './foe-places.js';
import { FOE_NAMES } from './foe-names.js';
import { foeKey } from './actor-keys.js';
import { foeNotes } from './foes.js';
import { GAZETTEER, type Part } from './gazetteer.js';
import { SEALS } from './guide.js';
import type { Maps } from './maps.js';
import { SPELLS, WEAPONS } from './names.js';
import { pack } from './pack.js';
import { PEOPLE } from './people.js';
import { foePictures } from './pictures.js';
import { floorBeyond } from './place-map.js';
import { thingPins } from './thing-pins.js';

import { STEPS, type Step } from './steps.js';
import { goodId } from './things.js';
import { Events, WALKED } from './ticked-by.fixtures.js';
import { FIGURES, LOCKED_WAYS, ORB, roomThings, SEWERS, struckOn } from './usables.js';
import { walkedLayers, waysOverTime } from './ways.js';
import { squareMaps } from './world.js';

/*
 * How many of each thing the game has, and how many of them the pack does: the numbers support.json gives
 * where the sdk's own count can't. What the cartridge says is asked of the cartridge.
 */

/* with more missing than this the first ten are named */
const ALL_NAMED = 120;
const FIRST_NAMED = 10;

/* "Mech Rider (2)" for the second of a name */
function numbered(names: readonly string[]): string[] {
    return names.map((name, i) => {
        const nth = names.slice(0, i + 1).filter(other => other === name).length;
        return nth === 1 ? name : `${name} (${nth})`;
    });
}

/** So many of so many, and the names of those it lacks. `from` is where the game's own total comes from. */
export function share<T>(
    all: readonly T[],
    { has, name, from }: { has: (one: T) => boolean; name: (one: T) => string; from?: string },
): RecordedCount {
    const names = numbered(all.map(name));
    const missing = names.filter((_, i) => !has(need(all[i], 'no such row')));
    const told = missing.length > ALL_NAMED ? missing.slice(0, FIRST_NAMED) : missing;
    return {
        have: all.length - missing.length,
        of: all.length,
        ...(from === undefined ? {} : { from }),
        ...(told.length > 0 ? { missing: told } : {}),
    };
}
const every = (count: number, from?: string): RecordedCount => ({
    have: count,
    of: count,
    ...(from === undefined ? {} : { from }),
});
/** A list written out: what of it the app has, and what not. */
const written = (has: readonly string[], hasNot: readonly string[], from?: string): RecordedCount =>
    share([...has, ...hasNot], {
        has: one => has.includes(one),
        name: one => one,
        ...(from === undefined ? {} : { from }),
    });

const MAPS_TOLD =
    'The maps of the cartridge that one walks on in the story, sorted into places by us';
const PARTS = GAZETTEER.flatMap(({ name, parts }) => parts.map(part => ({ ...part, in: name })));
const placeOf = (map: number): string | undefined => PARTS.find(part => part.map === map)?.place;
const isNumbered = ({ name }: Part): boolean => /\d$/.test(name);
const WITH_FLOORS = GAZETTEER.filter(({ parts }) => parts.length > 1);
const steps = (pack.catalogue.walkthrough?.chapters ?? []).flatMap(({ steps: all }) => all);
const items = pack.catalogue.items;
const pageOf = (id: string) =>
    (pack.catalogue.reference ?? []).find(page => page.id === id)?.entries ?? [];
const MOVES = [...pageOf('magic'), ...pageOf('blows')];
const guide = new Map((pack.catalogue.itemGuide ?? []).map(entry => [entry.item, entry]));
/* the girl and the sprite have one spell of the same name */
const WHO = { 2: 'the Girl', 3: 'the Sprite' } as const;
const SPELL_NAMES = SPELLS.map(({ label, who }) =>
    SPELLS.filter(other => other.label === label).length > 1 ? `${label} of ${WHO[who]}` : label,
);
const hasPin = (id: string): boolean => (guide.get(id)?.pins ?? []).length > 0;
const whereOf = (id: string): string => guide.get(id)?.where ?? '';
const isNowhere = (id: string): boolean => whereOf(id).startsWith('We found nothing');
const KEPT = [
    'Money',
    'How many of each thing',
    'Orbs found for each weapon',
    'How far each weapon is forged',
    'Experience to the next level',
];

const WHIP = /\bwhip\b/i;
const GP = /\d GP\b/;
/** Each step that can't be done without something, and what of it tells of that. */
export const NEEDED: readonly (readonly [step: Step['id'], says: RegExp | string])[] = [
    ['step-smith', GP],
    ['step-show', GP],
    ['step-axe', GP],
    ['step-forest', /\baxe\b/i],
    ['step-lava', 'spell-3-1-0'],
    ['step-earth', WHIP],
    ['step-thieves', goodId(6)],
    ['step-upper', GP],
    ['step-west', 'spell-3-3-0'],
    ['step-cave', 'spell-3-0-0'],
    ['step-cave', WHIP],
    ['step-desert', GP],
    ['step-stove', GP],
    ['step-ice', WHIP],
    ['step-fire', GP],
    ['step-fire', 'spell-3-2-0'],
    ['step-fire', 'spell-3-1-0'],
    ['step-fire', WHIP],
    ['step-number', GP],
    ['step-southtown', /\bnumber\b/],
    ['step-dark', WHIP],
    ['step-light', /\bkey\b/],
    ['step-moon', /light spirit’s magic/],
    ['step-sage', WHIP],
    ['step-round', 'spell-3-6-0'],
    ['step-round', 'spell-3-4-0'],
    ['step-round', WHIP],
    ['step-fortress', WHIP],
];

const stepOf = (id: Step['id']): Step =>
    need(
        STEPS.find(one => one.id === id),
        id,
    );
const tellsOf = ({ needs, text }: Step, says: RegExp | string): boolean =>
    typeof says === 'string' ? (needs?.includes(says) ?? false) : says.test(text);

/** What the pack alone settles, by the feature of the support list. */
export const ofPack = (): Record<string, RecordedCount> => ({
    'map.render': every(PARTS.length + 1),
    'map.outline': every(PARTS.length + 1),
    'map.closeUp': every(PARTS.length + 1),
    'map.rotate': every(PARTS.length + 1),
    /* a straight line to the spot, on each: no way one can walk */
    'map.routes': every(PARTS.length + 1),
    'map.floors': every(WITH_FLOORS.length),
    'map.floorNames': share(
        WITH_FLOORS.flatMap(({ name, parts }) => parts.map(part => ({ ...part, in: name }))),
        { has: part => !isNumbered(part), name: part => `${part.in}: ${part.name}` },
    ),
    'map.wholeMap': share(GAZETTEER, {
        has: ({ parts }) => parts.length === 1,
        name: ({ name }) => name,
        from: MAPS_TOLD,
    }),
    'map.everyArea': every(GAZETTEER.length, MAPS_TOLD),
    'map.areaNames': { have: 0, of: 1, missing: ['The World from Above'] },
    'map.pointsOfInterest': written(
        ['Shops', 'Inns', 'Smiths', 'Cannons', 'Where the dragon can land'],
        ['Where one can save with nobody there: three spots in the Pure Land'],
        'Who or what on the maps of the cartridge sells, lets, forges, shoots, lands or saves',
    ),
    'map.nextMarked': share(steps, {
        has: ({ pinId }) => pinId !== undefined,
        name: ({ title }) => title,
    }),
    'items.carried': every(
        items.length,
        'The lists of things, clothes, weapons and spells on the cartridge',
    ),
    'items.equipment': every(
        4,
        'Head, body, arms and the weapon in hand, as the rings of the game have them',
    ),
    'items.counts': written(
        KEPT,
        ['Skill with each weapon', 'How strong the magic of each spirit has grown'],
        'The rings, the shops and the two level pages of the game',
    ),
    'items.vitals': written(
        ['HP', 'MP'],
        ['The gauge that fills again after each blow'],
        'What the game shows of each of the three',
    ),
    'items.gamePictures': every(items.length),
    'items.details': share(items, {
        has: ({ id }) => guide.get(id)?.summary !== undefined,
        name: ({ label }) => label,
    }),
    'items.whereToFind': share(items, {
        has: ({ id }) => guide.get(id)?.where !== undefined && !isNowhere(id),
        name: ({ label }) => label,
    }),
    /* a weapon forged as far as it goes is counted too, though any smith made it and none has more to do with it */
    'items.showOnMap': share(items, {
        has: ({ id }) => hasPin(id),
        name: one => one.label,
    }),
    /* what it says is in its needs or its words; `quests.test.ts` asks the cartridge for the whip and the spells */
    'missions.requirements': share([...new Set(NEEDED.map(([id]) => id))], {
        has: id => NEEDED.every(([step, says]) => step !== id || tellsOf(stepOf(id), says)),
        name: id => stepOf(id).title,
        from: 'The steps that ask for GP, a spell, the whip, the axe, a rope, a key or a number',
    }),
    'missions.side': every(
        pack.catalogue.missions.length,
        'The seeds, and whoever on the maps gives something beside the story',
    ),
    'missions.main': { have: pack.catalogue.walkthrough?.chapters.length ?? 0 },
    'missions.walkthrough': share(steps, {
        has: ({ done }) => done !== undefined,
        name: ({ title }) => title,
    }),
    'missions.stepPictures': share(steps, {
        has: ({ shows }) => shows !== undefined,
        name: ({ title }) => title,
    }),
    'missions.collectibles': written(
        ['Mana Seeds', 'Chests'],
        ['Weapon orbs'],
        'What the save counts or ticks of things to find',
    ),
    'missions.showOnMap': share([...steps, ...pack.catalogue.missions], {
        has: one =>
            ('pinId' in one ? one.pinId : 'pins' in one ? one.pins : undefined) !== undefined,
        name: ({ title }) => title,
    }),
    'missions.rewards': share(pack.catalogue.missions, {
        has: ({ reward }) => reward !== undefined,
        name: ({ title }) => title,
    }),
    'ref.waysOn': every(
        pageOf('in-the-way').length,
        'What a blow does to each field of the maps, and what the crystal orbs answer to',
    ),
    'ref.controls': written(
        ['The D-pad', 'A', 'B', 'X', 'Y', 'L', 'R', 'Start', 'Select'],
        [],
        'The buttons pressed one by one in the running game, and its own page of them',
    ),
    'ref.moves': share(
        [
            ...SPELLS.map(({ id }, i) => ({ id: `cast-${id}`, name: SPELL_NAMES[i] ?? id })),
            ...WEAPONS.map((weapon, i) => ({
                id: `blow-${i}`,
                name: `The charged blows of the ${weapon}`,
            })),
        ],
        {
            has: ({ id }) => MOVES.some(entry => entry.id === id),
            name: ({ name }) => name,
            from: 'The list of spells on the cartridge, and the eight kinds of weapon',
        },
    ),
    'ref.moveButtons': share(MOVES, {
        /* how a spell is cast names its ring and spirit, and no button */
        has: ({ id }) => id.startsWith('blow-'),
        name: ({ title }) => title,
    }),
    'ref.people': share(
        ['Hero', 'Girl', 'Sprite', ...new Set(PEOPLE.flatMap(({ name }) => name ?? []))],
        {
            has: one => pageOf('people').some(({ title }) => title === one),
            name: one => one,
            from: 'Those who stand on a map of the cartridge and whom a scene gives a name, and the three',
        },
    ),
    'ref.controllerPicture': share(
        pageOf('controls').flatMap(({ rows = [] }) => rows),
        { has: ({ buttons = [] }) => buttons.length > 0, name: ({ detail }) => detail },
    ),
    'ref.storySoFar': share(pageOf('so-far'), {
        has: ({ revealWhen }) => revealWhen !== undefined,
        name: ({ title }) => title,
    }),
    'ref.onScreen': written(
        ['Faces', 'Who is led', 'HP', 'The gauge', 'Words at the top', 'The rings'],
        [],
        'What the running game was seen to show while one walks and fights',
    ),
    'ref.fillsInAsYouPlay': every(TOLD_FOES.size),
    'chat.knowsYourGame': every(4),
    'chat.hints': share(steps, {
        has: ({ id }) => hintFile.hints.some(hint => hint.id === `hint-${id}`),
        name: ({ title }) => title,
    }),
});

/* its list is another map's, or none */
const NO_LIST = 243;
/** Everybody the game has as a boss: what comes into a fight with one isn't counted. */
export const BOSSES: readonly number[] = Array.from(
    { length: FIRST_HERO - FIRST_BOSS },
    (_, i) => i + FIRST_BOSS,
).filter(kind => !HELPERS.includes(kind));
const ofBosses = (has: (kind: number) => boolean): RecordedCount =>
    share(BOSSES, {
        has,
        name: kind => FOE_NAMES[kind] ?? `Boss ${kind}`,
        from: 'The names and numbers of the enemies on the cartridge, and who stands on its maps',
    });

/** What only the cartridge settles. */
export function ofCartridge(maps: Maps): Record<string, RecordedCount> {
    const drawn = PARTS.filter(({ map }) => map !== NO_LIST);
    const pins = drawn.flatMap(part => thingPins(maps, part).map(pin => ({ ...pin, part })));
    const ofKind = (category: string) => pins.filter(pin => pin.category === category);
    const picked = [...ofKind('chests'), ...SEALS, ...ofKind('orbs')];
    const layers = walkedLayers(maps);
    const ways = drawn.flatMap(part =>
        waysOverTime(maps, part.map, layers.get(part.map) ?? 0).flatMap(way => {
            /* a map in no place, a scene's, is named by nobody: the Map leaves it out as well */
            const to = [...new Set(way.to.flatMap(map => placeOf(map) ?? []))];
            return to.length === 0 ? [] : [{ part, to, way, first: way.to[0] }];
        }),
    );
    const between = ways.filter(({ part, to }) => to.length > 1 || to[0] !== part.place);
    /* one that comes out on the floor it starts from goes between no floors */
    const inside = ways.filter(
        ({ part, to, first }) => to.length === 1 && to[0] === part.place && first !== part.map,
    );
    const { actors } = foeNotes(maps);
    const pictured = new Set(
        foePictures(maps.rom).map(output => output.kind === 'image' && output.id),
    );
    const marked = new Set(ofKind('bosses').map(({ label }) => label));
    /* on the Map two of one name are one: the three Mech Riders */
    const ofNames = (has: (kinds: readonly number[]) => boolean): RecordedCount => {
        const names = [...new Set(BOSSES.map(kind => FOE_NAMES[kind] ?? `Boss ${kind}`))];
        return share(names, {
            has: name => marked.has(name) && has(BOSSES.filter(kind => FOE_NAMES[kind] === name)),
            name: name => name,
            from: 'The names of the 38 bosses on the cartridge, three of whom share one',
        });
    };
    const events = new Events(maps);
    const layerOf = (map: number): 0 | 1 => layers.get(map) ?? 0;
    /* a floor that moves a piece of its own room, and isn't told of */
    const moves = ({ map }: Part): boolean => {
        const pieces = new Set(maps.list(map).map(({ flag }) => flag));
        return [...events.movedByFloor(map)].some(mark => mark > 0 && pieces.has(mark));
    };
    /* the map with no list of its own as well: its post is in its ground */
    const usable = PARTS.filter(
        part => roomThings(maps, part, layerOf(part.map)).length > 0 || moves(part),
    );
    const shuts = [
        ...drawn.flatMap(part =>
            maps
                .things(part.map)
                .filter(
                    ({ kind, event }) =>
                        kind === ORB ||
                        (part.map === SEWERS.map && (event & 0x7ff) === SEWERS.event),
                )
                .map(({ x, y }) => ({ part, x, y })),
        ),
        ...drawn.flatMap(part =>
            struckOn(maps, part.map, layerOf(part.map))
                .filter(({ event }) => event === FIGURES)
                .map(() => ({ part, x: -1, y: -1 })),
        ),
        ...LOCKED_WAYS.map(({ map }) => ({
            part: need(
                drawn.find(one => one.map === map),
                `map ${map}`,
            ),
            x: -1,
            y: -1,
        })),
    ];
    const marksOn = (map: number): number =>
        pins.filter(({ part, category }) => part.map === map && category === 'locks').length +
        LOCKED_WAYS.filter(
            one =>
                one.map === map &&
                ways.some(({ part, way }) => part.map === map && way.to.includes(one.to)),
        ).length;
    const landed = new Set(squareMaps(maps.rom).map(placeOf));
    return {
        'map.overworld': share(GAZETTEER, {
            has: ({ id }) => landed.has(id),
            name: ({ name }) => name,
            from: MAPS_TOLD,
        }),
        /* who sells, lets or forges is drawn as they are; who has a gift keeps our sign, for they may be a secret */
        'map.peoplePictures': share(
            [
                ...new Map(
                    pins.filter(({ kind }) => kind === 'npc').map(pin => [pin.label, pin]),
                ).values(),
            ],
            { has: ({ notes }) => notes !== undefined, name: ({ label }) => label },
        ),
        'map.lockedDoors': share(shuts, {
            has: ({ part }) =>
                marksOn(part.map) === shuts.filter(other => other.part === part).length,
            name: ({ part }) => `${part.in}: ${part.name}`,
            from: 'What lets one by only for a spell, a thing, a word or the Axe, on the maps of the cartridge',
        }),
        'chat.roomThings': share(usable, {
            has: part => roomThings(maps, part, layerOf(part.map)).length > 0,
            name: part => `${part.in}: ${part.name}`,
            from: 'The maps with an orb, a field that answers to a blow, or a floor that moves a piece of the room',
        }),
        'map.items': every(
            picked.length,
            'The chests and the Mana Seeds that stand on the maps of the cartridge',
        ),
        /* an orb's chest gets no tick: opened early, it stands on the Map until later orbs are found */
        'map.clearsFound': share(picked, {
            has: pin => !('category' in pin) || pin.collectedBy !== undefined,
            name: pin =>
                'part' in pin ? `${pin.label}, ${pin.part.in}: ${pin.part.name}` : pin.title,
        }),
        'map.exits': share(between, {
            has: ({ to }) => to.length === 1,
            name: ({ part }) => `A way on, ${part.in}: ${part.name}`,
            from: 'The doors of the cartridge, by the maps they stand on and lead to',
        }),
        'map.stairLinks': share(inside, {
            has: ({ part, way }) => floorBeyond(part, way, null) !== null,
            name: ({ part, first }) =>
                `${part.in}: ${part.name} to ${PARTS.find(({ map }) => map === first)?.name ?? ''}`,
        }),
        /* one is drawn where the fight is, so its map has to be one of ours */
        'map.bosses': ofNames(() => true),
        'map.bossPictures': ofNames(kinds => kinds.every(kind => pictured.has(foeKey(kind)))),
        'map.bossTips': ofNames(kinds => kinds.every(kind => Boolean(actors[foeKey(kind)]?.tip))),
        'ref.bosses': ofBosses(kind => actors[foeKey(kind)]?.name !== undefined),
        'ref.bossPictures': ofBosses(kind => pictured.has(foeKey(kind))),
    };
}

/**
 * Who of those a scene names stands on a map. The sdk counts the marks that stay where they are, and these are
 * marked as they come near, so the record gives the number in words.
 */
export function namedOnMaps(maps: Maps): RecordedCount {
    const stood = new Set(WALKED.flatMap(map => maps.things(map).map(({ kind }) => kind)));
    const named = PEOPLE.filter(({ name }) => name !== undefined);
    return share([...new Set(named.map(({ name }) => name ?? ''))], {
        has: one => named.some(({ name, kind }) => name === one && stood.has(kind)),
        name: one => one,
    });
}
