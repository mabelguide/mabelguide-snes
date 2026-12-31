/*
 * What a step of the story asks for, said as help: "You’ll want" it, and many players find a way
 * without. What opens a door is as the cartridge has it (wants.test.ts holds each door named
 * here); the rest is what blocks the way there: a floor, water, heat, a gap.
 */

/** By step. One that isn't here says so in its own words, or asks for nothing she may lack. */
export const WANTS: Readonly<Record<string, string>> = {
    bombs: 'the Morph Ball, and five missiles for the red door',
    charge: 'missiles for a red door',
    plant: 'missiles for the red door',
    boots: 'super missiles for two green doors, and missiles for the red one',
    giant: 'a super missile for the wall, and missiles or more of those for the eye and the fight',
    speed: 'the Varia Suit against the heat, and super missiles and missiles for two green doors and two red ones',
    ice: 'the Speed Booster for the hall of gates, and a super missile for the green door',
    'power-bombs': 'the Ice Beam to climb with, and a super missile for the green door',
    'big-red': 'the Speed Booster, a power bomb for the floor, and a super missile for the green door',
    grapple: 'the Speed Booster for the wide gap',
    wave: 'the Varia Suit, the Grappling Beam to swing on, and missiles for two red doors',
    ghost: 'a power bomb for the yellow door, super missiles for the green ones, and the Grappling Beam over the water',
    snake: 'the Gravity Suit, the Speed Booster, a power bomb for the floor, and a super missile for the green door',
    sea: 'the Gravity Suit, a super missile for the green door, and more super missiles for the eye and the fight',
    acid: 'the Space Jump, the Gravity Suit under the lava, and a power bomb for the yellow door',
    thief: 'the Varia Suit, a power bomb for a yellow door, and as many super missiles as you can carry: one opens a green door on the way',
    statues: 'missiles for the red door',
    brain: 'missiles, and plenty: two red doors and one with an eye take some too',
};
