/*
 * The enemies of the game, by the number the cartridge has for each kind, and how each is fought.
 * Which weapon hurts whom is read from the player's own cartridge (enemy-notes.ts); the words here
 * are ours, for what that doesn't say, and name nothing she may not have found. What only bars the
 * way or can't be fought is left out: lifts, gates, platforms, spikes, sparks, falling stones, the
 * harmless bugs, and who is dead already.
 */

export interface Enemy {
    readonly key: string;
    /** two of a name are told apart after a comma */
    readonly name: string;
    /** the first is the one its picture and its numbers are of */
    readonly kinds: readonly [number, ...number[]];
    readonly tip: string;
    /** its health is no guide: nothing at all hurts it, or it counts hits, of whatever kind */
    readonly outlasts?: 'everything' | 'by hits';
}

type Row = readonly [
    key: string,
    name: string,
    kinds: Enemy['kinds'],
    tip: string,
    outlasts?: Enemy['outlasts'],
];

const PIPES =
    'Comes out of a pipe, and another as soon as it is gone: a good place to shoot for energy and missiles.';

const CRAWLERS: readonly Row[] = [
    ['geemer', 'Geemer', [0xdcff, 0xdc3f], 'Crawls along floors, walls and ceilings and never leaves them. One shot.'],
    ['geemer-grey', 'Geemer, grey', [0xdd3f], 'Looks like the others, but its shell stops missiles and most beams. Lay a bomb in its way, or jump over it.'],
    ['zeela', 'Zeela', [0xdc7f], 'Crawls round ledges. Shoot from where you are level with it, or lay a bomb in its way.'],
    ['sova', 'Sova', [0xdcbf], 'A crawler of the hot rooms. Any shot, or a bomb in its way.'],
    ['viola', 'Viola', [0xdabf], 'A flame that crawls. Any shot, or a bomb in its way.'],
    ['zero', 'Zero', [0xd7bf], 'Creeps along the walls and round the corners. Any shot, or a bomb in its way.'],
    ['sciser', 'Sciser', [0xd77f], 'A crab that walks on walls and ceilings too. It stands a lot of shots for its size; a bomb does twice as much.'],
    ['yard', 'Yard', [0xdbbf], 'A snail. Any shot sees to it, or a bomb in its way.'],
    ['owtch', 'Owtch', [0xd03f], 'Spikes on legs. Your plain beam and missiles do nothing; a charged shot does. Or jump over it.'],
    ['cacatac', 'Cacatac', [0xcfff], 'Walks slowly and throws needles all round it. Any shot, from a distance.'],
    ['tatori', 'Tatori', [0xcf3f], 'A great turtle with its young on its back. Nothing hurts it. Leave it in peace, and stand on it if it lets you.', 'everything'],
];

