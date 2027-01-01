import type { Condition } from '@mabelguide/sdk';
import { isMet, withDoubles } from './foes.js';
import { everHappened } from './guide.js';

/*
 * The fights the story has, and those who stand in one's way: who starts each, which mark of the save
 * says it is won, and for the bosses how, in our own words. Who starts whom is held by the cartridge
 * test, by the scripts themselves.
 */

export interface Boss {
    /** the game's own number for it in a fight; more than one where it comes in several shapes. What
     * else a shape has as its own doubles isn't said here (foes.ts) */
    readonly numbers: readonly [number, ...number[]];
    /** the mark the save makes once it is beaten; none for the last of all, which is never saved */
    readonly beaten?: number;
    readonly how: string;
}

export const BOSSES: readonly Boss[] = [
    {
        numbers: [214],
        beaten: 107,
        how: 'Nothing you do matters much, and nobody has to fall: defend and heal. Whoever came with you holds it off and ends the fight.',
    },
    {
        numbers: [131],
        beaten: 64,
        how: 'Eat to full first and just hit him. PSI Fire and PSI Freeze do all their harm; paralysis and hypnosis work half the time. His machine comes straight after, with no rest between.',
    },
    {
        numbers: [130],
        beaten: 64,
        how: 'It hits harder than he did, but wastes turns letting off steam. Eat whenever you are low, and go on hitting.',
    },
    {
        numbers: [37],
        beaten: 190,
        how: 'Beat the two small ants first, or they go on biting. Then hit it and heal; paralysis works half the time. Once it has a shield up, half of each blow comes back at you, and only PSI goes through. It takes your PP and lowers your defense. Insect sprays hurt it.',
    },
    {
        numbers: [228],
        beaten: 105,
        how: 'He comes after his officers, one fight on the heels of another, so heal before each is over. Paralysis and hypnosis work half the time; eat at half your HP.',
    },
    {
        numbers: [110],
        beaten: 66,
        how: 'He steals food out of your bag and comes with no helpers. Hit him and heal; paralysis and hypnosis work half the time.',
    },
    {
        numbers: [26],
        beaten: 68,
        how: 'Much of what he does is lightning, and with the Franklin badge in your bag it goes back to him. He heals himself, so put all you have into it.',
    },
    {
        numbers: [41],
        beaten: 191,
        how: 'Paralysis and flashes nearly always work. Once it can’t move it can’t hit you, but it goes on healing itself, so don’t stop. It can put up a shield that throws PSI back: hit it then. Ice does next to nothing.',
    },
    {
        numbers: [102],
        beaten: 69,
        how: 'It burns: PSI Fire does all its harm, and ice only a little. It holds somebody fast now and then, sets you crying with flashes and takes your shields off, so heal early.',
    },
    {
        numbers: [226],
        beaten: 603,
        how: 'PSI Fire does all its harm, ice little. It can set you crying, and then blows miss: use PSI instead.',
    },
    {
        numbers: [93],
        beaten: 71,
        how: 'Nothing hurts it while it is hungry. Use the Jar of Fly honey first: it eats and forgets to fight. Then hit it with all you have, and don’t feed it twice.',
    },
    {
        numbers: [90],
        beaten: 193,
        how: 'Beat the two small sprouts first: they heal and bring others. PSI Fire does all its harm to it. It can leave somebody numb, crying or turned to diamond, so don’t let it last, and have a friend who can heal.',
    },
    {
        numbers: [39],
        beaten: 192,
        how: 'PSI Fire does all its harm, ice little. It heals itself, poisons, and can keep somebody from using PSI. Its spores put a mushroom on somebody’s head: a healer takes it off afterwards.',
    },
    {
        numbers: [42],
        beaten: 282,
        how: 'Half of each blow comes back at you until its shield is gone. PSI goes through, and flashes nearly always work. Later it can put up another that halves your blows, and PSI goes through that too. It heals itself.',
    },
    {
        numbers: [2],
        beaten: 139,
        how: 'It uses strong ice, fire and healing, drinks everybody’s PP, and can make one of you hit your own side. Paralysis works one time in ten. Use your best PSI from the first turn, and heal everybody at once when you can.',
    },
    {
        numbers: [137],
        beaten: 75,
        how: 'It takes your PP and can leave you numb, so use PSI first and hit it afterwards. Its flashes are strong, and it takes your shields off: don’t spend PP on those. Keep food for healing.',
    },
    {
        numbers: [146],
        beaten: 15,
        how: 'PSI does nothing to it while its shield is up. Its missile hurts whoever stands by as well. It only says it mends itself: go on hitting. Once it has had enough, somebody else ends the fight.',
    },
    {
        numbers: [40],
        beaten: 194,
        how: 'Its bite poisons. PSI Fire hurts it more than ice does. Paralysis and hypnosis seldom work, so spend the PP on harm and healing.',
    },
    {
        numbers: [128],
        beaten: 195,
        how: 'Flashes nearly always work. Most of what it does is lightning, which the Franklin badge sends back.',
    },
    {
        numbers: [49],
        beaten: 217,
        how: 'It breathes fire over all of you, calls lightning, and takes your shields away. Keep everybody well over half, and use what hits hard at once.',
    },
    {
        numbers: [73],
        beaten: 435,
        how: 'It hits hard and has next to no PSI. PSI Fire hurts it more than ice. It takes your PP. A shield on everybody halves its blows.',
    },
    {
        numbers: [74],
        beaten: 434,
        how: 'PSI comes back at you until its shield is gone: break it with blows, or take it away. It calls others and its stars hit everybody, so heal the whole party often.',
    },
    {
        numbers: [95],
        beaten: 276,
        how: 'Like the last time, but it needs no honey. It makes you sick and sets you crying, so heal early. Once it has had enough, help comes and ends it.',
    },
    {
        numbers: [116],
        beaten: 196,
        how: 'PSI comes back at you until its shield is gone: hit it. It calls lightning in many of its turns, so have the Franklin badge with whoever is weakest. It takes your shields off and drinks everybody’s HP.',
    },
    {
        numbers: [27, 83],
        beaten: 197,
        how: 'PSI Fire does next to nothing, and ice not much. Once beaten it gets up again in another shape, harder, with a shield that gives back half of each blow. Keep PP and food for that one: PSI goes through the shield, and its bite can turn somebody to diamond.',
    },
    {
        numbers: [21],
        beaten: 74,
        how: 'You are alone here, and PSI does nothing until its shield is gone. Put up a shield of your own, hit it, and heal at half your HP. It uses your own strongest PSI, and heals itself.',
    },
    {
        numbers: [216, 141, 217],
        how: 'Hit only him: a blow at what is behind him lands on one of you. Keep everybody well over half, for he hits hard.',
    },
    {
        numbers: [218, 34, 219, 220, 221, 229],
        how: 'Strength doesn’t end this. One of you has had a command all along that nobody uses: Pray. Heal when you have to, and pray again each time.',
    },
];

/** Met before, or beaten in this save: that tells it too. */
export const metBoss = ({ numbers, beaten }: Boss): Condition => ({
    any: [isMet({ numbers: withDoubles(numbers) }), ...(beaten === undefined ? [] : [everHappened(beaten)])],
});

const BOSS_NUMBERS: ReadonlyMap<number, Boss> = new Map(
    BOSSES.flatMap(boss => withDoubles(boss.numbers).map(number => [number, boss] as const)),
);
export const findBoss = (number: number): Boss | undefined => BOSS_NUMBERS.get(number);
