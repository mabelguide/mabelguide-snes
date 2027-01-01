/*
 * Hints in three steps for where players get stuck: a nudge, the trick, then what to do. Our own words; each goes
 * by a step, or by a part of one (stuck.ts). hints.test.ts holds the answers to the cartridge.
 * Not loaded with the plugin: hints.test.ts writes them to the registry's hints.json, and holds that file to them.
 */
export const HINT_WORDS: Readonly<Record<string, readonly [nudge: string, trick: string, answer: string]>> = {
    'mine': [
        'What is in the way hides now and then. Watch it before you strike.',
        'Every blow on its shell is paid back with lightning. Only the head can be hurt.',
        'Strike while the head is out. When it draws in, mend the machines or wait, and go on once it is out again.',
    ],
    'stand': [
        'One party can’t be everywhere: give each a way up of its own.',
        'Y changes the party. Nobody gets past a party that stands in the way, and it is over once their leader is beaten.',
        'Leave two parties standing in the ways up. Take the strongest down to the leader, heal in the menu, and beat his two wolves before him.',
    ],
    'ridge': [
        'Whoever waits up there has two bears beside him. Beat those first.',
        'Somebody steps in for the end of the fight. Plain blows won’t end it then: use the command nobody else has.',
        'Choose Blitz, press left, right and left one after the other, then A.',
    ],
    'river-house': [
        'Don’t step on that floor yet. Something will show you the way.',
        'The light runs over the only safe tiles.',
        'Stand still and watch the light to the end. Then walk the very same way, turn for turn.',
    ],
    'town-clothes': [
        'In this town people go by what you wear.',
        'You can steal the clothes off a merchant and off a soldier in a fight. Each opens ways the other doesn’t.',
        'The merchant in the back room of the cafe has the drink the old man behind the shops wants: fight him for it. Bring it to the old man dressed as a merchant. Then tell the boy on his stairs the password: Courage.',
    ],
    'town-clock': [
        'Something down here stands still that ought to run.',
        'The clock wants winding, and whoever sleeps by the cell has the key for it.',
        'Search the sleeping guard before you leave the cell, then go to the clock in the cellar.',
    ],
    'east-train': [
        'You can’t get off, so go forward. What follows you can be left behind.',
        'Let the cars behind you go. At the engine a note says how the train is stopped: by its valves, and then a switch outside.',
        'Shut the first and the third valve, then use the switch by the smoke stack. In the fight after it one Fenix Down ends it at once.',
    ],
    'east-boy': [
        'Somebody on the plain is hungry.',
        'The village at the east end of the plain sells what he likes: Dried Meat.',
        'Buy Dried Meat in the village, and fight on the plain until the boy turns up. Give it to him from Items, and don’t strike him.',
    ],
    'aria': [
        'The next line is the one on the pages, not the one that sounds best.',
        'The pages are in the dressing room, and can be read again. You choose three times, where a new part begins.',
        'Choose the first line, then the second, then the first. Then take up the flowers and climb to the balcony at the top without a stop: there is little time.',
    ],
    'rafters': [
        'The way up is shut until somebody opens it for you. Who knows the switches here?',
        'Speak to the man in charge first, then go to the right end of the hall, where somebody stands by the switches.',
        'Pull the switch farthest right. Then go into the room at the far left of the stage and up from there, and walk round the rats: each one costs you time.',
    ],
    'gate': [
        'It matters who comes along: one of you has to speak to those behind the gate.',
        'The girl who flew off has to be in the party. In the cave the bridges come and go by themselves.',
        'Go with her through the empty base in the east and down the cave. Wait until a bridge is there before you step, and feel the walls for switches. At the gate, hear it all, then walk back out.',
    ],
    'fire': [
        'What burns in there fears one thing above all.',
        'Use ice. Even somebody without spells can: the village sells a rod for it.',
        'Buy an Ice Rod or two before you sleep at the inn. In the last fight choose Item and use the rod itself. Use no fire.',
    ],
    'dinner-soldiers': [
        'The dinner has begun already, in a way: what you do before it counts too.',
        'Speak to as many soldiers as you can before the time is up. Some of them want to fight first.',
        'Go through every room, and don’t stop over your bag. Take the fights you are offered: whoever is beaten counts for more than one you only spoke to.',
    ],
    'dinner-table': [
        'He weighs each answer. Speak for peace, and for your friends.',
        'Ask him each question only once: the same one again counts against you. Keep in mind which you asked first.',
        'Drink to the hometowns. Leave the prisoner in jail, call the poisoning inexcusable, and say that his general is one of you. Ask each question once, agree that the espers have gone too far, and name the question you asked first. Say yes to a break, and fight the troopers who ask for it. You want to hear that his war is truly over. Then agree to come along.',
    ],
    'sky': [
        'What guards the middle has more than its HP to lose.',
        'It falls too once it has no MP left.',
        'Save and heal before the middle. Then take its MP away with Rasp and Osmose, turn after turn, while the others keep you on your feet.',
    ],
    'edge-clock': [
        'Get to the edge by the ship first. Then look at the clock before you do anything.',
        'Don’t jump as soon as you can: somebody is still missing. Choose to wait at the edge.',
        'Wait until the clock shows five seconds. Then he comes, and you jump together.',
    ],
    'fish': [
        'Not every fish does the old man good.',
        'Watch how they swim: the quick ones help, the slow ones harm.',
        'Catch only the quick fish, and bring him one after the other without long waits.',
    ],
    'tomb': [
        'The stone wants a sentence. Other stones about have the pieces of it.',
        'The letters of each piece run backwards, but the pieces go in their right order. Together they say what shape the world has.',
        'Choose WEHT, then DLRO, then QSSI, then ERAU.',
    ],
    'three-ways': [
        'A party that is stuck hasn’t gone wrong: it waits for another one.',
        'A switch holds its door open only while somebody stands on it. Y changes the party.',
        'Lead each party as far as it gets and leave it standing on a switch. Then change with Y and look what has opened for the others.',
    ],
};
