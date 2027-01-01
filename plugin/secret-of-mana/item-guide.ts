import type { Catalogue } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { HEROES, SPELLS, WEAPONS } from './names.js';
import { givenAt } from './givers.js';
import { forgedBy, soldBy, type Had } from './keepers.js';
import { SPELL_WORDS } from './spell-words.js';
import { ARMOR_NUMBERS, ON_FOES, WEAPON_NUMBERS } from './thing-numbers.js';
import { ARMOR, armorId, FORMS_A_KIND, goodId, GOODS, weaponId, WEAPON_FORMS } from './things.js';

/*
 * What a tap on a thing in Items says: what it does, and where another is to be had. A line that names no
 * place is there from the start; a keeper is a row, which waits until they have been to the place and is there
 * while the keeper is, and is the thing's mark on the Map.
 */

type Entry = NonNullable<Catalogue['itemGuide']>[number];

/** "a", "a and b", "a, b and c". */
const listed = (words: readonly string[], last = 'and'): string =>
    [words.slice(0, -1).join(', '), ...words.slice(-1)].filter(Boolean).join(` ${last} `);
const sentence = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;

const ABILITIES = ['strength', 'agility', 'constitution', 'intelligence', 'wisdom'] as const;
/* a bit for each but the last, which the game never comes to */
const ADDED_BY = [0x10, 0x08, 0x04, 0x02] as const;
const ADDED = 5;
const WORN_BY = [0x80, 0x40, 0x20] as const;

/* what may befall one, a bit each: what a blow does with it, and what a piece guards against */
const AILMENTS = [
    [0x04, 'tangle it up', 'being tangled up'],
    [0x10, 'put it to sleep', 'sleep'],
    [0x20, 'freeze it', 'being frozen'],
    [0x40, 'turn it to stone', 'being turned to stone'],
    [0x80, 'confuse it', 'confusion'],
    [0x100, 'hold it still', 'being held still'],
    [0x200, 'shrink it', 'being shrunk'],
    [0x1000, 'turn it into a moogle', 'being turned into a moogle'],
    [0x2000, 'poison it', 'poison'],
    [0x4000, 'set it on fire', 'fire'],
] as const;

function rowsOf(had: readonly Had[]): NonNullable<Entry['rows']> {
    const keyOf = ({ place, says }: Had): string => `${place}|${says}`;
    return [...new Set(had.map(keyOf))].map(key => {
        const same = had.filter(one => keyOf(one) === key);
        const { place, says, when } = need(same[0], 'a row of nothing');
        return {
            label: place,
            detail: says,
            revealWhen: same.length === 1 ? when : { any: same.map(one => one.when) },
        };
    });
}
const whereRows = (had: readonly Had[]): Pick<Entry, 'rows' | 'pins'> =>
    had.length === 0
        ? {}
        : { rows: rowsOf(had), pins: had.map(({ when, pin }) => ({ when, ...pin })) };

const ONLY_ONE = 'In a chest, and there is only one.';
const A_GIFT = 'Somebody gives it to you, and there is only one.';
const DOES: readonly (readonly [does: string, where?: string])[] = [
    ['Gives one of you 100 HP back.'],
    ['Gives one of you 250 HP back.'],
    ['Gives one of you all HP back.'],
    ['Gives one of you 50 MP back.'],
    ['Takes away whatever ails one of you: poison, sleep and the like.'],
    ['Brings back one of you who has fallen, with all HP.'],
    ['Takes you back out of a cave or a palace, where the place allows it.', ONLY_ONE],
    ['Calls your way of flying, where the place allows it.', A_GIFT],
    ['Turns one of you into a moogle, or back again.', A_GIFT],
    ['Makes one of you tiny, or as big as before.', A_GIFT],
    ['Puts one of you into a barrel.'],
];

/** "In shops and from enemies.": no place, so it can be read from the start. */
function ways(isSold: boolean, isLeft: boolean): string | undefined {
    const all = [...(isSold ? ['in shops'] : []), ...(isLeft ? ['from enemies'] : [])];
    return all.length === 0 ? undefined : sentence(listed(all));
}

