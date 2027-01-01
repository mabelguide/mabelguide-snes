import type { ReferenceSection } from '@mabelguide/sdk';

/* How the game is played, in our own words. What the sums say is in README.md ("Where the words are from"), and
 * `cartridge.test.ts` holds them. */
export const HOW_TO_PLAY: ReferenceSection = {
    id: 'how-to-play',
    title: 'How to Play',
    defaultOpen: false,
    entries: [
        {
            id: 'how-gauge',
            title: 'Wait for the Gauge',
            notes: [
                'After a blow the gauge has to fill again. A blow struck before that misses more often, and is weak more often. Running empties it too.',
                'So strike, step away, and come back when it is full.',
            ],
        },
        {
            id: 'how-skill',
            title: 'Skill With a Weapon',
            notes: [
                'Everybody gets better with the weapon they have in hand as enemies are beaten. The higher the skill already is, the slower it grows. Whoever strikes the last blow learns about twice as much as the other two.',
                'Skill goes no further than the weapon has been forged. Each step of it lets you charge a blow for longer. The levels are in Items, and how far the next one is with the weapon in hand.',
            ],
        },
        {
            id: 'how-orbs',
            title: 'Orbs and the Smith',
            notes: [
                'A weapon orb is for one kind of weapon. A smith needs one of them, and some GP, to forge that weapon a step further.',
                'The number of orbs found is in Items.',
            ],
        },
        {
            id: 'how-magic',
            title: 'Magic Grows With Use',
            notes: [
                'Each spirit’s magic grows by itself, a little each time it is cast. At 100 it goes up a level, and every spell of that spirit gets stronger.',
                'The levels are in Items. Cast before you sleep at an inn: the night gives all MP back.',
            ],
        },
        {
            id: 'how-helpers',
            title: 'The Two You Don’t Lead',
            notes: [
                'They fight by themselves. Action Grid, in the ring of screens, says how: closer or further off, bold or careful, and how far they charge a blow.',
                'They cast nothing unless you tell them to, in their ring.',
            ],
        },
        {
            id: 'how-weak',
            title: 'What Hurts Whom',
            notes: [
                'Most enemies are weak to the magic of one spirit, and some are healed by another’s. Look an enemy up under Enemies, or tap its mark on the Map.',
            ],
        },
        {
            id: 'how-save',
            title: 'Where to Save',
            notes: [
                'An inn saves the game, and so do nearly all of the cats who trade far from any town. The Map marks both while you are near.',
            ],
        },
    ],
};
