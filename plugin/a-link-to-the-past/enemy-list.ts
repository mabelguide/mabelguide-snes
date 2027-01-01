/*
 * The enemies of the game, by the number the cartridge has for each kind, and how each is fought, in
 * our own words. What they can take and what hurts them is read from the player's cartridge
 * (enemy-notes.ts); the words here name nothing he may not have found. What only bars the way is left
 * out: spikes, rollers, bars of fire, bumpers, and the machines of a room.
 */

/** The rooms whose Eyegores are the ones that copy his steps: the game goes by the room's low byte. */
export const COPYCATS: readonly number[] = [0x0c, 0x1b, 0x4b, 0x6b, 0x10c];

export interface Enemy {
    readonly key: string;
    /** two of a name are told apart after a comma */
    readonly name: string;
    /** the first is the one its picture and its numbers are of */
    readonly kinds: readonly [number, ...number[]];
    readonly tip: string;
    /** what it can start with, least first; none for one that nothing he does wears down */
    readonly health: readonly number[];
    /** kinds the game uses for two enemies: whether this is the one that copies his steps */
    readonly isCopycat?: boolean;
    /** kinds that are another enemy in the open of the dark world: that one, or the one everywhere else */
    readonly world?: 'light' | 'dark';
    /** how hard its touch is, for one that the game gives another than its list of kinds has */
    readonly touch?: number;
    /** the turn its picture is of, for one that isn't there to see at once */
    readonly look?: Look;
    /** it has no health to wear down: the first hit that harms it ends it */
    readonly oneHit?: true;
    /** it passes for a thing until it moves: having been in its room isn't having met it */
    readonly isDisguised?: true;
    /** its own rules, and not the cartridge's lists, say what hurts it: only the tip tells of that */
    readonly hasOwnRules?: true;
}

export interface Look {
    readonly turn: number;
    /** how far off he stands, in the game's pixels: some come up only for one who is near */
    readonly near?: number;
    /** the state its own routine is put in first */
    readonly state?: number;
    /** where the cartridge has no place for this kind, one of this kind's will do */
    readonly like?: number;
}

type Row = readonly [
    key: string,
    name: string,
    kinds: Enemy['kinds'],
    health: Enemy['health'],
    tip: string,
    more?: Pick<Enemy, 'isCopycat' | 'world' | 'touch' | 'look' | 'oneHit' | 'isDisguised' | 'hasOwnRules'>,
];

const SOLDIER = 'Come at him from the side or from behind: his blade stops yours.';
const GRASS = 'Hides in the tall grass and always in the same spot.';
const FIRE_RUNS = 'Runs along the walls, and no blade or arrow hurts it. Wait for it to go by.';

const SOLDIERS: readonly Row[] = [
    ['soldier-green', 'Soldier, green', [0x42], [4], `Walks his round until he sees you. ${SOLDIER}`],
    ['soldier-knife', 'Soldier, with a knife', [0x4b], [4], 'The weakest of the guards. One good swing, or two from a new sword.'],
    ['soldier-blue', 'Soldier, blue', [0x41], [6], `Quicker than the green ones once he has seen you. ${SOLDIER}`, { world: 'light' }],
    ['taros', 'Taros, blue', [0x41], [6], 'The Dark World’s soldier. It charges once it has seen you: step aside and hit it from the side.', { world: 'dark' }],
    ['soldier-red', 'Soldier, with a spear', [0x43], [8], 'Charges from far off with his spear in front. Step out of his line and hit him from the side.'],
    ['archer', 'Archer', [0x46], [6], 'Shoots from where he stands, straight ahead. Come up beside him, not in front; your shield stops the arrows.'],
    ['archer-grass', 'Archer, in the grass', [0x47], [4], `${GRASS} Rush him between two arrows.`, { look: { turn: 66 } }],
    ['spear-thrower', 'Spear thrower', [0x48], [8], 'Throws spears from a distance and backs away. Get close, or let your shield take them.'],
    ['spear-thrower-grass', 'Spear thrower, in the grass', [0x49], [8], `${GRASS} Come at him from the side.`, { look: { turn: 66 } }],
    ['bomb-soldier', 'Bomb thrower', [0x4a], [8], 'Stands up high and throws bombs down. Keep moving, or get right beside him.'],
    ['ball-and-chain', 'Ball and chain soldier', [0x6a], [16], 'He whirls the ball, then lets it fly. Strike as he pulls it back, or throw pots at him from across the room.'],
    ['soldier-horned', 'Soldier, with a horned helmet', [0x44], [6], 'Runs at you with his long sword as soon as he sees you. Step aside as he comes.'],
    /* one the villagers call has 4 */
    ['soldier-hunting', 'Soldier, that hunts you', [0x45], [4, 8], 'Runs at you, spear in front, and doesn’t let go. Step out of his line and hit him from the side.', { world: 'light' }],
    ['taros-red', 'Taros, red', [0x45], [8], 'Charges with his fork held out. Step out of his line and hit him from the side.', { world: 'dark' }],
    ['moblin', 'Moblin', [0x12], [4], 'Throws spears one at a time. Your shield stops them; two or three swings end him.'],
    ['hinox', 'Hinox', [0x11], [20], 'Throws bomb after bomb, and takes many hits. His own bombs hurt him too: stay close, on the far side of him.'],
    ['lynel', 'Lynel', [0xd0], [24], 'Spits fire when level with you, and very little hurts it. Best left alone: walk past, out of its line.'],
];