const goods = GOODS.map((title, good): Entry => {
    const sold = soldBy({ good });
    const had = [...sold, ...givenAt(goodId(good))];
    const [summary, where] = need(DOES[good], `nothing says what ${title} does`);
    return {
        id: `about-${goodId(good)}`,
        title,
        item: goodId(good),
        summary,
        where: need(
            where ??
                ways(
                    sold.length > 0,
                    ON_FOES.goods.some(one => one === good),
                ),
            `nobody has ${title}`,
        ),
        ...whereRows(had),
    };
});

function wearersOf(bits: number): string {
    const who = HEROES.filter((_, i) => (bits & (WORN_BY[i] ?? 0)) !== 0);
    return who.length === HEROES.length ? 'All three can wear it.' : `For the ${listed(who)}.`;
}
/* no shop, chest, enemy or event of the cartridge gives it */
const NOT_FOUND = 'We found nothing on the cartridge that gives it.';

const armor = ARMOR_NUMBERS.map(([piece, , defense, magic, adds, wearers, guards]): Entry => {
    const title = need(ARMOR.get(piece), `no piece ${piece}`);
    const had = soldBy({ armor: piece });
    const added = ABILITIES.filter((_, i) => (adds & (ADDED_BY[i] ?? 0)) !== 0);
    const against = AILMENTS.filter(([bit]) => (guards & bit) !== 0).map(([, , text]) => text);
    return {
        id: `about-${armorId(piece)}`,
        title,
        item: armorId(piece),
        summary: [
            `Defense ${defense}, against magic ${magic}.`,
            ...(added.length > 0 ? [`Adds ${ADDED} to ${listed(added)}.`] : []),
            ...(against.length > 0 ? [`Guards against ${listed(against)}.`] : []),
            wearersOf(wearers),
        ].join(' '),
        where:
            ways(
                had.length > 0,
                ON_FOES.armor.some(one => one === piece),
            ) ?? NOT_FOUND,
        ...whereRows(had),
    };
});

const AXE = 2;
const SWORD = 1;
const WHIP = 4;
const isForgedFurther = (kind: number, level: number): boolean =>
    level < (kind === SWORD ? FORMS_A_KIND - 1 : FORMS_A_KIND);
function madeBy(kind: number, level: number): string {
    /* the save never counts enough orbs for the sword's ninth */
    if (kind === SWORD && level === FORMS_A_KIND)
        return 'No smith makes it: the Girl and the Sprite turn his sword into it with Mana Magic.';
    if (level > 1) return 'Forged from the one before it, with an orb of its kind.';
    if (kind === AXE) return 'A smith sells it, once.';
    return kind === WHIP ? ONLY_ONE : 'The story gives it to you.';
}

const weapons = WEAPON_FORMS.map(({ number, kind, level, name }): Entry => {
    const [attack, adds, does] = need(WEAPON_NUMBERS[number], `no weapon ${number}`);
    const added = ABILITIES.flatMap((ability, i) =>
        adds[i] === '0' ? [] : [`${adds[i] ?? ''} to ${ability}`],
    );
    const ailment = AILMENTS.filter(([bit]) => (does & bit) !== 0).map(([, text]) => text);
    return {
        id: `about-${weaponId(number)}`,
        title: name,
        item: weaponId(number),
        summary: [
            `${need(WEAPONS[kind], `no kind ${kind}`)}, level ${level}. Attack ${attack}.`,
            ...(added.length > 0 ? [`Adds ${listed(added)}.`] : []),
            ...(ailment.length > 0 ? [`A blow can ${listed(ailment, 'or')}.`] : []),
        ].join(' '),
        where: madeBy(kind, level),
        ...(isForgedFurther(kind, level) ? whereRows(forgedBy()) : {}),
    };
});

const spells = SPELLS.map(({ id, label, spirit, who }, i): Entry => {
    const [, mp, does] = need(SPELL_WORDS[i], `nothing says what ${label} does`);
    return {
        id: `about-${id}`,
        title: label,
        item: id,
        summary: `${does} Takes ${mp} MP.`,
        where: `${spirit} gives it to the ${HEROES[who - 1] ?? ''}.`,
        ...whereRows(givenAt(id)),
    };
});

export const ITEM_GUIDE: readonly Entry[] = [...goods, ...weapons, ...armor, ...spells];
