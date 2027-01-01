import { actorLabelToSlug, type ActorNotesFile, type AssetOutput, type Condition } from '@mabelguide/sdk';
import { AREAS_SET } from './flags.js';
import { bossBeaten, holdsInDungeon, keyTaken, roomSeen } from './room-flags.js';
import { PYRAMID_OPEN, WIZARD_BEATEN } from './story.js';

/*
 * Who has to be fought, where, and how each is beaten, in our own words. What hurts whom is as two
 * written guides that don't draw on each other have it. One is named once he has been in its room, but for the
 * one whose room looks empty until he brings someone there.
 */

export interface Boss {
    /** as its mark on the Map says it: its card is found by this name */
    readonly name: string;
    /** the dungeon it is in, by the game's own number; none for the last of all, who has no map */
    readonly palace?: number;
    readonly room: number;
    /** the game's own number for the being */
    readonly kind: number;
    readonly how: string;
    /** fought again on the way to a dungeon's own master */
    readonly isOnTheWay?: true;
    /** what says it has shown itself, where his being in the room doesn't */
    readonly shownWhen?: Condition;
    /** what says it is beaten, where the room's own bit doesn't */
    readonly beatenWhen?: Condition;
}

const TOWER = 26;
const ARMOS = 'Keep to the bottom corners and use arrows: they do more than the sword. The last one left turns red and leaps after you, so step aside and hit it as it lands.';
const LANMOLAS = 'Only the heads can be hurt. Watch the sand shake, stand beside it with the sword held back, and let go as a head comes up. Dodge the clods it throws.';
const MOLDORM = 'Only the tip of the tail can be hurt, and only by a blade or a hammer. Stay near the middle: off the edge you fall, and it starts again at full strength.';

export const BOSSES: readonly Boss[] = [
    { name: 'Armos Knights', palace: 4, room: 0xc8, kind: 0x53, how: ARMOS },
    { name: 'Lanmolas', palace: 6, room: 0x33, kind: 0x54, how: LANMOLAS },
    { name: 'Moldorm', palace: 20, room: 0x07, kind: 0x09, how: MOLDORM },
    {
        name: 'Agahnim',
        palace: 8,
        room: 0x20,
        kind: 0x7a,
        how: 'No weapon hurts him. Swing at the big ball of light and it flies back at him. Don’t hit the ring of small ones. When he goes to the top and faces down, lightning comes: step to the side.',
        beatenWhen: WIZARD_BEATEN,
    },
    {
        name: 'Helmasaur King',
        palace: 12,
        room: 0x5a,
        kind: 0x92,
        how: 'Break the mask with the hammer or bombs. Then arrows or the sword at the green stone on its forehead. Back off when the tail starts to swing.',
    },
    {
        name: 'Arrghus',
        palace: 10,
        room: 0x06,
        kind: 0x8c,
        how: 'Pull its puffs off one at a time with the hookshot and cut each down. Bare, it jumps and then charges about: watch its shadow, and hit it as it comes past.',
    },
    {
        name: 'Mothula',
        palace: 16,
        room: 0x29,
        kind: 0x88,
        how: 'The fire rod, the sword or the hammer. The golden sword’s swing does nothing to it; a poke does. The floor drags you and the spikes at the walls run across, so stay in the middle.',
    },
    {
        name: 'Blind the Thief',
        palace: 22,
        room: 0xac,
        kind: 0xce,
        /* the room keeps that the fight has begun where others have a second key */
        shownWhen: keyTaken(0xac, 1),
        how: 'Hit the head with the sword. It comes off, twice, and flies about on its own while a new one grows: leave those, and go on with the one on the body.',
    },
    {
        name: 'Kholdstare',
        palace: 18,
        room: 0xde,
        kind: 0xa2,
        how: 'Melt the block of ice with the fire rod. Three eyes come out: take them one at a time with the sword, and keep out from under the ice that falls.',
    },
    {
        name: 'Vitreous',
        palace: 14,
        room: 0x90,
        kind: 0xbd,
        how: 'Cut down the small eyes as they come. When the big one rises, lightning follows: step aside. With few left it comes for you itself; keep swinging, or use arrows.',
    },
    {
        name: 'Trinexx',
        palace: 24,
        room: 0xa4,
        kind: 0xcb,
        how: 'Ice rod for the red head, fire rod for the blue one, and the sword while they are stunned. Then a long body is left: hit the part that flashes. Come with full magic, and more in a bottle.',
    },
    /* the three met again on the way up: the room keeps no word of them, so what lies behind each says it */
    {
        name: 'Armos Knights, again',
        isOnTheWay: true,
        palace: TOWER,
        room: 0x1c,
        kind: 0x53,
        how: `${ARMOS} The floor is ice here.`,
        beatenWhen: holdsInDungeon('bigKey', TOWER),
    },
    {
        name: 'Lanmolas, again',
        isOnTheWay: true,
        palace: TOWER,
        room: 0x6c,
        kind: 0x54,
        how: LANMOLAS,
        beatenWhen: { any: [roomSeen(0x4d), PYRAMID_OPEN] },
    },
    {
        name: 'Moldorm, again',
        isOnTheWay: true,
        palace: TOWER,
        room: 0x4d,
        kind: 0x09,
        how: MOLDORM,
        beatenWhen: { any: [roomSeen(0x0d), PYRAMID_OPEN] },
    },
    {
        name: 'Agahnim, again',
        palace: TOWER,
        room: 0x0d,
        kind: 0x7a,
        how: 'There are three of him and only the solid one can be hurt. Send the big balls of light back at him, whoever of the three threw them.',
        beatenWhen: { bit: { set: AREAS_SET, index: 0x5b, mask: 0x20 } },
    },
    {
        name: 'Ganon',
        room: 0x00,
        kind: 0xd6,
        how: 'The sword hurts him at first. Stay near the middle: the edges break away. When it goes dark, light both torches with the lamp or the fire rod, hit him, and while he is blue let a silver arrow go. Four of those end it.',
    },
];

