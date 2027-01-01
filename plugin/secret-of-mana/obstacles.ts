import type { ReferenceSection } from '@mabelguide/sdk';
import { kindHeld } from './held.js';
import { WEAPONS } from './names.js';

/*
 * What stands in the way, and what moves it. What a blow does to a field is in the field's own bytes, and what a
 * crystal orb answers to is in its event: `cartridge.test.ts` asks both.
 */

const SWORD = WEAPONS.indexOf('Sword');
const AXE = WEAPONS.indexOf('Axe');
const WHIP = WEAPONS.indexOf('Whip');

export const OBSTACLES: ReferenceSection = {
    id: 'in-the-way',
    title: 'In the Way',
    defaultOpen: false,
    entries: [
        {
            id: 'way-bushes',
            title: 'Bushes',
            needsText: 'The Sword or the Axe, however far it is forged.',
            done: { any: [kindHeld(SWORD), kindHeld(AXE)] },
        },
        {
            id: 'way-boulders',
            title: 'Boulders',
            needsText: 'The Axe.',
            done: kindHeld(AXE),
        },
        {
            id: 'way-figures',
            title: 'Two Horned Figures',
            needsText: 'The Axe.',
            done: kindHeld(AXE),
        },
        {
            id: 'way-posts',
            title: 'A Gap With a Post',
            needsText: 'The Whip. Strike the post with it from the other side.',
            done: kindHeld(WHIP),
        },
        {
            id: 'way-switches',
            title: 'A Skull or a Switch in a Wall',
            needsText: 'A blow with the weapon in hand.',
            done: { any: WEAPONS.map((_, kind) => kindHeld(kind)) },
        },
        {
            id: 'way-orbs',
            title: 'Crystal Orbs',
            needsText:
                'One of the Sprite’s spells, of the one spirit that this orb answers to. One orb wants a spell of light instead, and that is the Girl’s.',
            notes: ['The Girl learns a spell from the spirit of the wind that tells which.'],
        },
    ],
};
