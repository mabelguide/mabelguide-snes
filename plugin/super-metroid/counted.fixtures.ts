import type { Condition, GameState, RecordedCount } from '@mabelguide/sdk';
import hintFile from '../registry/games/super-metroid/hints.json';
import { share } from '../earthbound/counted.fixtures.js';
import { PLACED } from './addresses.js';
import { roomsIn } from './area-map.js';
import { doorsNamed } from './blocks.js';
import { ENEMIES } from './enemy-list.js';
import { BOSSES } from './foes.js';
import { GEAR } from './items.js';
import { FOUND_LISTS } from './kinds.js';
import { MISSIONS, OPTIONAL_BOSSES } from './missions.js';
import { pack } from './pack.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { PLACES } from './places.js';
import type { Rom } from './rom.js';
import { doorIn } from './pins.js';
import { findRooms, placedIn, type Placed, type Room } from './rooms.js';
import { STEPS } from './walkthrough.js';
import { WANTS } from './wants.js';

/*
 * How many of each thing the game has, and how many of them the pack does: the numbers support.json gives where the
 * sdk's own count can't. What the cartridge says is asked of the cartridge.
 */

const every = (count: number, from?: string): RecordedCount => ({
    have: count,
    of: count,
    ...(from === undefined ? {} : { from }),
});
/** A list written out: what of it the app has, and what not. */
const written = (has: readonly string[], hasNot: readonly string[], from: string): RecordedCount =>
    share([...has, ...hasNot], { has: one => has.includes(one), name: one => one, from });

const pageOf = (id: string) => pack.catalogue.reference.find(page => page.id === id)?.entries ?? [];
const steps = (pack.catalogue.walkthrough?.chapters ?? []).flatMap(chapter => chapter.steps);
const nameOf = ({ title }: { readonly title: string }): string => title;
const waits = ({ revealWhen }: { readonly revealWhen?: Condition | undefined }): boolean =>
    revealWhen !== undefined;

/* they hurt and can't be fought: no page, and no mark on the Map */
const NO_PAGE: readonly string[] = [
    'The crushers',
    'The jets of fire',
    'The flames that rise',
    'The stones out of the lava',
    'The sparks',
    'The stone that rolls',
    'One that lets go by itself, in the last area',
];
const KINDS_TOLD =
    'The kinds that stand in a room of the cartridge and can hurt her: bosses, and parts of another, are left out';
const THE_BOSSES = 'The bosses whose defeat the save marks, by the cartridge';

