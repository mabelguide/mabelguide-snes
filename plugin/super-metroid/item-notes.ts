import type { ReferenceEntry } from '@mabelguide/sdk';
import { pressed } from './controls.js';
import { need } from '../console/need.js';
import { ITEMS } from './items.js';

/* What each thing she can find is for, how it is worked, and where it lies: each told once she has it. */

interface Note {
    readonly use: string;
    /** how it is worked, where it doesn't work by itself */
    readonly buttons?: string;
    readonly where: string;
    /** its pin: the area's map, and the pin on it */
    readonly at: readonly [place: string, pin: string];
    /** what else has to be there for it to work */
    readonly needs?: readonly [string, ...string[]];
}

const WORN: Readonly<Record<string, Note>> = {
    varia_suit: {
        use: 'Everything hurts half as much, and hot rooms not at all.',
        where: 'Brinstar, behind Kraid.',
        at: ['brinstar', 'item48-ra6e2'],
    },
    gravity_suit: {
        use: 'Everything hurts a quarter as much. You move in water as if it weren’t there.',
        where: 'The Wrecked Ship, once its power is back.',
        at: ['wrecked-ship', 'item135-rce40'],
    },
    morph_ball: {
        use: 'Press down twice to roll into a ball, and up to stand again.',
        buttons: 'Down twice; Up to stand',
        where: 'Brinstar, left of the first lift.',
        at: ['brinstar', 'item26-r9e9f'],
    },
    bombs: {
        use: 'As a ball, press fire. They break some floors and walls, and lift you a little.',
        buttons: 'X as a ball',
        where: 'Crateria, held by a statue.',
        at: ['crateria', 'item7-r9804'],
        needs: ['morph_ball'],
    },
    spring_ball: {
        use: 'Lets you jump as a ball.',
        buttons: 'A as a ball',
        where: 'Maridia’s far east, through sand.',
        at: ['maridia', 'item150-rd6d0'],
        needs: ['morph_ball'],
    },
    screw_attack: {
        use: 'A spinning jump cuts through most enemies, and some blocks.',
        buttons: 'Left or Right, then A',
        where: 'Norfair’s deepest part, behind the golden statue.',
        at: ['norfair', 'item79-rb6c1'],
    },
    hi_jump_boots: {
        use: 'You jump higher.',
        buttons: 'A held',
        where: 'Norfair, near the first lift.',
        at: ['norfair', 'item53-ra9e5'],
    },
    space_jump: {
        use: 'While you spin, press jump again each time you start to fall. You never have to land.',
        buttons: 'A, again each time you start to fall',
        where: 'Maridia, behind Draygon.',
        at: ['maridia', 'item154-rd9aa'],
    },
    speed_booster: {
        use: 'Hold dash and run. At full speed you go through enemies and some blocks.',
        buttons: 'B held, with Left or Right',
        where: 'Norfair, past the cave of bubbles.',
        at: ['norfair', 'item66-rad1b'],
    },
    grappling_beam: {
        use: 'Pick it with Select, then hold fire at a block with a hole in it to hang and swing.',
        buttons: 'Select to it, then X held. Up and Down: a shorter or longer line. Left and Right: swing',
        where: 'Norfair’s lower west, below Crocomire.',
        at: ['norfair', 'item60-rac2b'],
    },
    x_ray_scope: {
        use: 'Pick it with Select and hold dash: it shows which blocks break, and what breaks them.',
        buttons: 'Select to it, then B held. Up and Down turn it',
        where: 'Brinstar’s red caves, over a long bed of spikes.',
        at: ['brinstar', 'item38-ra2ce'],
    },
};

const BEAMS: Readonly<Record<string, Note>> = {
    charge_beam: {
        use: 'Hold fire, then let go: one much stronger shot. It hurts bosses that a plain shot doesn’t.',
        buttons: 'X held, then let go',
        where: 'Brinstar’s pink cave, near the bottom.',
        at: ['brinstar', 'item23-r9d19'],
    },
    ice_beam: {
        use: 'Freezes most enemies for a while. A frozen one is a step to stand on.',
        where: 'Norfair’s west, past the closing gates.',
        at: ['norfair', 'item50-ra890'],
    },
    wave_beam: {
        use: 'Shots go through walls, and open some gates from the wrong side.',
        where: 'Norfair’s east, past the cave of bubbles.',
        at: ['norfair', 'item68-radde'],
    },
    spazer: {
        use: 'Three shots side by side. It can’t be on together with the strongest beam.',
        where: 'Brinstar’s red caves, low down, above a flooded room.',
        at: ['brinstar', 'item42-ra447'],
    },
    plasma_beam: {
        use: 'The strongest: it goes through an enemy and hits the next one too.',
        where: 'Maridia’s far north. The door out opens once the pirates there are beaten.',
        at: ['maridia', 'item143-rd2aa'],
    },
};

const entriesOf = (notes: Readonly<Record<string, Note>>): ReferenceEntry[] =>
    Object.entries(notes).map(([id, { use, buttons, where, needs, at: [locationId, pinId] }]) => ({
        id: `about-${id.replaceAll('_', '-')}`,
        title: need(
            ITEMS.find(i => i.id === id),
            `no item ${id}`,
        ).label,
        item: id,
        icon: id,
        summary: use,
        ...(buttons ? pressed(buttons) : {}),
        where,
        locationId,
        pinId,
        done: { has: id },
        ...(needs ? { needs: [...needs] } : {}),
    }));

export const WORN_ENTRIES = entriesOf(WORN);
export const BEAM_ENTRIES = entriesOf(BEAMS);
