import { WORLD_IDS } from './places.js';

/*
 * The story in short steps, in our own words: the place, and the one trick worth knowing. Nothing
 * here is the game's text, and no title says how a step turns out. A step is over once any of its
 * marks is in the save's own list of events (`over`), or all of them where it takes all.
 */

/** A tile of a room, as the game counts them: who stands there, or what is set off there. */
export type Spot = readonly [x: number, y: number];

export interface Fight {
    readonly name: string;
    /** The room it begins in, and where; none where the game has no one spot for it. */
    readonly place?: string;
    readonly spot?: Spot;
    readonly tip: string;
    /** Their numbers in the cartridge, for the list of enemies. */
    readonly foes?: readonly number[];
    /** Each name he may ask of, and who has it: where not all of them go by the one name. */
    readonly called?: ReadonlyArray<readonly [name: string, foes: readonly number[]]>;
    /** Which of them it is drawn as, where that isn't the last. */
    readonly drawnAs?: number;
    /** The mark the game sets as this one is won, where the step goes on after it. */
    readonly won?: number;
    /** Or the one it clears then: there since the game began, for him to stand there. */
    readonly gone?: number;
}

export interface Step {
    /** Never changes once released: a player's own ticks are kept by it. */
    readonly id: `step-${string}`;
    readonly title: string;
    readonly text: string;
    /** The room it is done in, or the world; with the pin there that it is done at. */
    readonly place: string;
    readonly pin?: string;
    /** In a room: the spot he is sent to, which the Map marks while the step is next. */
    readonly spot?: Spot;
    /** Any of these marks. A step with none is never told as done: the game doesn't save it. */
    readonly over: readonly number[];
    readonly takesAll?: true;
    /** The game sets its mark as the step begins, and clears this one once it is won. */
    readonly stillThere?: number;
    /** Told once he is on the step: a name can tell. */
    readonly fights?: readonly Fight[];
}

/** Part of the story that is there for one party only, while the three are apart. */
export interface Road {
    readonly people: readonly number[];
    readonly finished: number;
}

export interface Chapter {
    readonly id: `chapter-${string}`;
    readonly title: string;
    readonly road?: Road;
    readonly steps: readonly Step[];
}

const [ONE, TWO] = WORLD_IDS;
/** The marks the roads and the world after hang on. */
export const APART = 0x01a;
export const TURNED = 0x0a4;
export const SHIP_AGAIN = 0x0cd;