/** What the pack alone settles, by the feature of the support list. */
export const ofPack = (): Record<string, RecordedCount> => {
    const areas = every(PLACES.length, 'The areas the cartridge has rooms of');
    const drawings = every(PLACES.length);
    const gear = every(GEAR.length);
    const bosses = every(BOSSES.length, THE_BOSSES);
    const foes = every(ENEMIES.length + BOSSES.length);
    return {
        'map.everyArea': areas,
        'map.wholeMap': areas,
        'map.render': drawings,
        'map.outline': drawings,
        'map.rotate': drawings,
        'map.fogOfWar': drawings,
        /* a straight line to the spot, on each: no way she can walk */
        'map.routes': drawings,
        'map.enemyTips': share(ENEMIES, { has: ({ tip }) => tip !== '', name: ({ name }) => name }),
        'map.bosses': bosses,
        'map.bossTips': bosses,
        'map.bossPictures': bosses,
        'map.nextMarked': share(steps, { has: ({ pinId }) => pinId !== undefined, name: nameOf }),
        'items.carried': every(GEAR.length, 'The bits of what she owns, and of her beams, in the save'),
        'items.equipment': every(GEAR.length, 'What the game’s own pause screen can switch off'),
        'items.counts': written(
            ['Energy', 'Reserve energy', 'Missiles', 'Super Missiles', 'Power Bombs'],
            [],
            'What the game counts over play and on its pause screen',
        ),
        'items.vitals': written(['Energy', 'Reserve energy'], [], 'The gauges the game draws'),
        'items.gamePictures': gear,
        'items.details': gear,
        'items.whereToFind': gear,
        'items.showOnMap': gear,
        'missions.main': { have: pack.catalogue.walkthrough?.chapters.length ?? 0 },
        'missions.walkthrough': share(steps, { has: ({ done }) => done !== undefined, name: nameOf }),
        'missions.side': written(
            MISSIONS.map(nameOf),
            ['Be quick about it'],
            'The fights that can be left out, and what the ending goes by: how much was found, the friends and the time',
        ),
        'missions.optionalBosses': every(
            OPTIONAL_BOSSES.length,
            'The fights that no way to the end needs, by the cartridge’s doors; the first statue is a step',
        ),
        'missions.requirements': every(
            STEPS.filter(({ id }) => WANTS[id] !== undefined).length,
            'The steps whose way asks for a thing: the doors by the cartridge, the rest judged by us',
        ),
        'missions.collectibles': every(
            FOUND_LISTS.length,
            'The kinds of thing that the cartridge has more than one of',
        ),
        'missions.showOnMap': share(
            [
                ...steps.map(({ title, pinId }) => ({ title, isOnMap: pinId !== undefined })),
                ...MISSIONS.map(({ title, pins = [] }) => ({ title, isOnMap: pins.length > 0 })),
            ],
            { has: ({ isOnMap }) => isOnMap, name: nameOf },
        ),
        'ref.controls': written(
            ['The D-pad', 'A', 'B', 'X', 'Y', 'L', 'R', 'Start', 'Select'],
            [],
            'The buttons of the pad, each with a use in a new game',
        ),
        'ref.controllerPicture': share(
            pageOf('controls').flatMap(({ rows = [] }) => rows),
            { has: ({ buttons = [] }) => buttons.length > 0, name: ({ detail }) => detail },
        ),
        'ref.onScreen': written(
            [
                'Tanks',
                'Energy',
                'Missiles',
                'Super missiles',
                'Power bombs',
                'The map around you',
                'What you fire',
                'Two empty places',
                'AUTO',
            ],
            [],
            'What the game draws over play',
        ),
        'ref.moves': written(
            pageOf('tricks').map(nameOf),
            ['Walking backwards, which the game’s own options switch on'],
            'The moves that take more than one button and that the game never tells of, as far as we know them',
        ),
        /* in words on each, and drawn on none */
        'ref.moveButtons': share(pageOf('tricks'), {
            has: ({ rows = [] }) => rows.some(({ buttons = [] }) => buttons.length > 0),
            name: nameOf,
        }),
        'ref.enemies': written(
            ENEMIES.map(({ name }) => name),
            NO_PAGE,
            KINDS_TOLD,
        ),
        'ref.bosses': bosses,
        'ref.bossPictures': bosses,
        'ref.enemyWeaknesses': foes,
        'ref.storySoFar': share(pageOf('so-far'), { has: waits, name: nameOf }),
        'ref.people': every(pageOf('who').length, 'Whom the story has a hand in, chosen by us'),
        'ref.waysOn': written(
            pageOf('doors').map(({ title }) => `${title} doors`),
            [
                'Gates that a shot opens',
                'Blocks that a bomb breaks',
                'Blocks that a power bomb breaks',
                'Blocks that a missile breaks',
                'Blocks to run through',
                'Blocks to hook on',
                'Heat',
                'Deep water',
            ],
            'The kinds of door, block and ground that stop her, sorted by us',
        ),
        'ref.fillsInAsYouPlay': share(
            [...pageOf('so-far'), ...pageOf('who'), ...pageOf('how-to-play'), ...pageOf('tricks')],
            { has: waits, name: nameOf },
        ),
        /* her place, what she holds, her counts, and the step that is next */
        'chat.knowsYourGame': every(4),
        'chat.hints': share(steps, {
            has: ({ id }) => hintFile.hints.some(hint => hint.id === `hint-${id}`),
            name: nameOf,
        }),
    };
};

/** What shuts the way in a room and has no mark: the gates, and the doors that only another state of the room has. */
function shutWithoutMark(rom: Rom, { state, states }: Room): { label: string; isMarked: boolean }[] {
    const spot = ({ x, y }: Placed): string => `${x}-${y}`;
    const marked = new Set(
        placedIn(rom, state)
            .filter(thing => doorIn(thing).length > 0)
            .map(spot),
    );
    const ever = new Map(
        states.flatMap(one => placedIn(rom, one)).map(thing => [`${thing.id} ${spot(thing)}`, thing]),
    );
    const gates = [...ever.values()].filter(({ id }) => id === PLACED.gate).map(() => 'Gate');
    const doors = new Map(
        [...ever.values()]
            .filter(thing => !marked.has(spot(thing)))
            .flatMap(thing =>
                doorIn(thing).map(({ named }): [string, string] => [
                    spot(thing),
                    `${named.label} of a room in its other state`,
                ]),
            ),
    );
    return [...gates, ...doors.values()].map(label => ({ label, isMarked: false }));
}

