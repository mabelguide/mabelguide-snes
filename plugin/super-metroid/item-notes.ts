import type { ReferenceEntry } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { ITEMS } from './items.js';

/* What each thing she can find is for, how it is worked, and where it lies: each told once she has it. */

interface Note {
    readonly use: string;
    readonly where: string;
    /** what else has to be there for it to work */
    readonly needs?: readonly [string, ...string[]];
}

const WORN: Readonly<Record<string, Note>> = {
    varia_suit: {
        use: 'Everything hurts half as much, and hot rooms not at all.',
        where: 'Brinstar, behind Kraid.',
    },
    gravity_suit: {
        use: 'Everything hurts a quarter as much. You move in water as if it weren’t there.',
        where: 'The Wrecked Ship, once its power is back.',
    },
    morph_ball: {
        use: 'Press down twice to roll into a ball, and up to stand again.',
        where: 'Brinstar, left of the first lift.',
    },
    bombs: {
        use: 'As a ball, press fire. They break some floors and walls, and lift you a little.',
        where: 'Crateria, held by a statue.',
        needs: ['morph_ball'],
    },
    spring_ball: {
        use: 'Lets you jump as a ball.',
        where: 'Maridia’s far east, through sand.',
        needs: ['morph_ball'],
    },
    screw_attack: {
        use: 'A spinning jump cuts through most enemies, and some blocks.',
        where: 'Norfair’s deepest part, behind the golden statue.',
    },
    hi_jump_boots: { use: 'You jump higher.', where: 'Norfair, near the first lift.' },
    space_jump: {
        use: 'While you spin, press jump again each time you start to fall. You never have to land.',
        where: 'Maridia, behind Draygon.',
    },
    speed_booster: {
        use: 'Hold dash and run. At full speed you go through enemies and some blocks.',
        where: 'Norfair, past the cave of bubbles.',
    },
    grappling_beam: {
        use: 'Pick it with Select, then hold fire at a block with a hole in it to hang and swing.',
        where: 'Norfair’s lower west, below Crocomire.',
    },
    x_ray_scope: {
        use: 'Pick it with Select and hold dash: it shows which blocks break, and what breaks them.',
        where: 'Brinstar’s red caves, over a long bed of spikes.',
    },
};

const BEAMS: Readonly<Record<string, Note>> = {
    charge_beam: {
        use: 'Hold fire, then let go: one much stronger shot. It hurts bosses that a plain shot doesn’t.',
        where: 'Brinstar’s pink cave, near the bottom.',
    },
    ice_beam: {
        use: 'Freezes most enemies for a while. A frozen one is a step to stand on.',
        where: 'Norfair’s west, past the closing gates.',
    },
    wave_beam: {
        use: 'Shots go through walls, and open some gates from the wrong side.',
        where: 'Norfair’s east, past the cave of bubbles.',
    },
    spazer: {
        use: 'Three shots side by side. It and the Plasma Beam can’t be on together.',
        where: 'Brinstar’s red caves, low down, above a flooded room.',
    },
    plasma_beam: {
        use: 'The strongest: it goes through an enemy and hits the next one too.',
        where: 'Maridia’s far north. The door out opens once the pirates there are beaten.',
    },
};

const entriesOf = (notes: Readonly<Record<string, Note>>): ReferenceEntry[] =>
    Object.entries(notes).map(([id, { use, where, needs }]) => ({
        id: `about-${id.replaceAll('_', '-')}`,
        title: need(
            ITEMS.find(i => i.id === id),
            `no item ${id}`,
        ).label,
        item: id,
        icon: id,
        summary: use,
        where,
        done: { has: id },
        ...(needs ? { needs: [...needs] } : {}),
    }));

export const WORN_ENTRIES = entriesOf(WORN);
export const BEAM_ENTRIES = entriesOf(BEAMS);
