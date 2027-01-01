/*
 * The story in short steps, in our own words: the place, and the one trick worth knowing. Nothing
 * here is the game's text, and no title says how a step turns out. A step is over once any of its
 * marks is in the save's own list (`over`), or once anything after it is.
 */

export interface Step {
    /** Never changes once released: a player's own ticks are kept by it. */
    readonly id: `step-${string}`;
    readonly title: string;
    readonly text: string;
    /** The place it is done in, by its paint (places.ts), and the pin there that it is done at. */
    readonly place: `place-${number}`;
    readonly pin?: `goal-${number}` | `sanctuary-${number}`;
    /** Marks it takes besides, every one of them. */
    readonly also?: readonly number[];
    /** For a chapter's last step that can be done early: the steps before it that a later chapter needs. Its tick waits for them,
     * since Next leaves a chapter for good once its last step is done. They aren't behind him for what else their chapter has done. */
    readonly waitsFor?: ReadonlyArray<Step['id']>;
    /** None for the last, which the game never saves. */
    readonly over: readonly number[];
    /** The things the game asks for there, by number. */
    readonly needs?: readonly number[];
}

export interface Chapter {
    readonly id: `chapter-${string}`;
    readonly title: string;
    readonly steps: readonly Step[];
}

const FIRST: readonly Chapter[] = [
    {
        id: 'chapter-onett',
        title: 'Something Fell on the Hill',
        steps: [
            {
                id: 'step-hill',
                title: 'See what fell on the hill',
                text: 'Dress, go out and follow the road up. The way to the top is shut tonight: speak to the neighbour’s boy there, then go home to bed.',
                place: 'place-8',
                /* in bed; then, once the door is answered, the second in its stead */
                over: [530, 30],
            },
            {
                id: 'step-brother',
                title: 'Find the neighbour’s little brother',
                text: 'Go up the same road again, to the very top. Take the dog along, and look behind what fell.',
                place: 'place-8',
                pin: 'goal-124',
                over: [100],
            },
            {
                id: 'step-neighbours',
                title: 'Take both boys home',
                text: 'Theirs is the big house beside yours. One fight on the way looks hopeless: just hold out, for you aren’t alone in it.',
                place: 'place-86',
                pin: 'goal-44',
                over: [107],
            },
            {
                id: 'step-gang',
                title: 'Face the gang at the arcade',
                text: 'Buy a bat and something to eat first. Go in at the front of the arcade and out at the back, where their leader waits. Eat before his machine takes over: it hits harder than he does.',
                place: 'place-8',
                pin: 'goal-146',
                over: [64],
            },
            {
                id: 'step-mayor',
                title: 'Ask the mayor for a key',
                text: 'He is upstairs in the Town Hall, and only sees whoever has dealt with the gang.',
                place: 'place-120',
                pin: 'goal-86',
                over: [80],
            },
            {
                id: 'step-shack',
                title: 'Open the shack with the key',
                text: 'The key opens the shack on the hill in the north, and a cave climbs up behind it. Go in rested, and with food.',
                place: 'place-8',
                pin: 'goal-147',
                over: [108],
                needs: [170],
            },
            {
                id: 'step-giant',
                title: 'Climb the cave to the first melody',
                text: 'The way up leads through the back of the shack. In the fight at its end beat the small ones first. Then walk up to the footprint.',
                place: 'place-8',
                pin: 'sanctuary-1',
                over: [182],
            },
            {
                id: 'step-police',
                title: 'Have the road out of town opened',
                text: 'Ask at the police station. Go in rested and with food: five fights come one after another.',
                place: 'place-143',
                pin: 'goal-67',
                over: [105],
            },
        ],
    },
    {
        id: 'chapter-twoson',
        title: 'The Girl from the Preschool',
        steps: [
            {
                id: 'step-park',
                title: 'Ask after the girl at the preschool',
                text: 'She is gone. The boss of Burglin Park knows more, but he fights first and talks after: he jumps down from a roof when you come close.',
                place: 'place-16',
                over: [66],
            },
            {
                id: 'step-inventor',
                title: 'Give the hungry inventor a chance',
                text: 'Two boys in Twoson ask for money. The untidy one, with a mouse, is worth it: bring him food too. Once something in the valley stops you, he phones, and you fetch what he made.',
                place: 'place-97',
                pin: 'goal-221',
                over: [112],
            },
            {
                id: 'step-cabin',
                title: 'Cross the valley to the cabin',
                text: 'Peaceful Rest Valley is long: carry food. Go through the village on the far side and the cave beyond it. Whoever you find gives you a badge to keep on you.',
                place: 'place-204',
                pin: 'goal-437',
                needs: [184],
                over: [86],
            },
            {
                id: 'step-village',
                title: 'Meet the man who paints it all blue',
                text: 'He is at the end of the hall in the village. With the badge among your things his lightning goes back to him.',
                place: 'place-154',
                pin: 'goal-376',
                over: [68],
            },
            {
                id: 'step-free',
                title: 'Go back to the cabin with the key',
                text: 'She fights beside you from now on. She starts weak, so buy her a pan and stay near the village for a while.',
                place: 'place-204',
                over: [13],
                needs: [171],
            },
            {
                id: 'step-lilliput',
                title: 'Hear the second melody',
                text: 'The cave is at the edge of the village. What guards its end shrugs off ice, but paralysis nearly always holds it still.',
                place: 'place-52',
                pin: 'sanctuary-2',
                over: [183],
            },
            {
                id: 'step-band',
                title: 'Help the band out of its debt',
                text: 'See her parents, then the boss of Burglin Park: he gives you a wad of bills. At the Chaos Theater watch the show, go behind the stage, and take the money to the owner upstairs.',
                place: 'place-168',
                over: [309],
                needs: [125, 180],
            },
            {
                id: 'step-bus',
                title: 'Ride with the band through the tunnel',
                text: 'On foot the ghosts in the tunnel always throw you out. They can’t stand the band’s music.',
                place: 'place-24',
                over: [211],
            },
        ],
    },
    {
        id: 'chapter-threed',
        title: 'A Town of Ghosts',
        steps: [
            {
                id: 'step-ghosts',
                title: 'Look around the dark town',
                text: 'Every road out is blocked. Shop and rest, then follow the stranger beside the hotel.',
                place: 'place-137',
                /* somebody else's part begins */
                over: [128],
            },
            {
                id: 'step-locker',
                title: 'Try the key on the lockers',
                text: 'You are somebody else now. A boy in the west room gives you a key: try it on the lockers, then tell him how it went.',
                place: 'place-176',
                pin: 'goal-594',
                over: [88],
                needs: [205],
            },
            {
                id: 'step-school',
                title: 'Slip out of the school in the snow',
                text: 'Climb over the gate and go down to the drugstore. Gum buys you a helper there.',
                place: 'place-167',
                pin: 'goal-609',
                over: [22],
            },
            {
                id: 'step-lake',
                title: 'Get across the lake',
                text: 'Sleep in the tent of the watchers. When the wind drops, send the monkey up with its gum by the shore.',
                place: 'place-104',
                pin: 'goal-630',
                over: [129],
                needs: [104],
            },
            {
                id: 'step-lab',
                title: 'Find the laboratory',
                text: 'The way leads through a dungeon somebody is proud of, past circles of stones, and through caves. Mend broken things as you rest: some are strong weapons.',
                place: 'place-185',
                pin: 'goal-615',
                over: [127],
            },
            {
                id: 'step-machine',
                title: 'Fly to the voice that called',
                text: 'Take the round machine in the laboratory. Once down, open the locked door with the machine from the school.',
                place: 'place-185',
                needs: [172],
                over: [14],
            },
            {
                id: 'step-tent',
                title: 'Look closely at the tents',
                text: 'One by the edge of town isn’t a tent. Fire hurts it. Search the trash can it leaves: you want that jar later.',
                place: 'place-24',
                over: [69],
            },
            {
                id: 'step-trap',
                title: 'Set a trap in the big tent',
                text: 'A phone call and a delivery bring you Zombie paper. Use it inside the circus tent.',
                place: 'place-200',
                over: [124],
                needs: [174],
            },
            {
                id: 'step-paper',
                title: 'Sleep while the trap does its work',
                text: 'Take a room at the hotel in Threed and sleep the night through.',
                place: 'place-137',
                over: [300],
            },
            {
                id: 'step-graves',
                title: 'Go down through the graveyard',
                text: 'The two who guarded the way are gone. The passage is long, and one more waits near its end.',
                place: 'place-217',
                pin: 'goal-590',
                over: [603],
            },
        ],
    },
    {
        id: 'chapter-saturn',
        title: 'Behind the Waterfall',
        steps: [
            {
                id: 'step-password',
                title: 'Ask the small people for the password',
                text: 'Their valley is through the cave beyond the falls. One in the cave behind their houses knows it.',
                place: 'place-234',
                pin: 'goal-739',
                over: [131],
            },
            {
                id: 'step-belch',
                title: 'Clear out the base',
                text: 'Stand behind the waterfall and do nothing for three minutes. The master of the base can’t be hurt while he is hungry: use the jar of honey first, and hit him while he eats.',
                place: 'place-226',
                pin: 'goal-697',
                over: [71],
                needs: [105],
            },
            {
                id: 'step-milky',
                title: 'Hear the melody past the valley',
                text: 'Take the coffee and rest first. The cave is by the valley. Fire hurts what guards it most.',
                place: 'place-53',
                pin: 'sanctuary-4',
                over: [185],
            },
            {
                id: 'step-desert',
                title: 'Go through the other tunnel',
                text: 'The sun is back over Threed and the ghosts are gone. Bring Wet towels: the desert gives you sunstroke.',
                place: 'place-64',
                over: [370],
            },
        ],
    },
];