const FIELD: readonly Row[] = [
    ['crow', 'Crow', [0x00], [4], 'Sits in a tree and dives at you as you walk by. Stand still and swing as it comes.', { world: 'light', touch: 1 }],
    ['dacto', 'Dacto', [0x00], [8], 'Dives at you out of a tree like a crow, and hits much harder. Stand still and swing as it comes.', { world: 'dark', touch: 8 }],
    ['vulture', 'Vulture', [0x01], [6], 'Circles you, closer and closer. Keep still and strike as it comes round.'],
    ['octorok', 'Octorok', [0x08], [2], 'Spits stones straight ahead. Face it and your shield stops them.', { world: 'light', touch: 3 }],
    ['slarok', 'Slarok', [0x08], [4], 'Spits stones straight ahead, as an Octorok does. Face it and your shield stops them.', { world: 'dark', touch: 5 }],
    ['octorok-four', 'Octorok, that turns', [0x0a], [2], 'Stops and spits stones to all four sides in turn. Go in just after one flies past.', { touch: 3 }],
    ['octoballoon', 'Octoballoon', [0x0f], [2], 'It bursts when hit, and in a while by itself, into a ring of small ones. Hit it and step back.'],
    ['buzz-blob', 'Buzz Blob', [0x0d], [3], 'A blade on it gives you a shock. Stun it first, use arrows, or throw something at it.'],
    ['hoarder', 'Hoarder', [0x17, 0x3e], [2], 'Runs about under a bush or a stone. Lift that off it and it drops rupees as it flees.', { isDisguised: true }],
    ['toppo', 'Toppo', [0x4d], [2], 'Hops up out of the same patches of grass. Cut its patch while it is up and it can’t get back: it pays you to leave.', { look: { turn: 11 } }],
    ['poe', 'Poe', [0x19], [8], 'A ghost with a lamp that drifts over walls and graves. Strike as it swings back towards you.'],
    ['armos', 'Armos', [0x51], [8], 'A statue until you touch it, then it hops after you. Arrows are quick; or strike as it lands.', { isDisguised: true }],
    ['crab', 'Sand crab', [0x58], [2], 'Fast to the sides and slow up and down. Come from above or below.'],
    ['geldman', 'Geldman', [0x4c], [4], 'Rises out of the sand beside you and sinks again. Wait for the sand to stir, and swing.', { look: { turn: 44, near: 40 } }],
    ['zora', 'Zora', [0x55], [8], 'Comes up in deep water and spits fire at you, which a first shield doesn’t stop. Move on, or shoot it while it is up.', { world: 'light', look: { turn: 30, near: 40, state: 2 } }],
    ['ku', 'Ku', [0x55], [8], 'One eye in deep water, and fire at you from it, which a first shield doesn’t stop. Move on, or shoot it while it is up.', { world: 'dark', look: { turn: 30, near: 40, state: 2 } }],
    ['zora-walking', 'Zora, on land', [0x56], [8], 'Leaps out of the water and walks after you. Any weapon.', { world: 'light', look: { turn: 224, near: 10, like: 0x55 } }],
    ['ku-walking', 'Ku, on land', [0x56], [8], 'Comes out of the water after you. Any weapon.', { world: 'dark', look: { turn: 224, near: 10, like: 0x55 } }],
    ['tektite', 'Tektite', [0xc9], [8, 12], 'Leaps at you, or right over you. Move under it and strike as it comes down.'],
    ['deadrock', 'Deadrock', [0x27], [], 'Turns to stone as soon as it is hit, so weapons do nothing for long. Walk round it.'],
    ['thief', 'Thief', [0xc4], [], 'Runs into you so that you drop rupees, bombs and arrows, and picks them up. Nothing hurts him: gather them before he does.', { world: 'light' }],
    ['pikku', 'Pikku', [0xc4], [], 'A fox that bumps into you so that you drop rupees, bombs and arrows, and picks them up. Nothing hurts it: gather them first.', { world: 'dark' }],
    ['snapdragon', 'Snapdragon', [0x0e], [12], 'Hops slantwise, very fast, and bites hard. Let it come, and strike between two hops.'],
    ['ropa', 'Ropa', [0x22], [8], 'Hops towards you, now and then. Strike as it lands.'],
    ['pikit', 'Pikit', [0xaa], [12], 'Its tongue takes your shield if it isn’t the best there is. Keep to its side, or finish it from afar.'],
    ['zirro-green', 'Zirro, green', [0xa8], [4], 'Hovers over you and drops bombs. Keep moving and strike as it swoops.'],
    ['zirro-blue', 'Zirro, blue', [0xa9], [8], 'Swoops at you and dodges your blade. Wait for it to come, then swing.'],
    ['swamola', 'Swamola', [0xcf], [16], 'Leaps out of the bog in an arc and dives back in. Stand to the side of where it comes up and swing.'],
    ['stal', 'Stal', [0xd3], [4], 'A skull that wakes when you touch it or lift it. Two or three swings.', { isDisguised: true }],
];

