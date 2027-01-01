import type { GameState, MapLandmark, RecordedCount } from '@mabelguide/sdk';
import hintFile from '../registry/games/earthbound/hints.json';
import { BOSSES } from './bosses.js';
import { CAST_ON_MAP } from './cast.js';
import { foeRecord } from './foe-table.js';
import { tipFor } from './foe-tips.js';
import { FOES, type Foe } from './foes.js';
import type { Floor, Gazetteer } from './gazetteer.js';
import { ITEMS } from './held.js';
import { SHUT_AT_TIMES } from './locks.js';
import { MELODIES } from './melodies.js';
import { pack } from './pack.js';
import { PIN_CATEGORIES } from './pin-categories.js';
import { AGAIN, pinsOf } from './room-pins.js';
import { roomThings, squaresNear } from './room-things.js';
import { PEOPLE, WORN_PLACES } from './save.js';
import { spotsThatDo } from './scripts.fixtures.js';
import { STEPS } from './steps.js';

/*
 * How many of each thing the game has, and how many of them the pack does: the numbers support.json gives
 * where the sdk's own count can't. What the cartridge says is asked of the cartridge.
 */

/* with more missing than this the first ten are named */
const ALL_NAMED = 120;
const FIRST_NAMED = 10;

/* "Way out, Onett (2)" for the second of a name */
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
    const missing = names.filter((_, i) => all.slice(i, i + 1).some(one => !has(one)));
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

const pageOf = (id: string) =>
    (pack.catalogue.reference ?? []).find(page => page.id === id)?.entries ?? [];
const steps = (pack.catalogue.walkthrough?.chapters ?? []).flatMap(({ steps: all }) => all);
const ABOUT = new Map(pageOf('things').map(entry => [entry.item, entry]));
/* a row that tells who alone can use a thing says nothing of where it is had */
const saysWhere = (id: string): boolean =>
    (ABOUT.get(id)?.rows ?? []).some(({ label }) => label !== 'Only for');
const nameOf = ({ title }: { readonly title: string }): string => title;
const isBoss = ({ numbers }: Foe): boolean =>
    BOSSES.some(boss => boss.numbers.some(number => numbers.includes(number)));
/** Every enemy by its name, the story's own apart. */
export const ORDINARY = FOES.filter(foe => !isBoss(foe));
const STORYS_OWN = FOES.filter(isBoss);
/* in a step, a place or a hint, and on no page of their own */
const NAMED_ELSEWHERE = ['Lier X. Agerate', 'Jackie', 'Captain Strong'];
/* the leader, who is the arrow, is no mark */
const NOT_ON_MAP = pageOf('who-is-who')
    .map(nameOf)
    .filter(name => name !== PEOPLE[0] && !CAST_ON_MAP.some(({ match }) => match.label === name));

/* read off the cartridge's scripts: what each wants, doors.test.ts holds to them */
const WAYS_BARRED: readonly string[] = [
    'shack' /* a key */,
    'pencils' /* the Pencil eraser, in three places */,
    'eraser' /* the Eraser eraser */,
    'cell' /* a key */,
    'locks' /* the Bad key machine */,
    'lake' /* gum, for the monkey */,
    'graves' /* Zombie paper, in the tent */,
    'tickets' /* a Show ticket */,
    'ghosts' /* the band's bus */,
    'unseen' /* somebody who can't be seen */,
    'monkeys' /* a thing each */,
    'maid' /* the Yogurt dispenser */,
    'museum' /* a ruby, and an autograph */,
    'tower' /* a key */,
    'rabbits' /* the Carrot key */,
    'dark' /* the Hawk eye */,
    'stone' /* a book */,
];

/** What the pack alone settles, by the feature of the support list. */
/* who stands on the Map under what they do, not a name */
const KINDS_ON_MAP: readonly string[] = ['Shop', 'Has something for you'];