const SECOND: readonly Chapter[] = [
    {
        id: 'chapter-desert',
        title: 'The Desert and the City',
        steps: [
            {
                id: 'step-mine',
                title: 'Clear the gold mine',
                text: 'Give the digger by the road some food, then come back later: he has dug a mine. Five of a kind hide in its maze, and each fight is the same.',
                place: 'place-240',
                over: [282],
            },
            {
                id: 'step-gem',
                title: 'See what the miners found',
                text: 'Go on to the city and a call brings you back to them. Keep what they give you.',
                place: 'place-64',
                pin: 'goal-770',
                over: [90],
            },
            {
                id: 'step-theater',
                title: 'Free the band once more',
                text: 'The band plays in Fourside now, at the Topolla Theater, and owes even more. See the show, then offer the owner your find.',
                place: 'place-186',
                over: [146],
                needs: [182],
            },
            {
                id: 'step-store',
                title: 'Go up through the dark store',
                text: 'The Department Store has opened. Shop before you go to the top: once the lights are out, the goods bite.',
                place: 'place-140',
                pin: 'goal-941',
                over: [139],
            },
            {
                id: 'step-alley',
                title: 'Hear what lies behind the cafe',
                text: 'Somebody you know lies outside Jackie’s Cafe. Then go in and look behind the counter.',
                place: 'place-32',
                pin: 'goal-952',
                over: [145],
            },
            {
                id: 'step-moon',
                title: 'Find the statue in the city of lights',
                text: 'Yes means no here, and no means yes. The man in the way lets you by only with somebody who can’t be seen: look in the empty corners. Some who greet you send you across town.',
                place: 'place-33',
                pin: 'goal-1406',
                over: [75],
            },
            {
                id: 'step-monkeys',
                title: 'Go through the monkeys’ caves',
                text: 'They are out in the desert. Each monkey by a door wants one thing: the shops sell some, and the rest lie in the caves. Make room among your things first.',
                place: 'place-213',
                pin: 'goal-829',
                over: [554],
            },
            {
                id: 'step-maid',
                title: 'Bring the maid her yogurt',
                text: 'She works high up in the Monotoli Building. Then she lets you on past the 47th floor.',
                place: 'place-83',
                pin: 'goal-871',
                over: [141],
                needs: [139],
            },
            {
                id: 'step-top',
                title: 'Go to the top of the tower',
                text: 'Guard robots stand in the halls. The last one mends itself: hold out rather than spend all you have.',
                place: 'place-116',
                pin: 'goal-874',
                over: [15],
            },
            {
                id: 'step-rainy',
                title: 'Hear the melody in the snow',
                text: 'The flying machine in Threed is mended and takes you to the laboratory in the snow. The cave is north of it. Fire hurts what guards the melody most.',
                place: 'place-105',
                pin: 'sanctuary-3',
                over: [184],
            },
            {
                id: 'step-fly',
                title: 'Take to the air again',
                text: 'In the laboratory in the snow a new flying machine stands ready. It goes on south.',
                place: 'place-185',
                over: [215],
            },
        ],
    },
    {
        id: 'chapter-sea',
        title: 'Over the Sea',
        steps: [
            {
                id: 'step-cake',
                title: 'Eat the cake on the beach',
                text: 'In Summers get the Stoic Club’s number, call, and go in. Whoever talks there of her cakes sells them by the sea afterwards.',
                place: 'place-56',
                pin: 'goal-1069',
                over: [149],
            },
            {
                id: 'step-trial',
                title: 'Finish the prince’s training',
                text: 'Climb to the place of emptiness and sit. Let anybody call you, and don’t go with them; to whatever is taken from you, say yes. Then go back to your master.',
                place: 'place-73',
                pin: 'goal-1089',
                over: [16],
            },
            {
                id: 'step-ruby',
                title: 'Pay for a look at the old writing',
                text: 'The man upstairs in the museum wants a small red gem before he lets you by. Tiny rubies are to be had close by.',
                place: 'place-187',
                pin: 'goal-1037',
                over: [346],
                needs: [208],
            },
            {
                id: 'step-writing',
                title: 'Read the old writing in the museum',
                text: 'It is in the room upstairs. Leave a free place among somebody’s things: the man has a copy of it to give. Answer the phone on your way out.',
                place: 'place-187',
                pin: 'goal-1038',
                /* the man’s copy of it, which he gives whoever speaks to him; and the wall itself, read with the prince there */
                over: [343],
                also: [148],
            },
            {
                id: 'step-autograph',
                title: 'Bring the singer’s autograph to the museum',
                text: 'The keeper of the museum in Fourside found something and wants the singer’s autograph for a look: ask her at the theater.',
                place: 'place-169',
                pin: 'goal-908',
                over: [58],
                needs: [183],
            },
            {
                id: 'step-sewer',
                title: 'Hear the melody under Fourside',
                text: 'Go down where the keeper lets you by now. The melody is beyond the sewers. Take the carrot that lies there.',
                place: 'place-32',
                pin: 'sanctuary-5',
                over: [186],
            },
            {
                id: 'step-rabbits',
                title: 'Move the rabbits of stone',
                text: 'Stone rabbits stand in the way in Dalaam. The key shaped like a carrot moves them.',
                place: 'place-72',
                pin: 'goal-1107',
                over: [652],
                needs: [253],
            },
            {
                id: 'step-pink',
                title: 'Hear the melody behind the rabbits',
                text: 'A flash blinds the two who guard the melody more easily than ice or fire hurts them.',
                place: 'place-75',
                pin: 'sanctuary-6',
                over: [187],
            },
            {
                id: 'step-sail',
                title: 'Sail from the harbour',
                text: 'The harbour is at the end of the beach, in Toto. Go aboard rested: something waits out at sea.',
                place: 'place-56',
                pin: 'goal-1065',
                waitsFor: ['step-ruby', 'step-writing'],
                over: [217],
            },
        ],
    },
    {
        id: 'chapter-sands',
        title: 'The Pyramid and the Swamp',
        steps: [
            {
                id: 'step-sphinx',
                title: 'Dance before the Sphinx',
                text: 'Step on the five plates in the order of the old writing you read: look at your copy of it.',
                place: 'place-144',
                over: [347, 342],
            },
            {
                id: 'step-pyramid',
                title: 'Fetch the treasure of the pyramid',
                text: 'Heal before you touch the great casket. The Hawk eye is near the end: leave a free place among somebody’s things.',
                place: 'place-0',
                pin: 'goal-1195',
                over: [348],
            },
            {
                id: 'step-tower',
                title: 'Climb the tower that is a man',
                text: 'Somebody south of the pyramid gives you its key. At the top say who you are, and he walks with you for a while.',
                place: 'place-216',
                pin: 'goal-1196',
                /* up there; then, once he is stuck, the second in its stead */
                needs: [192],
                over: [756, 274],
            },
            {
                id: 'step-submarine',
                title: 'Take the submarine inside him',
                text: 'Once he is stuck between the palms, go in again and down. It sails across the river.',
                place: 'place-216',
                pin: 'goal-1197',
                over: [218],
            },
            {
                id: 'step-light',
                title: 'Light up the swamp',
                text: 'Use the Hawk eye as soon as it is dark. If it went with the prince, call your sister and have it brought. The deep water hurts: go from shore to shore, and buy what you need from the doctor and the monkeys.',
                place: 'place-51',
                over: [288],
                needs: [175],
            },
            {
                id: 'step-barf',
                title: 'Cross the swamp',
                text: 'An old enemy stands before the village. Fight it with all you have and keep everybody well: once it has had enough, help comes.',
                place: 'place-51',
                pin: 'goal-1229',
                over: [276],
            },
            {
                id: 'step-shy',
                title: 'Visit those too shy to talk',
                text: 'Behind the swamp is a village where nobody speaks to you. The one who does tells of a book.',
                place: 'place-242',
                pin: 'goal-1252',
                over: [154],
            },
            {
                id: 'step-stones',
                title: 'Go under the ring of stones',
                text: 'The mouse in the laboratory in the snow has what takes the iron statue away. The base below is a maze with strong guards. Very rarely one of them leaves the Sword of kings, which is had nowhere else. They are all gone once the one in charge falls, so try for it first. That one heals itself: hit hard and fast.',
                place: 'place-219',
                pin: 'goal-672',
                needs: [210],
                over: [70],
            },
            {
                id: 'step-read',
                title: 'Bring them the book',
                text: 'It is in the library in Onett. Give it to the one who talks to you.',
                place: 'place-242',
                pin: 'goal-1252',
                over: [155],
                needs: [164],
            },
            {
                id: 'step-book',
                title: 'Have the stone lifted',
                text: 'Speak to whoever stands by the big stone, now that they have read it: it is lifted for you.',
                place: 'place-242',
                pin: 'goal-1258',
                over: [153],
            },
            {
                id: 'step-lumine',
                title: 'Hear the melody in the shining hall',
                text: 'Flashes and paralysis do little to its guardian: use fire, ice and blows. Then stand still and read what the wall says.',
                place: 'place-210',
                pin: 'sanctuary-7',
                over: [188],
            },
        ],
    },
    {
        id: 'chapter-under',
        title: 'Under the World',
        steps: [
            {
                id: 'step-fire',
                title: 'Go to the spring of fire',
                text: 'You are tiny here and the beasts are huge: run past them. Buy the best gear in the village below. Fire does next to nothing to the guardian of the melody. Have all the others before you go on.',
                place: 'place-211',
                pin: 'sanctuary-8',
                over: [189],
            },
            {
                id: 'step-mind',
                title: 'Walk through your own mind',
                text: 'You are alone, with only what you carry. The Flying Men in their house each fight beside you, one at a time. Open the presents and buy what you want before you finish here: no way leads back. Then go down through the sea to its middle.',
                place: 'place-212',
                pin: 'goal-1358',
                over: [74],
            },
            {
                id: 'step-lacking',
                title: 'See the new machine in the valley',
                text: 'Go back to Saturn Valley, speak to the inventor from the snow, and step in. It lacks one thing yet.',
                place: 'place-50',
                pin: 'goal-728',
                over: [132],
            },
            {
                id: 'step-piece',
                title: 'Fetch a piece of what fell',
                text: 'It lies on the hill in Onett still. The streets there are full of enemies now, so see first what is new in the shop in Saturn Valley. Leave a free place among somebody’s things.',
                place: 'place-8',
                pin: 'goal-198',
                over: [79],
            },
            {
                id: 'step-hand',
                title: 'Take the piece to the valley',
                text: 'Give it to the inventor in Saturn Valley.',
                place: 'place-50',
                pin: 'goal-728',
                over: [134],
                needs: [193],
            },
            {
                id: 'step-bring',
                title: 'Step into the new machine',
                text: 'Rest a night. Then speak to the inventor again, say you are ready, and step in.',
                place: 'place-50',
                pin: 'goal-728',
                /* set down there; that goes with the next step's own mark */
                over: [332],
            },
            {
                id: 'step-distorter',
                title: 'Hear what the last machine does',
                text: 'Before you say yes to it, fill your bags and see to all you still want to do. You can still walk out from here and use Teleport; after the yes you can’t.',
                place: 'place-74',
                pin: 'goal-1270',
                over: [372],
            },
            {
                id: 'step-past',
                title: 'Go where nobody comes back from',
                text: 'At the very end blows stop helping. Somebody has had one more command all along: use it, again and again.',
                place: 'place-2',
                over: [73],
            },
            {
                id: 'step-home',
                title: 'Go home the long way',
                text: 'Nothing attacks you any more, and everybody has something new to say. It is over when you speak to your mother.',
                place: 'place-131',
                over: [],
            },
        ],
    },
];

export const CHAPTERS: readonly Chapter[] = [...FIRST, ...SECOND];
export const STEPS: readonly Step[] = CHAPTERS.flatMap(({ steps }) => steps);

const GOAL = /^goal-(\d+)$/;
/** Whom a step is done with, by their numbers, and in which place: their pins are drawn for Next alone. */
export const GOALS: ReadonlyMap<number, string> = new Map(
    STEPS.flatMap(({ pin, place }) => {
        const person = GOAL.exec(pin ?? '')?.[1];
        return person === undefined ? [] : [[Number(person), place] as const];
    }),
);