const FLIERS: readonly Row[] = [
    ['skree', 'Skree', [0xdb7f], 'Hangs from the ceiling and drops as you walk under. Shoot up before you get there.'],
    ['metaree', 'Metaree', [0xd67f], 'Drops from the ceiling as you walk under, and neither beam nor missile hurts it. Run on before it lands, or use a super missile.'],
    ['ripper', 'Ripper', [0xd47f], 'Flies to and fro, and beam and missile do nothing. A super missile kills it. Frozen, it is a step to stand on.'],
    ['ripper-ii', 'Ripper II', [0xd43f], 'Like the slower ones, on a jet. A super missile kills it. Frozen, it is a step to stand on.'],
    ['ripper-ii-blue', 'Ripper II, blue flame', [0xd3ff], 'It can’t be frozen, but a beam that holds on to things holds on to it: hang there and it carries you along. A missile hurts it.'],
    ['waver', 'Waver', [0xd63f], 'Flies up and down in waves and turns at the walls. Wait for it to come level, then shoot.'],
    ['mellow', 'Mellow', [0xd0ff], 'Flies at you in a small swarm. One shot each.'],
    ['mella', 'Mella', [0xd13f], 'Flies at you in a small swarm. Any shot.'],
    ['memu', 'Memu', [0xd17f], 'Flies at you in a small swarm. Any shot.'],
    ['rio', 'Rio', [0xd27f], 'Waits up high, swoops down at you and goes back up. Shoot it as it hangs there, or as it comes.'],
    ['geruta', 'Geruta', [0xd2ff], 'Swoops from the ceiling on a flame. Let it come down past you, and shoot. A bomb does nothing.'],
    ['holtz', 'Holtz', [0xd33f], 'Swoops from the ceiling and can take a great deal. Missiles and bombs do nothing: your strongest beam, charged, or a super missile.'],
    ['kihunter', 'Kihunter', [0xeabf], 'Flies, and dives at you. A missile hurts it four times as much as your beam. Without its wings it hops, and spits.'],
    ['kihunter-yellow', 'Kihunter, yellow', [0xeb3f], 'Tougher than the green ones: missiles, or charged shots. Without its wings it hops, and spits.'],
    ['kihunter-red', 'Kihunter, red', [0xebbf], 'The toughest of them. Missiles and your plain beam do nothing: super missiles or charged shots.'],
    ['zeb', 'Zeb', [0xf193], PIPES],
    ['zebbo', 'Zebbo', [0xf1d3], PIPES],
    ['geega', 'Geega', [0xf253], PIPES],
    ['gamet', 'Gamet', [0xf213], `Five at a time, in a row. ${PIPES}`],
    ['zoa', 'Zoa', [0xda7f], 'Shoots out of a hole and straight across at you. Any shot, and another comes.'],
    ['atomic', 'Atomic', [0xe9ff], 'Drifts after you, slowly. Any shot, but it takes a lot of them.'],
    ['bull', 'Bull', [0xe97f], 'Drifts about, and your plain beam only pushes it. A charged shot or a missile hurts it.'],
    ['covern', 'Covern', [0xe77f], 'Fades in right where you are, and out again. Keep moving, and shoot while you see it.'],
    ['fireflea', 'Fireflea', [0xd6bf], 'It lights the room. Leave it be: each one you shoot makes the room darker.'],
    ['rinka', 'Rinka', [0xd23f], 'A ring of fire that flies at where you stand. Any shot breaks it, and another comes.'],
    ['mochtroid', 'Mochtroid', [0xd8ff], 'Takes hold of you and drains your energy, but any shot hurts it.'],
    ['metroid', 'Metroid', [0xdd7f], 'Freeze it, then a super missile or five missiles. If it has hold of you, roll up and lay bombs until it lets go.'],
];

const LEAPERS: readonly Row[] = [
    ['squeept', 'Squeept', [0xd2bf], 'Leaps straight up out of the lava and falls back in. Wait for it to drop, then go. Frozen, it is a step.'],
    ['dragon', 'Dragon', [0xd4bf], 'Rises out of the lava, spits fire, and sinks again. Your plain beam does nothing: a missile hurts it, while it is up.'],
    ['magdollite', 'Magdollite', [0xe83f], 'Reaches up out of the lava and throws fire. A super missile stops it. Frozen, it is a step.'],
    ['multiviola', 'Multiviola', [0xd1bf], 'A ball of fire that bounces off the walls. Any shot.'],
    ['choot', 'Choot', [0xd3bf], 'Lies flat, leaps up as you come near, and sinks slowly. Shoot it as it sinks.'],
    ['puyo', 'Puyo', [0xcfbf], 'A flat thing that hops towards you. Any shot, but it takes a few.'],
    ['boyon', 'Boyon', [0xcebf], 'Bounces on the spot, and no beam or missile hurts it. Go under as it is up, or freeze it.'],
    ['sidehopper', 'Sidehopper', [0xd93f], 'Leaps about on long legs. Any shot, as it lands.'],
    ['sidehopper-big', 'Sidehopper, big', [0xd9bf], 'Leaps on you and lands hard. Missiles are quickest. Go under it while it is up in the air.'],
    ['sidehopper-biggest', 'Sidehopper, biggest', [0xd9ff], 'Only super missiles do anything: five of them. With none to spare, go under it while it is up in the air.'],
    ['dessgeega', 'Dessgeega', [0xd97f], 'Leaps about, on the floor or on the ceiling. Any shot, as it lands.'],
    ['dessgeega-big', 'Dessgeega, big', [0xda3f], 'Leaps on you and lands hard, and your plain beam does nothing. Missiles or super missiles. Go under it while it is up in the air.'],
    ['beetom', 'Beetom', [0xe87f], 'Leaps on you and holds on, draining your energy. Roll up and lay bombs until it lets go: they do twice as much as a missile, too.'],
];

