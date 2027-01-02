/* Two of a hint's three parts for each step, in our own words: a nudge, then the place or the one trick. The third is what
 * Next itself says. The nudge names no place, and neither names whom a fight is with. */

export type Hint = readonly [nudge: string, more: string];

export const HINTS: Readonly<Record<string, Hint>> = {
    station: [
        'Nobody answers. Keep going until somebody does.',
        'At the far end of the station. Once it is over, run back to your ship.',
    ],
    lift: [
        'The way in is under your feet.',
        'Left of your ship is a deep shaft, with a door at its foot.',
    ],
    ball: [
        'What you need first lies close to where you arrive.',
        'Go left from the lift, not right.',
    ],
    missiles: [
        'As a ball you fit where you didn’t.',
        'Right of the lift, under the low wall. A statue holds it, inside an orb.',
    ],
    bombs: [
        'The place has woken, and a door you couldn’t open wants only missiles.',
        'It is high on the right of the big cave by your ship.',
    ],
    charge: [
        'A bomb opens walls you have walked past.',
        'The wall on the left of the big cave by your ship hides the way to another lift.',
    ],
    plant: [
        'What you want is guarded, and the way to it goes up.',
        'The red door at the top right of the pink cave, then the hatch in the hall’s ceiling.',
    ],
    boots: [
        'A green door wants one super missile.',
        'Low on the right of the pink cave. Beyond it a red shaft leads down to a lift.',
    ],
    giant: [
        'A door that looks back at you has something big behind it.',
        'East of the room with the lift, past a wall that a super missile opens.',
    ],
    varia: [
        'You haven’t seen all there is behind that fight.',
        'One door further right.',
    ],
    speed: [
        'The heat doesn’t hurt you any more.',
        'The highest door on the right of the cave full of bubbles.',
    ],
    ice: [
        'Some gates close on those who walk.',
        'The green door on the left of the lift’s shaft. Run, and shoot the floor beyond.',
    ],
    'power-bombs': [
        'What flies can be stood on, once it is frozen.',
        'Up the red shaft you fell down, then through the green door at the foot of the next one.',
    ],
    'big-red': [
        'A power bomb breaks floors that a bomb doesn’t.',
        'Under the hall of gates runs a very long hall. What lives past its green door isn’t shot to death, it is driven back.',
    ],
    grapple: [
        'A wide gap is only wide for those who walk.',
        'The far left corner at the bottom, down the shaft past the save room.',
    ],
    wave: [
        'Nobody says you have to walk on spikes.',
        'Right from the cave of bubbles, and right again. Swing across.',
    ],
    ghost: [
        'Yours isn’t the only ship here.',
        'At the very bottom of the wreck, in the right corner, where a bomb opens the way.',
    ],
    gravity: [
        'With the power on, you can leave by another way than you came.',
        'Out through the attic at its left end, over the water, and back in lower down.',
    ],
    tube: [
        'Glass breaks.',
        'You walked through it on the way to the giant. A power bomb, in the middle.',
    ],
    snake: [
        'What hides in the walls has to come out to bite.',
        'Past a hall to race through, at the top left of the wide room. Hit its head.',
    ],
    sea: [
        'Save first: one of the two doors is for that.',
        'The green door of the two at the far end leads down to it. Its belly can be hurt.',
    ],
    space: [
        'A fight like that one was guarding something.',
        'One door left of where you fought.',
    ],
    acid: [
        'Somebody down there helps only those who can stay in the air.',
        'The second lift, behind the yellow door south of the cave of bubbles. Left of its foot, roll into the statue’s hands.',
    ],
    gold: [
        'It can catch, but not twice at once.',
        'Two super missiles, one right after the other.',
    ],
    screw: [
        'It wasn’t standing there for nothing.',
        'Behind the golden statue, at the bottom of the next shaft.',
    ],
    thief: [
        'You have met before, and this time it stays.',
        'Far right, down, and back left along the lowest hall. Fill up first.',
    ],
    statues: [
        'Four colours have gone out.',
        'Behind the red door on the way to the western lift. Stand before them and wait.',
    ],
    cold: [
        'What lives down there has to be frozen first.',
        'It is where you left it: past the hall of closing gates in Norfair.',
    ],
    metroids: [
        'They can’t be shot as they are.',
        'Freeze one, then hit it with a super missile or five missiles.',
    ],
    brain: [
        'Your beams do nothing to glass.',
        'Missiles break the barriers, the glass and what is in it. Fill up in the room just before.',
    ],
    home: [
        'Don’t stop.',
        'There is only one way out, and it goes up.',
    ],
};