export const ofPack = (): Record<string, RecordedCount> => ({
    'map.nextMarked': share(steps, { has: ({ pinId }) => pinId !== undefined, name: nameOf }),
    'map.people': written(
        [...CAST_ON_MAP.flatMap(({ match }) => match.label ?? []), ...KINDS_ON_MAP],
        [...NOT_ON_MAP, ...NAMED_ELSEWHERE],
        'Whoever this app names anywhere but the one you lead and the bosses, and two kinds: shops, and who has something',
    ),
    'map.pointsOfInterest': written(
        [
            'Shops',
            'Telephones',
            'Cash machines',
            'Healers',
            'The desks of the hotels',
            'The desks of the hospitals',
            'Hint Shops',
            'Places to rest',
        ],
        ['Bus stops'],
        'Who or what in the towns sells, saves, pays out, heals, gives hints or takes one along',
    ),
    'items.carried': every(ITEMS.length, 'The list of things on the cartridge'),
    'items.equipment': every(
        WORN_PLACES.length,
        'Weapon, Body, Arms and Other, as the Equip page has them',
    ),
    'items.counts': written(
        ['Money on hand', 'Money in the bank', 'Experience of each'],
        ['How many of one thing are in a bag'],
        'The status page, the cash machine and the Goods page of the game',
    ),
    'items.vitals': every(2, 'HP and PP, in the boxes of a fight'),
    'items.gamePictures': share(ITEMS, {
        has: ({ icon }) => icon !== undefined,
        name: ({ label }) => label,
    }),
    'items.details': share(ITEMS, {
        has: ({ id }) => ABOUT.get(id)?.summary !== undefined,
        name: ({ label }) => label,
    }),
    'items.whereToFind': share(ITEMS, {
        has: ({ id }) => saysWhere(id),
        name: ({ label }) => label,
    }),
    'items.showOnMap': share(
        ITEMS.filter(({ id }) => saysWhere(id)),
        { has: ({ id }) => (ABOUT.get(id)?.pins ?? []).length > 0, name: ({ label }) => label },
    ),
    'missions.main': { have: pack.catalogue.walkthrough?.chapters.length ?? 0 },
    'missions.walkthrough': share(steps, { has: ({ done }) => done !== undefined, name: nameOf }),
    'ref.waysOn': share(WAYS_BARRED, {
        has: way => pageOf('in-the-way').some(({ id }) => id === `way-${way}`),
        name: way => way,
        from: 'Who or what, by the cartridge’s scripts, lets him by only for a thing, a ride, a book or company, sorted by us',
    }),
    'missions.progress': every(
        MELODIES.length,
        'Each melody has what guards it beaten, and is then heard',
    ),
    'missions.side': { have: MELODIES.length },
    /* which these are, and that there are no others, `things-cartridge.test.ts` asks the scripts */
    'missions.requirements': every(
        STEPS.filter(({ needs = [] }) => needs.length > 0).length,
        'The steps whose scripts ask for a thing or take it',
    ),
    'missions.collectibles': written(
        ['Presents', 'Photographs'],
        [],
        'What the save ticks of things to find',
    ),
    'missions.showOnMap': share(
        [
            ...steps.map(({ title, pinId }) => ({ title, isOnMap: pinId !== undefined })),
            ...pack.catalogue.missions.map(({ title, pins = [] }) => ({
                title,
                isOnMap: pins.length > 0,
            })),
        ],
        { has: ({ isOnMap }) => isOnMap, name: nameOf },
    ),
    'ref.controls': written(
        ['The D-pad', 'A', 'B', 'X', 'L', 'R', 'Start', 'Select'],
        [],
        'The buttons that the game’s own code asks for: Y does nothing',
    ),
    'ref.controllerPicture': share(
        pageOf('controls').flatMap(({ rows = [] }) => rows),
        { has: ({ buttons = [] }) => buttons.length > 0, name: ({ detail }) => detail },
    ),
    'ref.onScreen': written(
        [
            'The menu of a fight',
            'The enemy',
            'Whose turn it is',
            'HP',
            'PP',
            'The colour before a fight',
        ],
        [],
        'What the game shows in a fight: as one walks there is nothing',
    ),
    'ref.moves': every(
        pageOf('moves').length,
        'The PSI each learns, by the cartridge, and what the menus and buttons let one do',
    ),
    'ref.moveButtons': share(pageOf('moves'), {
        has: ({ sequence = [] }) => sequence.some(press => /\b(?:A|B|L|R|D-pad)\b/.test(press)),
        name: nameOf,
    }),
    'ref.people': every(pageOf('who-is-who').length, 'Whom the story has a hand in, chosen by us'),
    'ref.storySoFar': share(pageOf('so-far'), {
        has: ({ revealWhen }) => revealWhen !== undefined,
        name: nameOf,
    }),
    'ref.fillsInAsYouPlay': share(
        [...pageOf('who-is-who'), ...pageOf('how-to-play'), ...pageOf('so-far')],
        { has: ({ revealWhen }) => revealWhen !== undefined, name: nameOf },
    ),
    'chat.knowsYourGame': every(4),
    'chat.hints': share(steps, {
        has: ({ id }) => hintFile.hints.some(hint => hint.id === `hint-${id}`),
        name: nameOf,
    }),
});

