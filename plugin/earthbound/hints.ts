import type { Step } from './steps.js';

/* Two of a hint's three parts for each step, in our own words: a nudge, then the place or the one trick. The third is what
 * Next itself says. Neither says how a step turns out, and the nudge names no place or person of it. */

export type Hint = readonly [nudge: string, more: string];

export const HINTS: Readonly<Record<Step['id'], Hint>> = {
    'step-hill': [
        'You won’t sleep before you have had a look.',
        'Follow the road up behind your house until somebody stops you.',
    ],
    'step-brother': [
        'You can go higher now than you could before.',
        'He is at the very top of the hill, behind what fell.',
    ],
    'step-neighbours': [
        'Nobody has gone home yet.',
        'Their parents wait in the big house beside yours.',
    ],
    'step-gang': [
        'Somebody has to stand up to the boys in town.',
        'Look for them where the machines are, and bring something to eat.',
    ],
    'step-mayor': [
        'Word gets around when a town is rid of its gang.',
        'Somebody upstairs in the Town Hall has a key.',
    ],
    'step-shack': [
        'You hold the key to a door you have walked past.',
        'It opens the shack on the hill in the north.',
    ],
    'step-giant': [
        'The shack has a back door.',
        'Go on up the cave behind it, and beat the small ones first at its end.',
    ],
    'step-police': [
        'The road south is shut, and somebody shut it.',
        'Ask at the police station, and go in rested.',
    ],
    'step-park': [
        'Somebody in the next town is missing.',
        'The boss of the park with the stalls knows more. Look up at the roofs.',
    ],
    'step-inventor': [
        'Money spent on a hungry boy can come back.',
        'Pay the untidy one, and bring him food. Then wait for his call.',
    ],
    'step-cabin': [
        'The way to her is long, and not through town.',
        'Go east through the valley. What he made for you clears what blocks it.',
    ],
    'step-village': [
        'Somebody here likes one colour too much.',
        'Keep the badge you were given among your things when you face him.',
    ],
    'step-free': [
        'You have what opens the cabin now.',
        'Go back through the cave to where she waits.',
    ],
    'step-lilliput': [
        'There is more by the village than houses.',
        'The cave at its edge leads to the second melody. Try paralysis on what guards it.',
    ],
    'step-band': [
        'They play well, but they can’t leave.',
        'The boss of the park in Twoson has money for you. The owner of the theater takes it.',
    ],
    'step-bus': [
        'What haunts the tunnel can’t stand one thing.',
        'It is music. Get on the bus of those who make it.',
    ],
    'step-ghosts': [
        'Nobody gets out of this town just now.',
        'Somebody by the hotel wants you to follow them. Shop and rest first.',
    ],
    'step-locker': [
        'You are somebody else now, and it is snowing.',
        'The boy in the west room has a key. Try it, then go back to him.',
    ],
    'step-school': [
        'The night is long enough for a walk.',
        'Go over the gate. Something in the drugstore gets you a helper.',
    ],
    'step-lake': [
        'The water is in the way, and somebody lives in it.',
        'Sleep in the tent by the lake, and come back when the wind has dropped.',
    ],
    'step-lab': [
        'Somebody in the snow is good with machines, like you.',
        'Go on south past the circles of stones. Mend broken things as you rest.',
    ],
    'step-machine': [
        'Somebody still calls for help.',
        'The round machine in the laboratory flies.',
    ],
    'step-tent': [
        'One thing in town isn’t what it looks like.',
        'Look at the tents by the edge of town, and have fire ready.',
    ],
    'step-trap': [
        'The dead walk at night. They could stick to something.',
        'Wait for a call and a delivery, then use what you get inside the circus tent.',
    ],
    'step-paper': ['A trap works best with nobody near it.', 'Sleep a night at the hotel.'],
    'step-graves': [
        'The two in the graveyard don’t stand there any more.',
        'Go down where they stood. The passage is long.',
    ],
    'step-password': [
        'Somebody small knows more than they seem to.',
        'Cross the cave beyond the falls, and ask in the cave behind their houses.',
    ],
    'step-belch': [
        'Somebody down there is always hungry.',
        'Wait behind the waterfall and do nothing. Inside, offer the jar of honey before you hit.',
    ],
    'step-milky': [
        'You are close to another melody.',
        'The cave is by the valley of the small people. Fire does most in it.',
    ],
    'step-desert': [
        'The sun shines again, and a road is free.',
        'Take the other tunnel out of Threed, with Wet towels against the heat.',
    ],
    'step-mine': [
        'Somebody by the road digs, and has nothing to eat.',
        'Give him food, go away for a while, and come back.',
    ],
    'step-gem': [
        'Those you helped have something to thank you with.',
        'Go on to the city. They call you back.',
    ],
    'step-theater': [
        'You hear a band you know.',
        'They owe the owner of the theater in Fourside. What the miners gave you is worth a lot.',
    ],
    'step-store': [
        'A big shop in the city has opened its doors.',
        'Shop first. Then go to the top of the Department Store.',
    ],
    'step-alley': [
        'Somebody you know has been hurt.',
        'They lie outside Jackie’s Cafe. Then look behind its counter.',
    ],
    'step-moon': [
        'Nothing here means what it says.',
        'Say no for yes. Somebody in the south-west sends you to one you can’t see.',
    ],
    'step-monkeys': [
        'Out in the sand, somebody wise lives behind many doors.',
        'Each monkey by a door wants one thing. Make room in your bags first.',
    ],
    'step-maid': [
        'A machine you were given makes a dish somebody loves.',
        'She stands out in the city. Give it to her there.',
    ],
    'step-top': [
        'There is one tower you haven’t been to the top of.',
        'The last guard mends itself: hold out rather than spend all you have.',
    ],
    'step-rainy': [
        'You can fly again.',
        'Take the machine in Threed back to the snow. The cave is north of the laboratory.',
    ],
    'step-fly': [
        'Something new stands in the laboratory in the snow.',
        'Get in: it flies further south than the old one.',
    ],
    'step-cake': [
        'By the sea they talk of a cake.',
        'You need a number to get into the Stoic Club. Who bakes the cake is in there.',
    ],
    'step-trial': [
        'Somebody far away is nearly done with their lessons.',
        'Climb to the place of emptiness, sit down, and don’t let anybody call you away.',
    ],
    'step-ruby': [
        'A museum by the sea holds something very old.',
        'The man upstairs wants a Tiny ruby for a look at it.',
    ],
    'step-writing': [
        'You may go in now.',
        'Read what is on the wall, and take the copy the man there has.',
    ],
    'step-autograph': [
        'The other museum has found something too.',
        'Its keeper in Fourside wants the singer’s autograph. She is at the theater.',
    ],
    'step-sewer': [
        'There is more under the museum than they show.',
        'Go down where its keeper stood, and on through the sewers.',
    ],
    'step-rabbits': [
        'You have carried a strange key for a while.',
        'It is shaped like a carrot, and in Dalaam rabbits of stone stand in a way.',
    ],
    'step-pink': [
        'The way the rabbits stood in is free.',
        'Two guard the melody in the cave. Blind them with a flash.',
    ],
    'step-sail': [
        'The next part of the way is over water.',
        'Ask in the harbour of Toto, at the end of the beach.',
    ],
    'step-sphinx': [
        'The old writing tells you how to step.',
        'Look at your copy, then tread on the five plates before the Sphinx in its order.',
    ],
    'step-pyramid': [
        'The Sphinx has let you by.',
        'Go down through the pyramid, and heal before you touch the great casket.',
    ],
    'step-tower': [
        'South of the pyramid somebody built themselves a tower.',
        'You get its key beside it. Go up floor by floor.',
    ],
    'step-submarine': [
        'Your tall friend can’t go on.',
        'Go back inside and down: something there swims.',
    ],
    'step-light': [
        'It is too dark here to see.',
        'What you took from the pyramid is an eye. Use it.',
    ],
    'step-barf': [
        'Something you have met waits in the swamp.',
        'It stands before the village. Hold out with everybody well, and help comes.',
    ],
    'step-shy': ['A whole village here won’t say a word.', 'One of them does talk. Ask them all.'],
    'step-stones': [
        'People you know have been taken.',
        'The iron statue in the ring of stones gives way to what the mouse in the laboratory has.',
    ],
    'step-read': [
        'Those who are shy could read about it.',
        'The book is in the library in the town you come from.',
    ],
    'step-book': [
        'They talk now. Somebody there can lift what you can’t.',
        'Ask whoever stands by the big stone.',
    ],
    'step-lumine': [
        'There is a hole where the stone was.',
        'Go down from the village of the shy. Use fire, ice and blows on what waits in the hall.',
    ],
    'step-fire': [
        'Down here everything is bigger than you.',
        'Run past the beasts to the spring, and have all the other melodies first.',
    ],
    'step-mind': [
        'You know this place better than anybody.',
        'Ask in the house of the Flying Men for one to come along. Then go down through the sea.',
    ],
    'step-lacking': [
        'Somebody has built something while you were away.',
        'Speak to the inventor in Saturn Valley.',
    ],
    'step-piece': [
        'It began with something that fell.',
        'A piece of it still lies on the hill in Onett.',
    ],
    'step-hand': ['You have what the machine lacks.', 'Give it to the inventor in Saturn Valley.'],
    'step-bring': [
        'What they build needs a night.',
        'Rest, then tell the inventor that you are ready.',
    ],
    'step-distorter': [
        'Once you say yes, there is no way back.',
        'Fill your bags and see to all you still want to do before that.',
    ],
    'step-past': [
        'Blows alone don’t end this.',
        'Somebody has a command that isn’t for fighting. Use it again and again.',
    ],
    'step-home': ['It is over. Take your time.', 'Somebody waits for you at home.'],
};