const STANDING: readonly Row[] = [
    ['fune', 'Fune', [0xe6ff], 'A face in the wall that spits fire straight across. Your beam does nothing: jump the fire and go by.'],
    ['namihe', 'Namihe', [0xe73f], 'A face in the wall that spits fire across as you come level. No shot does anything: jump the fire and go by.'],
    ['alcoon', 'Alcoon', [0xe9bf], 'Comes up out of the ground, walks at you and spits fire. A missile does twice its usual harm.'],
    ['yapping-maw', 'Yapping Maw', [0xe7bf], 'Bites on a long neck and holds you. Only a super missile kills it. Keep out of its reach, or freeze it.'],
    ['kago', 'Kago', [0xe7ff], 'A nest that never moves. Each shot at it lets out a bug that leaps at you. It counts the shots, not how strong they are: about eleven of any kind and it is gone. Or leave it alone.', 'by hits'],
    ['robot', 'Work Robot', [0xe8ff, 0xe93f], 'Nothing destroys it. It walks once the power is back: stand on it, or step round it.', 'everything'],
    ['spiked-lizard', 'Spiked lizard', [0xe0ff], 'It spits, and throws its spikes. A missile does twice its usual harm.'],
    ['zebetite', 'Zebetite', [0xe27f], 'A pillar that bars the way and mends itself. Only missiles and super missiles do anything: don’t stop until it breaks.'],
    ['shaktool', 'Shaktool', [0xf07f], 'Digs a way through the sand for you. Follow it, and let it go ahead.'],
];

const SWIMMERS: readonly Row[] = [
    ['skultera', 'Skultera', [0xd6ff], 'A fish that swims to and fro. It takes a lot of shots, so swim past, or use missiles.'],
    ['powamp', 'Powamp', [0xe8bf], 'Drifts up and down on its own balloon. Shoot it and it bursts, throwing spikes all round: do it from far off.'],
    ['evir', 'Evir', [0xe63f], 'Hangs in the water and shoots thorns from its tail. Any shot; it can be frozen.'],
    ['oum', 'Oum', [0xd37f], 'Nothing hurts it. It rolls at you in its shell: jump over it, or stand on it.', 'everything'],
];

const PIRATES: readonly Row[] = [
    ['pirate-grey', 'Space Pirate, grey', [0xf653, 0xf353], 'Fires straight across, from the floor or from a wall. Any shot. Duck, and shoot back.'],
    ['pirate-green', 'Space Pirate, green', [0xf693], 'Your plain beam does nothing. A missile or a bomb does twice its usual harm.'],
    ['pirate-red', 'Space Pirate, red', [0xf6d3], 'Your plain beam does nothing. A missile or a freezing shot does twice its usual harm.'],
    ['pirate-gold', 'Space Pirate, gold', [0xf713, 0xf413], 'No beam hurts it uncharged. Missiles, super missiles and charged shots do.'],
    ['pirate-gold-fighter', 'Space Pirate, gold fighter', [0xf593], 'It can be hurt only for a moment, as it lands from a leap. Super missiles then, and stay clear of its kicks.'],
    ['pirate-pink', 'Space Pirate, pink', [0xf753], 'It shrugs off missiles, bombs and all beams but the strongest: use that one, or run into it at full speed.'],
    ['pirate-pink-wall', 'Space Pirate, pink, on a wall', [0xf453], 'Jumps from wall to wall and fires. Unlike those on the ground, it takes any shot; a missile does twice its usual harm.'],
    ['pirate-silver', 'Space Pirate, silver', [0xf793, 0xf493], 'A missile does twice its usual harm. Watch for ones on the walls too.'],
    ['pirate-silver-fighter', 'Space Pirate, silver fighter', [0xf613], 'Kicks, and throws claws. Everything does twice its usual harm: keep shooting.'],
];

export const ENEMIES: readonly Enemy[] = [
    ...CRAWLERS,
    ...FLIERS,
    ...LEAPERS,
    ...STANDING,
    ...SWIMMERS,
    ...PIRATES,
].map(([key, name, kinds, tip, outlasts]) => ({
    key,
    name,
    kinds,
    tip,
    ...(outlasts ? { outlasts } : {}),
}));

/** The enemy each kind of the cartridge's is, by its number. */
export const ENEMY_OF_KIND: ReadonlyMap<number, Enemy> = new Map(
    ENEMIES.flatMap(e => e.kinds.map(kind => [kind, e] as const)),
);

/** What the Map calls it: which of a name it is, its picture says. */
export const shortName = ({ name }: Enemy): string => name.split(',', 1)[0] ?? name;