const ROOMS_TOLD =
    'The rooms of the cartridge’s one great sheet, sorted into places by us; scraps nothing leads to are left out';
const FOUGHT_IN_STORY = 'The enemies that the story has one fight, by the names on the cartridge';
const endsInNumber = ({ name }: Floor): boolean => /\d$/.test(name);

/** What only the cartridge settles. */
export function ofCartridge(gazetteer: Gazetteer): Record<string, RecordedCount> {
    const { floors } = gazetteer;
    const { rom } = gazetteer.world;
    const places = new Map<string, Floor[]>();
    for (const floor of floors)
        places.set(floor.place, [...(places.get(floor.place) ?? []), floor]);
    const severalFloors = [...places.values()].filter(here => here.length > 1);
    const isOfItsOwn = (floor: Floor): boolean =>
        !endsInNumber(floor) &&
        (places.get(floor.place) ?? []).filter(({ name }) => name === floor.name).length === 1;
    const pins = floors.flatMap(floor => pinsOf(gazetteer, floor).map(pin => ({ pin, floor })));
    /* a door with a second mark for another time is one door */
    const ways = pins.filter(({ pin }) => pin.kind === 'exit' && !pin.id.endsWith(AGAIN));
    const named = ({ pin, floor }: { pin: MapLandmark; floor: Floor }): string =>
        `${pin.label}, ${floor.name}`;
    const presents = pins.filter(({ pin }) => pin.category === PIN_CATEGORIES.presents);
    const areas = new Map<string, Floor[]>();
    for (const floor of floors) areas.set(floor.area, [...(areas.get(floor.area) ?? []), floor]);
    const shut = ways.filter(({ pin }) => pin.context !== undefined);
    const told = new Set(floors.flatMap(floor => roomThings(gazetteer, floor)).map(t => t.room));
    /* where the cartridge has more to look at than the app tells, by the room's name */
    const untold = new Map(
        spotsThatDo(rom)
            .flatMap(spot => {
                const floor = gazetteer.at(spot.x, spot.y);
                if (!floor) return [];
                return squaresNear(floor, spot).map(
                    (square, i) => [square, `${floor.name}, ${i + 1}`] as const,
                );
            })
            .filter(([square]) => !told.has(square)),
    );
    const tipped = (foe: Foe): boolean =>
        tipFor(foe.numbers.map(number => foeRecord(rom, number))).length > 0;
    const drawn = every(floors.length);
    return {
        'map.render': drawn,
        'map.outline': drawn,
        'map.closeUp': drawn,
        'map.rotate': drawn,
        /* a straight line to the spot, on each: no way one can walk */
        'map.routes': drawn,
        'map.floors': every(severalFloors.length),
        'map.floorNames': share(severalFloors.flat(), {
            has: isOfItsOwn,
            name: ({ name }) => name,
        }),
        'map.wholeMap': share([...areas], {
            has: ([, here]) => here.length === 1,
            name: ([name]) => name,
            from: ROOMS_TOLD,
        }),
        'map.everyArea': every(places.size, ROOMS_TOLD),
        'map.items': share(
            floors.flatMap(floor =>
                floor.people.filter(({ present }) => present).map(({ id }) => ({ id, floor })),
            ),
            {
                has: ({ id }) => presents.some(({ pin }) => pin.id === `present-${id}`),
                name: ({ floor }) => `A present, ${floor.name}`,
                from: 'The presents that stand on the cartridge’s own lists',
            },
        ),
        'map.clearsFound': share(presents, {
            has: ({ pin }) => pin.collectedBy !== undefined,
            name: named,
        }),
        'map.exits': share(ways, {
            has: ({ pin }) => pin.label.startsWith('To '),
            name: named,
            from: 'The doors of the cartridge, those side by side taken as one',
        }),
        'map.stairLinks': share(
            ways.filter(({ pin }) => pin.area === undefined && pin.opensPlace === undefined),
            { has: ({ pin }) => pin.opensFloor !== undefined, name: named },
        ),
        'map.lockedDoors': share(shut, {
            has: ({ pin }) => pin.context !== SHUT_AT_TIMES,
            name: named,
            from: 'The doors of the cartridge that open or shut by a mark of the story, those side by side as one',
        }),
        'chat.roomThings': share([...told, ...untold.keys()], {
            has: square => told.has(square),
            name: square => untold.get(square) ?? `${square}`,
            from: 'The squares beside a present, telephone, cash machine, switch, door that waits or spot that does something',
        }),
        'map.enemyTips': share(ORDINARY, { has: tipped, name: ({ name }) => name }),
        'map.bosses': share(STORYS_OWN, {
            has: ({ name }) =>
                pins.some(
                    ({ pin }) => pin.category === PIN_CATEGORIES.bosses && pin.label === name,
                ),
            name: ({ name }) => name,
            from: FOUGHT_IN_STORY,
        }),
        /* and the butterfly, whose card says that it is no enemy */
        'ref.enemyWeaknesses': every(FOES.filter(tipped).length + 1),
        'map.bossTips': every(STORYS_OWN.length, FOUGHT_IN_STORY),
    };
}