const BEFORE: readonly Chapter[] = [
    {
        id: 'chapter-mine',
        title: 'The Mining Town',
        steps: [
            {
                id: 'step-town',
                title: 'Walk through the town to the mine',
                place: 'map-19-0-0',
                pin: 'way-map-19-0-0-1',
                over: [0x12c],
                text: 'Go north through the streets and into the mine. The town’s guards can hardly scratch the machines you ride, and one of their own commands mends them.',
            },
            {
                id: 'step-mine',
                title: 'Go on to the end of the mine',
                place: 'map-41-27-1',
                spot: [42, 5],
                over: [0x135],
                text: 'There is one way through. Save at the first shining spot you see: that is how the game is saved in a place like this.',
                fights: [
                    {
                        name: 'Whelk',
                        place: 'map-41-27-1',
                        spot: [42, 5],
                        tip: 'Hit the head only. While it is drawn in, hold back: the shell pays every blow back with lightning.',
                        foes: [256, 308],
                        drawnAs: 256,
                    },
                ],
            },
            {
                id: 'step-ice',
                title: 'See what lies in the ice',
                place: 'map-42-77-2',
                spot: [87, 12],
                over: [0x001],
                text: 'Walk up to it.',
            },
            {
                id: 'step-back-door',
                title: 'Leave the old man’s house by the back',
                place: 'map-20-0-0',
                spot: [38, 8],
                over: [0x12d],
                text: 'The front is watched. Go out at the other door, over the bridges and into the mine.',
            },
            {
                id: 'step-stand',
                title: 'Hold the cave with three parties',
                place: 'map-51-4-4',
                spot: [15, 40],
                over: [0x003],
                stillThere: 0x631,
                text: 'Put a party in each way up, so that nobody gets past, and change between them with Y. It is over once their leader is beaten, so send your best against him and leave the others where they stand.',
                fights: [
                    {
                        name: 'Marshal',
                        place: 'map-51-4-4',
                        spot: [15, 40],
                        tip: 'He brings two wolves. Beat them first, and heal your party in the menu before you walk into him.',
                        foes: [100],
                    },
                ],
            },
        ],
    },
    {
        id: 'chapter-desert',
        title: 'Over the Desert',
        steps: [
            {
                id: 'step-castle',
                title: 'Walk to the castle in the desert',
                place: ONE,
                pin: 'place-0-55-64-76',
                over: [0x004, 0x108],
                text: 'It stands in the sand, south-west of the mining town. The school beside the gate of the town teaches how to fight, and is worth a look first.',
            },
            {
                id: 'step-castle-talk',
                title: 'Look round the castle, then go back to the king',
                place: 'map-58-95-36',
                spot: [101, 42],
                over: [0x006],
                text: 'Speak to the people in both towers. One of them tells of the king’s brother. Then return to the throne.',
            },
            {
                id: 'step-harbour',
                title: 'Go through the cave to the harbour town',
                place: ONE,
                pin: 'place-0-72-75-102',
                over: [0x00a, 0x00b],
                text: 'If you are still at the castle, speak to the treasure hunter outside: there is more to come first. The cave is south-east of it. The spring inside it heals everybody, for nothing and as often as you like. The king can buy tools at his own castle that hit every enemy at once.',
            },
            {
                id: 'step-mountain',
                title: 'Climb the mountain in the north-east',
                place: ONE,
                pin: 'place-0-95-102-100',
                over: [0x00d, 0x00e, 0x00f],
                text: 'Ask in the town and at the cabin on the way who has been living there. Take Tonics and a tent along: there is no shop on the mountain.',
            },
            {
                id: 'step-ridge',
                title: 'Find the way over the top',
                place: 'map-98-0-0',
                spot: [23, 32],
                over: [0x010],
                text: 'Somebody is always just ahead of you. Paths that seem to end go on through the caves.',
                fights: [
                    {
                        name: 'Vargas',
                        place: 'map-98-0-0',
                        spot: [23, 32],
                        tip: 'Beat his two bears first. When he is left alone with one of you, only a Blitz ends it: choose Blitz, then press left, right, left and A.',
                        foes: [259, 333],
                        called: [['Vargas', [259]]],
                        drawnAs: 259,
                    },
                ],
            },
            {
                id: 'step-hideout',
                title: 'Look for the hideout past the mountain',
                place: ONE,
                pin: 'place-0-108-104-64',
                over: [0x011, 0x012],
                text: 'It is in the rocks north of where you come down.',
            },
            {
                id: 'step-answer',
                title: 'Give their leader an answer',
                place: 'map-108-0-0',
                spot: [14, 49],
                over: [0x017, 0x018, 0x019],
                text: 'He waits outside, past the big room. Yes brings a Gauntlet. Refuse him three times instead and somebody gives you a Genji Glove, which lets one of you hold two weapons.',
            },
            {
                id: 'step-raft',
                title: 'Take the raft down the river',
                place: 'map-113-0-0',
                spot: [31, 51],
                over: [APART],
                text: 'The raft goes by itself but for the forks. The old man must not fall, or the game is over: put him in the back row, and let him heal, which costs him nothing.',
                fights: [
                    {
                        name: 'Ultros',
                        place: 'map-114-0-0',
                        spot: [6, 15],
                        tip: 'Weak to fire and lightning, and at home in water. He is after whoever is weakest, so keep everybody’s HP up.',
                        foes: [300],
                    },
                ],
            },
        ],
    },
    {
        id: 'chapter-road-river',
        title: 'The Road by the River',
        road: { people: [0, 4], finished: 0x021 },
        steps: [
            {
                id: 'step-river-gate',
                title: 'Get into the mining town unseen',
                place: ONE,
                pin: 'place-0-20-84-33',
                over: [0x020],
                text: 'The guards at the gate don’t know you. Try the wall by the way you once left the town: something there opens.',
            },
            {
                id: 'step-river-house',
                title: 'Go through the mine to the old man’s house',
                place: 'map-30-52-24',
                spot: [66, 35],
                over: [0x021],
                text: 'On the way a light shows you how to cross a floor. Watch it to the end before you take a step, then walk just as it went. The mine leads out behind the house.',
            },
        ],
    },
    {
        id: 'chapter-road-town',
        title: 'The Road through the Harbour Town',
        road: { people: [1, 6], finished: 0x01e },
        steps: [
            {
                id: 'step-town-clothes',
                title: 'Find a way under the rich man’s house',
                place: 'map-83-16-2',
                spot: [35, 14],
                over: [0x01c, 0x01d],
                text: 'Clothes let you pass here, and you can steal them in a fight: a merchant’s, and a soldier’s. Bring the old man behind the shops the drink he wants, dressed as a merchant. The boy on his stairs then asks for a password: it is Courage.',
            },
            {
                id: 'step-town-clock',
                title: 'Wind the clock down in the cellar',
                place: 'map-84-4-43',
                spot: [18, 49],
                over: [0x10d],
                text: 'The guard who sleeps by the cell has the key for it. Look before you leave him.',
            },
            {
                id: 'step-town-tunnel',
                title: 'Follow the tunnel out of the town',
                place: 'map-86-47-25',
                spot: [52, 29],
                over: [0x01b],
                text: 'Several walls in here are open though they don’t look it, and there are chests behind them.',
            },
            {
                id: 'step-town-cave',
                title: 'Go back through the cave to the desert',
                place: ONE,
                pin: 'place-0-69-75-102',
                over: [0x01e],
                text: 'Listen for the noise in the ground, and heal at the spring before you go on to the far end.',
                fights: [
                    {
                        name: 'TunnelArmr',
                        place: 'map-70-0-0',
                        spot: [47, 38],
                        tip: 'Weak to lightning and water. Runic takes in its spells: use it each turn, and let the other one strike.',
                        foes: [260],
                    },
                ],
            },
        ],
    },
    {
        id: 'chapter-road-east',
        title: 'The Road through the East',
        road: { people: [2, 3, 5, 11], finished: 0x044 },
        steps: [
            {
                id: 'step-east-camp',
                title: 'Go south from the lone house to the camp',
                place: ONE,
                pin: 'place-0-117-179-71',
                over: [0x02b],
                text: 'Speak to the man with the dog at the house before you set out: he comes along for nothing. A merchant may stop there too.',
            },
            {
                id: 'step-east-chase',
                title: 'Listen in at the camp, then go after its leader',
                place: 'map-117-0-0',
                over: [0x031],
                text: 'Wait behind the tents until they have done talking. When you lead the knight on his castle wall, go for the leader and leave his men.',
            },
            {
                id: 'step-east-castle',
                title: 'Look for anyone left in the castle',
                place: 'map-124-26-24',
                spot: [28, 36],
                over: [0x032],
                text: 'Go to the king first, then to the knight’s own rooms.',
            },
            {
                id: 'step-east-escape',
                title: 'Break out of the camp',
                place: 'map-119-0-0',
                spot: [36, 14],
                over: [0x037],
                text: 'Help the knight, then take what stands about there and make for the way out. Healing costs nothing while you ride.',
            },
            {
                id: 'step-east-forest',
                title: 'Find a way through the forest',
                place: ONE,
                pin: 'place-0-132-178-82',
                over: [0x038],
                text: 'It is south of the castle. Fill up at the spring inside: what comes next is long.',
            },
            {
                id: 'step-east-train',
                title: 'Get to the engine at the front',
                place: 'map-141-0-0',
                spot: [32, 7],
                over: [0x03b],
                text: 'You can’t get off again, so go through the cars. When you are followed over the roofs, let the cars behind you go. Then stop it at the front.',
                fights: [
                    {
                        name: 'GhostTrain',
                        place: 'map-141-0-0',
                        spot: [32, 7],
                        tip: 'It is undead: one Fenix Down ends it. Fire, lightning and pearl hurt it too.',
                        foes: [262],
                    },
                ],
            },
            {
                id: 'step-east-boy',
                title: 'Jump down the falls, and feed the wild boy',
                place: ONE,
                pin: 'place-0-157-220-115',
                over: [0x03f],
                text: 'Past the falls lies a wide plain, with a village at its east end that sells Dried Meat. Buy some, and fight on the plain until the boy turns up. Give it to him rather than hitting him.',
                fights: [
                    {
                        name: 'Rizopas',
                        place: 'map-156-0-0',
                        spot: [13, 10],
                        tip: 'On the way down small fish come first, then this one. It is weak to lightning.',
                        foes: [340, 341],
                        called: [['Rizopas', [341]]],
                    },
                ],
            },
            {
                id: 'step-east-helmet',
                title: 'Look for the boy’s treasure in the mountain',
                place: ONE,
                pin: 'place-0-167-214-148',
                over: [0x041],
                text: 'The mountain is at the south end of the plain. Follow the boy through the cave.',
            },
            {
                id: 'step-east-current',
                title: 'Dive in, and take a ship from the port',
                place: ONE,
                pin: 'place-0-169-117-61',
                over: [0x044],
                text: 'The current takes you along. Where it splits, the arrows choose, and there are chests in the caves on the way. In the port, speak to the sailor at the ship.',
            },
        ],
    },
    {
        id: 'chapter-together',
        title: 'Together Again',
        steps: [
            {
                id: 'step-roads',
                title: 'Follow each of the three roads',
                place: ONE,
                over: [0x045, 0x046],
                text: 'They can be done in any order, and each has a save of its own. All three have to be done before the story goes on.',
            },
            {
                id: 'step-cliffs',
                title: 'Hold the cliffs with three parties',
                place: 'map-22-0-0',
                spot: [19, 37],
                over: [0x046],
                text: 'As in the cave: a party in each way, Y to change. Give each of them somebody who can heal. It ends when the one at the back is beaten.',
                fights: [
                    {
                        name: 'Kefka',
                        place: 'map-22-0-0',
                        spot: [19, 37],
                        tip: 'Runic takes in his spells. He carries an Elixir and an Ether to steal, and runs once he has had enough.',
                        foes: [330],
                    },
                ],
            },
            {
                id: 'step-search',
                title: 'Choose who goes after the girl who flew off',
                place: 'map-30-52-24',
                over: [0x048],
                text: 'Whoever stays can be fetched again later. Take the king along: his castle is the way on.',
            },
            {
                id: 'step-west',
                title: 'Take the castle to the other side of the mountains',
                place: 'map-61-1-26',
                spot: [6, 33],
                over: [0x10c],
                text: 'Speak to the old man by the engines, down in the castle.',
            },
            {
                id: 'step-tower',
                title: 'Climb the tall house in the town of thieves',
                place: ONE,
                pin: 'place-0-221-21-92',
                over: [0x053, 0x054],
                text: 'Ask in Kohlingen and Jidoor where the girl flew. Then go north from Jidoor, up into the hills. Nobody in that town tells the truth. On the way up, some gaps can be jumped: just walk at them.',
                fights: [
                    {
                        name: 'Dadaluma',
                        place: 'map-221-0-0',
                        spot: [30, 14],
                        tip: 'Weak to poison. He heals himself and calls helpers late in the fight. He has a Jewel Ring or a Sneak Ring to steal.',
                        foes: [263],
                        gone: 0x34a,
                    },
                ],
            },
        ],
    },
    {
        id: 'chapter-opera',
        title: 'An Evening Out',
        steps: [
            {
                id: 'step-letter',
                title: 'Ask at the rich man’s house in Jidoor',
                place: ONE,
                pin: 'place-0-198-27-130',
                over: [0x10e],
                text: 'It is the big one at the top of the town. Read what the man there drops.',
            },
            {
                id: 'step-overture',
                title: 'Go to the opera house, and watch the start',
                place: ONE,
                pin: 'place-0-237-45-154',
                over: [0x055],
                text: 'It stands alone, south of Jidoor.',
            },
            {
                id: 'step-aria',
                title: 'Learn the words, then go on stage',
                place: 'map-238-96-1',
                spot: [97, 7],
                /* set as the scene on stage ends: a failed try never gets there */
                over: [0x111],
                text: 'Read the pages in the dressing room more than once: on stage you choose the next line yourself. After the song, take the flowers up to the balcony. Too many wrong ones and you start the evening over.',
            },
            {
                id: 'step-rafters',
                title: 'Get up above the stage in time',
                place: 'map-235-0-0',
                spot: [15, 7],
                over: [0x111],
                stillThere: 0x34b,
                text: 'You have five minutes, once you have told the man in charge about the letter. Ask by the switches at the right end of the hall, and pull the one farthest right. Rats on the beams cost time, so go round them.',
                fights: [
                    {
                        name: 'Ultros',
                        place: 'map-235-0-0',
                        spot: [15, 7],
                        tip: 'As on the river: fire and lightning. He turns some of you into imps; Green Cherry undoes it.',
                        foes: [301],
                    },
                ],
            },
            {
                id: 'step-gambler',
                title: 'Talk the owner of the airship round',
                place: 'map-7-7-1',
                spot: [12, 8],
                over: [0x05d, 0x05e],
                text: 'Look about on board before you go on.',
            },
        ],
    },
    {
        id: 'chapter-empire',
        title: 'Behind the Factory',
        steps: [
            {
                id: 'step-factory',
                title: 'Get into the factory behind the capital',
                place: ONE,
                pin: 'place-0-242-120-187',
                over: [0x060, 0x068],
                text: 'You land by a harbour in the south. The capital is in the middle of that land. An old man by the crates there helps you past the guards. Inside, ride the belts and hooks down.',
                fights: [
                    {
                        name: 'Ifrit and Shiva',
                        place: 'map-264-1-1',
                        spot: [3, 8],
                        tip: 'They change places. Ifrit is weak to ice and drinks fire, Shiva the other way round. Plain blows are safe on both.',
                        foes: [264, 265],
                        called: [
                            ['Ifrit', [265]],
                            ['Shiva', [264]],
                        ],
                    },
                ],
            },
            {
                id: 'step-lab',
                title: 'Go through to the end of the laboratory',
                place: 'map-272-2-45',
                spot: [9, 51],
                over: [0x069],
                text: 'Save before the last room, and be ready for more than one fight after it: the way out is a ride.',
                fights: [
                    {
                        name: 'Number 024',
                        place: 'map-273-22-46',
                        spot: [25, 51],
                        tip: 'What it is weak to keeps changing. Strike with what has no element. It has a Rune Edge or a Drainer to steal.',
                        foes: [266],
                        gone: 0x649,
                    },
                    {
                        name: 'Number 128',
                        tip: 'It takes in ice. The blades grow back, so go for the body.',
                        foes: [267, 319, 320],
                    },
                ],
            },
            {
                id: 'step-cranes',
                title: 'Get back on board',
                place: ONE,
                pin: 'place-0-242-120-187',
                over: [0x06b],
                text: 'Heal and save as soon as you are out. There is one more thing in the way.',
                fights: [
                    {
                        name: 'The two Cranes',
                        place: 'map-240-1-0',
                        spot: [52, 40],
                        tip: 'One takes in fire and the other lightning. Water hurts both; with fire or lightning, mind which one you aim at.',
                        foes: [269, 270],
                    },
                ],
            },
            {
                id: 'step-return',
                title: 'Bring what you found to the girl',
                place: ONE,
                pin: 'place-0-221-21-92',
                over: [0x070],
                text: 'The girl who flew off is still at the top of the tall house in the town of thieves.',
            },
        ],
    },
    {
        id: 'chapter-gate',
        title: 'The Gate in the East',
        steps: [
            {
                id: 'step-plan',
                title: 'Hear what they plan in the mining town',
                place: ONE,
                pin: 'place-0-20-84-33',
                over: [0x076],
                text: 'You have the airship now, so all you passed by can be reached. Missions lists it.',
            },
            {
                id: 'step-gate',
                title: 'Go down to the gate under the mountain',
                place: ONE,
                pin: 'place-0-382-169-194',
                /* set on the way back, once he has walked out of the base: at the gate itself it is 0x079 */
                over: [0x07b],
                text: 'The girl who flew off has to be in the party. The way is through the empty base in the east, and down a cave of fire. Its bridges come and go: wait for the step to be there. Look for switches in the walls. Once all is said at the gate, walk back out the way you came.',
            },
            {
                id: 'step-capital-again',
                title: 'Walk to the capital',
                place: ONE,
                pin: 'place-0-253-120-187',
                over: [0x07c],
                text: 'The airship needs mending, so go on foot. Inside the castle you get four minutes to speak to as many soldiers as you can, and some want a fight. Each one counts.',
            },
            {
                id: 'step-dinner',
                title: 'Sit down to dinner',
                place: 'map-251-70-7',
                spot: [80, 20],
                over: [0x07d],
                text: 'Be polite, stay on the matter, and remember which question you asked first: you will be asked. What you get at the end depends on the soldiers and on your answers.',
            },
        ],
    },
    {
        id: 'chapter-island-village',
        title: 'Over the Sea',
        steps: [
            {
                id: 'step-ship',
                title: 'Take the ship from the southern harbour',
                place: ONE,
                pin: 'place-0-323-138-203',
                over: [0x087, 0x089],
                text: 'Speak to the general at the ship, then sleep at the inn.',
            },
            {
                id: 'step-village',
                title: 'Ask in the village on the far island',
                place: ONE,
                pin: 'place-0-343-250-128',
                over: [0x08d],
                text: 'It lies on the east side of the island. The people are hiding something. The old man near the top of the village is the one to ask.',
            },
            {
                id: 'step-fire',
                title: 'Stay at the inn, then go into the burning house',
                place: 'map-351-39-36',
                spot: [46, 53],
                over: [0x090],
                text: 'The flames walk about, and each is a fight you can go round. They fear ice. Several doors lead nowhere good.',
                fights: [
                    {
                        name: 'FlameEater',
                        place: 'map-351-39-36',
                        spot: [46, 53],
                        tip: 'Weak to ice, and it takes in fire. An Ice Rod used as an item in the fight does a great deal; the village sells them.',
                        foes: [278],
                    },
                ],
            },
            {
                id: 'step-statues',
                title: 'Look for the espers on the mountain in the west',
                place: ONE,
                pin: 'place-0-375-229-130',
                over: [0x099],
                text: 'Three small statues stand together in there. The holes in the floor lead down to the other parts.',
                fights: [
                    {
                        name: 'Ultros',
                        place: 'map-371-0-0',
                        spot: [15, 22],
                        tip: 'Fire and lightning, as before, but he has far more HP by now.',
                        foes: [302],
                        won: 0x095,
                    },
                ],
            },
            {
                id: 'step-village-again',
                title: 'Return to the village',
                place: ONE,
                pin: 'place-0-341-250-128',
                over: [0x09d, 0x09e],
                text: 'Buy what you still want there on the way.',
            },
        ],
    },
    {
        id: 'chapter-sky',
        title: 'The Land in the Sky',
        steps: [
            {
                id: 'step-fly-up',
                title: 'Get ready, then fly up',
                place: ONE,
                over: [0x0a0],
                text: 'Do first what you still want to do down here, and look through Missions: once you have gone, some of it is lost for good. Then speak to the owner of the airship at its wheel. Only three can go.',
                fights: [
                    {
                        name: 'Ultros and Chupon',
                        place: 'map-10-0-0',
                        spot: [22, 6],
                        tip: 'Ultros is weak to fire, which Chupon takes in. Chupon ends the fight by himself, and the next one begins at once.',
                        foes: [303, 360],
                        called: [
                            ['Ultros', [360]],
                            ['Chupon', [303]],
                        ],
                    },
                    {
                        /* straight after the one before, at the same spot: one mark is enough */
                        name: 'Air Force',
                        tip: 'All of it is weak to lightning and water. Break the two guns first. While the small Speck floats there it swallows spells, so use none.',
                        foes: [275, 325, 326, 327],
                    },
                ],
            },
            {
                id: 'step-sky',
                title: 'Find the way to the middle',
                place: 'map-394-0-0',
                spot: [60, 15],
                /* set as he lands; the other is who waits in the middle */
                over: [0x0a0],
                stillThere: 0x35f,
                text: 'The ground shifts as you step, and there are ways back to the ship until near the end. Save and heal before you come near the middle: something guards it.',
                fights: [
                    {
                        name: 'AtmaWeapon',
                        place: 'map-394-0-0',
                        spot: [60, 15],
                        tip: 'It lives by its MP too: Rasp and Osmose can end it. It has a Ribbon or an Elixir to steal.',
                        foes: [279],
                    },
                ],
            },
            {
                id: 'step-edge',
                title: 'See what is in the middle, and get back in time',
                place: 'map-393-0-0',
                spot: [115, 17],
                over: [TURNED],
                text: 'When the clock runs, get to the edge by the ship and wait there until it shows five seconds: somebody is still on the way.',
                fights: [
                    {
                        name: 'Nerapa',
                        place: 'map-393-0-0',
                        spot: [108, 15],
                        tip: 'It starts by counting your party down. Weak to ice, lightning and pearl.',
                        foes: [280],
                        gone: 0x361,
                    },
                ],
            },
        ],
    },
];