/** What only the cartridge settles. */
export function ofCartridge(rom: Rom): Record<string, RecordedCount> {
    const everyRoom = findRooms(rom, doorsNamed);
    const rooms = PLACES.flatMap((place, area) =>
        roomsIn(rom, area, everyRoom).map(drawn => ({ ...drawn, place })),
    );
    const pins = rooms.flatMap(room => room.pins);
    const ofCategory = (...kinds: readonly string[]) =>
        pins.filter(({ category }) => category !== undefined && kinds.includes(category));
    const found = ofCategory(PIN_CATEGORIES.items, PIN_CATEGORIES.tanks, PIN_CATEGORIES.ammo);
    const doors = ofCategory(PIN_CATEGORIES.doors);
    const spots = new Set(
        ofCategory(PIN_CATEGORIES.stations, PIN_CATEGORIES.refills).map(({ label }) => label),
    );
    return {
        'map.secretAreasHidden': every(
            rooms.filter(({ listed }) => listed.isHidden).length,
            'The rooms that no map station of the cartridge shows',
        ),
        'map.roomsLeft': share(rooms, {
            has: ({ listed, place }) => listed.isRecorded && place.id !== 'ceres',
            name: ({ place }) => `A room, ${place.name}`,
        }),
        'map.items': every(found.length, 'The items that lie in the rooms of the cartridge'),
        'map.clearsFound': share(found, {
            has: ({ collectedBy }) => collectedBy !== undefined,
            name: ({ label }) => label,
        }),
        'map.exits': every(
            ofCategory(PIN_CATEGORIES.ways).length,
            'The doors and lifts of the cartridge that lead to another area',
        ),
        'map.pointsOfInterest': written(
            [...spots],
            ['The ship'],
            'The kinds of place that save, fill her up or give a map, by the cartridge',
        ),
        'map.lockedDoors': share(
            [
                ...doors.map(({ label }) => ({ label, isMarked: true })),
                ...everyRoom.flatMap(room => shutWithoutMark(rom, room)),
            ],
            {
                has: ({ isMarked }) => isMarked,
                name: ({ label }) => label,
                from: 'The coloured doors and the gates in the rooms of the cartridge',
            },
        ),
    };
}

/** What a recorded run of the game shows: the areas she stood in, and the enemies about her with what health they had. */
export function ofRun(states: readonly GameState[]): Record<string, RecordedCount> {
    const standing = states.filter(({ position }) => position !== undefined);
    const stoodIn = new Set(standing.map(({ locationId }) => locationId));
    const turnedIn = new Set(
        standing.flatMap(({ locationId, position }) =>
            position?.headingDeg === undefined ? [] : [locationId],
        ),
    );
    const live = states.flatMap(({ enemies = [] }) => enemies);
    const seen = new Set(live.map(({ notes }) => notes));
    const withHealth = new Set(live.flatMap(({ notes, health }) => (health?.full === undefined ? [] : [notes])));
    const areasIn = (where: ReadonlySet<string>): RecordedCount =>
        share(PLACES, { has: ({ id }) => where.has(id), name: ({ name }) => name });
    return {
        'map.playerPosition': areasIn(stoodIn),
        'map.playerHeading': areasIn(turnedIn),
        'map.enemies': share(
            [
                ...ENEMIES.map(({ key, name }) => ({ name, isSeen: seen.has(key) })),
                ...NO_PAGE.map(name => ({ name, isSeen: false })),
            ],
            { has: ({ isSeen }) => isSeen, name: ({ name }) => name, from: KINDS_TOLD },
        ),
        'map.enemyHealthBars': share(
            ENEMIES.filter(({ key }) => seen.has(key)),
            { has: ({ key }) => withHealth.has(key), name: ({ name }) => name },
        ),
    };
}