/** What was seen of the running game: the places he stood in, and the enemies about him with what health they had left. */
export function ofRun(
    states: readonly GameState[],
    gazetteer: Gazetteer,
): Record<string, RecordedCount> {
    const places = [...new Map(gazetteer.floors.map(({ place, name }) => [place, name]))];
    const stoodIn = new Set(
        states.flatMap(({ locationId, position }) => (position ? [locationId] : [])),
    );
    const turnedIn = new Set(
        states.flatMap(({ locationId, position }) =>
            position?.headingDeg === undefined ? [] : [locationId],
        ),
    );
    const live = states.flatMap(({ enemies = [] }) => enemies);
    const seen = new Set(live.map(({ label }) => label));
    const withHealth = new Set(
        live.flatMap(({ label, health }) => (health?.full === undefined ? [] : [label])),
    );
    const placesIn = (where: ReadonlySet<string>): RecordedCount =>
        share(places, { has: ([place]) => where.has(place), name: ([, name]) => name });
    return {
        'map.playerPosition': placesIn(stoodIn),
        'map.playerHeading': placesIn(turnedIn),
        'map.enemies': share(ORDINARY, {
            has: ({ name }) => seen.has(name),
            name: ({ name }) => name,
            from: 'The names of the enemies on the cartridge, the story’s own fights apart',
        }),
        'map.enemyHealthBars': share(
            ORDINARY.filter(({ name }) => seen.has(name)),
            { has: ({ name }) => withHealth.has(name), name: ({ name }) => name },
        ),
    };
}