const AFTER: readonly Chapter[] = [
    {
        id: 'chapter-alone',
        title: 'The Old Man and the Sea',
        steps: [
            {
                id: 'step-fish',
                title: 'Look after the old man',
                place: 'map-397-83-32',
                spot: [100, 38],
                over: [0x0b3, 0x0b4],
                text: 'He needs fish from the beach. The quick ones do him good and the slow ones harm, so leave those. Give him one after the other, without long waits.',
            },
            {
                id: 'step-leave-island',
                title: 'Leave the island',
                place: TWO,
                pin: 'place-1-396-76-240',
                over: [0x2b7, 0x27d],
                text: 'Look for a way down in the house, or go to the cliff in the north.',
            },
            {
                id: 'step-falling-house',
                title: 'Follow the news north to Tzen',
                place: TWO,
                pin: 'place-1-305-130-179',
                over: [0x28a],
                text: 'Ask in Albrook on the way. In Tzen you get six minutes inside a house: the one you are looking for is at the very bottom, and the chests on the way are worth a stop.',
            },
            {
                id: 'step-children',
                title: 'See who lives in the broken village',
                place: TWO,
                pin: 'place-1-158-237-135',
                over: [0x291],
                text: 'Mobliz lies to the east, over the long strip of land. Go down below the houses.',
                fights: [
                    {
                        name: 'Phunbaba',
                        place: 'map-154-39-37',
                        spot: [52, 58],
                        tip: 'Weak to poison, and he takes in lightning. This fight need not be won.',
                        foes: [362],
                    },
                ],
            },
            {
                id: 'step-thieves',
                title: 'Keep up with the thieves in Nikeah',
                place: TWO,
                pin: 'place-1-169-146-76',
                over: [0x0ab, 0x0ac],
                text: 'Speak to their leader wherever he stops, then go on board after them.',
            },
            {
                id: 'step-cave-again',
                title: 'Go after them into the cave',
                place: TWO,
                pin: 'place-1-68-106-98',
                over: [0x26e],
                text: 'See them once more in South Figaro first. In the cave they step over the water on something that swims: wait for it.',
            },
            {
                id: 'step-engine',
                title: 'Free the engine under the castle',
                place: 'map-64-22-1',
                spot: [29, 16],
                over: [0x0c6],
                text: 'Go down from the cells to the engine room, and heal before the last door.',
                fights: [
                    {
                        name: 'Tentacles',
                        place: 'map-64-22-1',
                        spot: [29, 16],
                        tip: 'Four of them. One takes in fire, one ice, one lightning and one earth, and three of them take in water. They grab whoever is slow, so haste helps.',
                        foes: [283, 316, 317, 318],
                    },
                ],
            },
            {
                id: 'step-castle-west',
                title: 'Have the castle go west, and ask in Kohlingen',
                place: TWO,
                pin: 'place-1-189-38-45',
                over: [0x0ca],
                text: 'Speak to the man at the engines, as before. Somebody you know sits in the cafe.',
            },
            {
                id: 'step-tomb',
                title: 'Go down into the tomb in the west',
                place: TWO,
                pin: 'place-1-297-25-52',
                over: [SHIP_AGAIN],
                text: 'Switches change where the water stands, and one stone wants words put in their right order. Look into the chests that seem out of reach: another switch opens the way.',
                fights: [
                    {
                        name: 'Dullahan',
                        place: 'map-299-89-4',
                        spot: [100, 14],
                        tip: 'Weak to fire, and he takes in ice. He has a Genji Glove to steal.',
                        foes: [284],
                        won: 0x2b2,
                    },
                ],
            },
        ],
    },
    {
        id: 'chapter-others',
        title: 'Whoever Is Left',
        steps: [
            {
                id: 'step-others',
                title: 'Look for the others, in any order',
                place: TWO,
                over: [0x2be],
                text: 'You can fly wherever you like now. Missions lists the places people talk of, and none of them has to come first. When you feel strong enough, fly to the tower in the middle: three parties go in together, so more friends make it easier.',
            },
        ],
    },
    {
        id: 'chapter-tower',
        title: 'Three Ways In',
        steps: [
            {
                id: 'step-three-ways',
                title: 'Bring three parties through the tower',
                place: 'map-334-0-0',
                over: [0x072, 0x073, 0x074],
                takesAll: true,
                text: 'Each party stands on switches that open the way for another, and Y changes between them. When one is stuck, look what another can stand on. Somebody waits at the end of each way.',
                fights: [
                    {
                        name: 'Inferno',
                        place: 'map-410-22-8',
                        spot: [31, 18],
                        tip: 'Weak to lightning, and it takes in fire. The arms come back, so strike the body.',
                        foes: [268, 321, 322],
                        drawnAs: 268,
                        won: 0x0bd,
                    },
                    {
                        name: 'Guardian',
                        tip: 'Weak to lightning and water. It fights like others you have met, one after the other.',
                        foes: [274],
                    },
                    {
                        name: 'Doom',
                        place: 'map-355-57-1',
                        spot: [64, 12],
                        tip: 'Weak to pearl. It takes in ice and poison.',
                        foes: [295],
                        won: 0x072,
                    },
                    {
                        name: 'Goddess',
                        place: 'map-354-5-25',
                        spot: [12, 32],
                        tip: 'She takes in lightning and pearl, and can turn your own people on each other.',
                        foes: [296],
                        won: 0x073,
                    },
                    {
                        name: 'Poltrgeist',
                        place: 'map-334-0-0',
                        spot: [30, 16],
                        tip: 'Weak to poison. It takes in fire and wind.',
                        foes: [297],
                        won: 0x074,
                    },
                ],
            },
            {
                id: 'step-top',
                title: 'Go up to the top',
                place: 'map-337-0-0',
                spot: [8, 6],
                over: [],
                text: 'Choose the order everybody fights in, strongest first: whoever has fallen when a part ends is replaced by the next in the line. The game doesn’t save after this.',
                fights: [
                    {
                        name: 'Kefka',
                        place: 'map-337-0-0',
                        spot: [8, 6],
                        tip: 'Three parts come before him, and each is weak to something else. He himself is weak to nothing, and can bring everybody down to 1 HP: heal all at once after it.',
                        called: [
                            ['the first part', [343, 344, 345]],
                            ['the second part', [346, 347, 348, 349]],
                            ['the third part', [350, 351]],
                            ['Kefka', [298]],
                        ],
                    },
                ],
            },
        ],
    },
];

export const CHAPTERS: readonly Chapter[] = [...BEFORE, ...AFTER];
export const STEPS: readonly Step[] = CHAPTERS.flatMap(({ steps }) => steps);