/** the masters of the dungeons, by name: where a step sends him to win something */
export const MASTERS: ReadonlySet<string> = new Set(
    BOSSES.filter(b => !b.isOnTheWay).map(b => b.name),
);
export const LAST_BOSS = 'Ganon';
/** the hole in the pyramid */
export const LAST_BOSS_DOOR = 0x7b;
export function metBoss({ shownWhen, beatenWhen, ...boss }: Boss, room = boss.room): Condition {
    const shown = shownWhen ? [shownWhen, bossBeaten(room)] : [roomSeen(room)];
    return { any: [...shown, ...(beatenWhen ? [beatenWhen] : [])] };
}
/** How a fight is won, on the mark of the step that is over it: that mark hides the boss's own while it is next. */
export const winning = (boss: Boss, met = metBoss(boss)) => ({
    context: boss.how,
    contextRevealWhen: met,
});
/** By the word of the room the cartridge has it in. Nothing in the save says the last of all is beaten. */
export const isBeaten = (
    { name, beatenWhen, ...boss }: Boss,
    room = boss.room,
): Condition | undefined =>
    name === LAST_BOSS ? undefined : (beatenWhen ?? bossBeaten(room));

export const ACTOR_NOTES = 'fights';
export const ACTOR_NOTES_FILE = `notes/${ACTOR_NOTES}.json`;

/** What each one's card on the Map says. */
export function bossNotes(): AssetOutput {
    const file: ActorNotesFile = {
        actors: Object.fromEntries(
            BOSSES.map(boss => [
                actorLabelToSlug(boss.name),
                { name: boss.name, seenWhen: metBoss(boss), tip: boss.how },
            ]),
        ),
    };
    return { kind: 'notes', id: ACTOR_NOTES, json: JSON.stringify(file) };
}