const INDOORS: readonly Row[] = [
    ['rat', 'Rat', [0x6d], [2, 8], 'The early ones fall to any hit, later ones take more. The one that gnaws in the dark runs out as you light the room.'],
    ['rope', 'Rope', [0x6e], [4], 'A snake that darts at you once you are in line with it. Hit it as it comes.'],
    ['keese', 'Keese', [0x6f], [1, 4], 'Flutters off the wall as you come near. The early ones fall to anything at all, even what you only throw to stun; later ones take more.'],
    ['stalfos', 'Stalfos', [0xa7], [4], 'Hops back from your blade; the red ones throw a bone as they do. Drive it into a corner, or strike with something that flies.'],
    ['stalfos-yellow', 'Stalfos, yellow', [0x85], [8], 'Drops from above, throws its head at you and is gone. Keep away from where it lands, then see to the head.', { look: { turn: 1, state: 1 } }],
    ['stalfos-head', 'Stalfos’ head', [0x7c], [24], 'Flies after you in curves, slowly. Swing as it comes near, or leave the room.'],
    ['stalfos-knight', 'Stalfos Knight', [0x91], [], 'Your blade only knocks it to a heap of bones, for a moment. Lay a bomb on the heap.', { look: { turn: 3, state: 3 }, hasOwnRules: true }],
    ['popo', 'Popo', [0x4e, 0x4f], [2], 'Drifts about in groups, slowly. Any hit, and no hurry.'],
    ['anti-fairy', 'Anti-fairy', [0x15], [], 'Bounces round the room and drains your magic with your hearts. No weapon hurts it: stay clear.'],
    ['spark', 'Spark', [0x5b, 0x5c], [], FIRE_RUNS],
    ['beamos', 'Beamos', [0x61], [], 'Its eye turns all the time and fires when it sees you. Nothing hurts it: walk behind its gaze, or behind a block.'],
    ['mini-helmasaur', 'Mini-Helmasaur', [0x13], [4], 'Its mask stops all from in front. Hit it from the side or behind, or as it turns.'],
    ['mini-moldorm', 'Mini-Moldorm', [0x18], [3], 'Wriggles about with no plan. Hold your blade out and let it run in.'],
    ['eyegore', 'Eyegore, green', [0x83], [16], 'A statue until you come near. It can be hurt only while its eye is open: two arrows, or many swings.', { isCopycat: false, isDisguised: true }],
    ['eyegore-red', 'Eyegore, red', [0x84], [8], 'Wakes as you come near. Only arrows hurt it, and only while its eye is open.', { isCopycat: false, isDisguised: true }],
    ['goriya', 'Goriya, green', [0x83], [16], 'Walks as you walk, the other way about. Use a wall to bring it into line, then strike or shoot.', { isCopycat: true }],
    ['goriya-red', 'Goriya, red', [0x84], [8], 'Walks as you walk, and spits fire when you face each other. Only arrows hurt it: shoot, and step aside.', { isCopycat: true }],
    ['wallmaster', 'Wallmaster', [0x90], [8], 'A shadow, then a hand that carries you back to the way in. Keep moving, and step away when the shadow grows.', { look: { turn: 1, state: 1 } }],
    ['leever', 'Leever', [0x71], [4], 'Comes up out of the sand, runs at you and sinks. Meet it with your blade.', { look: { turn: 137 } }],
    ['devalant', 'Devalant', [0x64], [4], 'Opens a pit in the sand that pulls you in; the red one spits fire from it. Shoot it, or strike from the edge.', { look: { turn: 113, like: 0x63 } }],
    ['kodongo', 'Kodongo', [0x86], [], 'Stops, then breathes fire straight ahead. Come from behind it: one hit ends it, but not a bomb.', { oneHit: true }],
    ['hardhat', 'Hardhat Beetle', [0x26], [6, 32], 'Its hard hat throws you back, and it is thrown too. Fight with your back to a wall, never to a drop.'],
    ['bari-blue', 'Bari, blue', [0x24], [2], 'Don’t touch it with a blade while it crackles. Wait until the sparks stop, or use something that flies.'],
    ['bari-red', 'Bari, red', [0x23], [2], 'As the blue one, and it splits in two when hit. Wait until the sparks stop.'],
    ['spinning-tail', 'Babasu', [0x9d], [4], 'Runs across from hole to hole. Wait until it is in, and go.', { look: { turn: 186 } }],
    ['zoro', 'Zoro', [0x9c], [4], 'Streams out of a hole in the wall. Stand beside the hole and swing.', { look: { turn: 186, like: 0x9d } }],
    ['terrorpin', 'Terrorpin', [0x8e], [8], 'Its shell stops everything. Strike the floor beside it with something heavy and it rolls on its back: now hit it.'],
    ['hover', 'Hover', [0x81], [4], 'Skates over the water after you. Any hit.'],
    ['kyameron', 'Kyameron', [0x9a], [4], 'A drop that bounces about and comes back when burst. See to the others first.', { look: { turn: 123 } }],
    ['gibdo', 'Gibdo', [0x8b], [32], 'A mummy that takes very many hits from a blade. Fire ends it at once.'],
    ['zazak', 'Zazak, blue', [0xa5], [4], 'Walks about and minds you little. A few swings.'],
    ['zazak-red', 'Zazak, red', [0xa6], [8], 'Spits fire at you, which a first shield doesn’t stop. Come at it from the side.'],
    ['zol', 'Zol', [0x8f], [4], 'Lies under the floor and jumps up when you come near. Take a step back and swing.', { look: { turn: 3, state: 3 } }],
    ['sluggula', 'Sluggula', [0x20], [8], 'Leaves bombs as it crawls, and bombs do nothing to it. Strike, and step away.'],
    ['pengator', 'Pengator', [0x99], [16], 'Slides at you on its belly over the ice. Step aside. Bombs or fire are quick.'],
    ['freezor', 'Freezor', [0xa1], [16], 'Breaks out of the ice in the wall and comes for you. Fire melts it; of blades only the very best hurt it.', { isDisguised: true }],
    ['wizzrobe', 'Wizzrobe', [0x9b], [2], 'Appears, throws magic and fades. It can be hurt only while all of it is there: stand beside it, not in front.'],
    ['gibo', 'Gibo', [0xc3], [8], 'The jelly can’t be hurt, only the core, when it jumps out to a new place. Strike it there.'],
    ['hokku-bokku', 'Hokku-Bokku', [0xc7], [32], 'Each hit knocks a piece off the pile, which flies about the room. Hit, step out of the way, hit again.'],
    ['chain-chomp', 'Chain Chomp', [0xca], [], 'Tears at its chain and leaps as far as it reaches. Nothing hurts it: pass just after a leap.'],
];

const toEnemy = ([key, name, kinds, health, tip, more]: Row): Enemy => ({
    key,
    name,
    kinds,
    health,
    tip,
    ...more,
});

export const ENEMIES: readonly Enemy[] = [...SOLDIERS, ...FIELD, ...INDOORS].map(toEnemy);

/** A room, or the open of one world or the other. */
export interface Where {
    readonly room?: number | undefined;
    readonly isDark: boolean;
    /** the game's own byte for one that is there says it copies him: without it, the room tells */
    readonly copies?: boolean;
}

/** Whether the enemy of a kind is this one there. */
export const isOneIn = ({ isCopycat, world }: Enemy, { room, isDark, copies }: Where): boolean => {
    if (world) return (world === 'dark') === (room === undefined && isDark);
    if (isCopycat === undefined) return true;
    return isCopycat === (copies ?? (room !== undefined && COPYCATS.includes(room)));
};

/** Who a kind is there. */
export const findEnemy = (kind: number, where: Where): Enemy | undefined =>
    ENEMIES.find(enemy => enemy.kinds.includes(kind) && isOneIn(enemy, where));
