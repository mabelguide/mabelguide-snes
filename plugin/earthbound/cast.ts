import type { Condition, PinRule, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { figureId } from './figures.js';
import { everHappened } from './guide.js';
import { PEOPLE } from './save.js';

/*
 * Who is who, in our own words. Somebody waits until the save says he has met them, and what is
 * said of them is only what he knows by then.
 */

interface Person {
    readonly id: string;
    readonly name: string;
    readonly text: string;
    /** how they look as they walk about, by the game's own number */
    readonly figure?: number;
    /** the marks any of which says he knows them; none for who is at home with him as it begins */
    readonly from?: number | readonly number[];
}

const CAST: readonly Person[] = [
    {
        id: 'ness',
        name: 'Ness',
        figure: 1,
        text: 'You. A boy from Onett who likes baseball and can do a little PSI.',
    },
    {
        id: 'mother',
        name: 'Your mother',
        figure: 145,
        text: 'She cooks what you like best and sends you to bed: both make you well again. Call her when you are homesick.',
    },
    {
        id: 'father',
        name: 'Your father',
        text: 'Always away, always by the telephone. He saves the game and puts money in your account.',
    },
    {
        id: 'sister',
        name: 'Tracy',
        figure: 146,
        text: 'Your little sister. She works for Escargo Express, who keep what you can’t carry: call her.',
    },
    { id: 'dog', name: 'King', figure: 40, text: 'Your dog. Brave, until it is dark.' },
    {
        id: 'neighbour',
        name: 'Pokey',
        figure: 44,
        text: 'The boy next door. He is first at everything, but for the dangerous part.',
    },
    {
        id: 'brother',
        name: 'Picky',
        figure: 45,
        text: 'Pokey’s little brother, and the one with the sense.',
    },
    {
        id: 'bee',
        name: 'Buzz Buzz',
        from: 107,
        text: 'Small as a bee and ten years ahead of you. He told you what is coming, gave you the Sound Stone, and didn’t live to see more.',
    },
    {
        id: 'giygas',
        name: 'Giygas',
        from: 107,
        text: 'Ten years from now he has put everything in the dark. The mean animals and the odd people are his doing.',
    },
    {
        id: 'frank',
        name: 'Frank',
        figure: 153,
        from: 64,
        text: 'He led the Sharks at the arcade. He took being beaten well, and is a friend since.',
    },
    {
        id: 'mayor',
        name: 'Mayor Pirkle',
        figure: 154,
        from: 80,
        text: 'Mayor of Onett. Glad of your help, so long as nobody blames him for it.',
    },
    {
        id: 'thief',
        name: 'Everdred',
        figure: 157,
        from: 66,
        text: 'The boss of Burglin Park. A thief who hits first and then tells you the truth.',
    },
    {
        id: 'apple',
        name: 'Apple Kid',
        figure: 176,
        from: 112,
        text: 'An inventor nobody in Twoson believed in. He rings up whenever something of his works.',
    },
    {
        id: 'orange',
        name: 'Orange Kid',
        figure: 175,
        from: 112,
        text: 'The tidy inventor everybody in Twoson likes. What he makes is another matter.',
    },
    {
        id: 'paula',
        name: 'Paula',
        figure: 2,
        from: 86,
        text: 'She helps at the preschool in Twoson, and called you in your sleep before you met. Fire, ice and lightning are her PSI.',
    },
    {
        id: 'carpainter',
        name: 'Mr. Carpainter',
        figure: 159,
        from: 68,
        text: 'He had a whole village painted blue. He wasn’t himself: the golden statue beside him was giving the orders.',
    },
    {
        id: 'band',
        name: 'The Runaway Five',
        figure: 187,
        from: 309,
        text: 'A band that plays better than it signs contracts. You paid their debt; they drove you through the tunnel.',
    },
    {
        id: 'jeff',
        name: 'Jeff',
        figure: 3,
        from: 128,
        text: 'A boy at a boarding school in Winters. No PSI at all, but he shoots, and mends broken things while the rest of you sleep.',
    },
    {
        id: 'tony',
        name: 'Tony',
        figure: 182,
        from: 128,
        text: 'Jeff’s best friend at the school. He calls now and then, and worries.',
    },
    {
        id: 'monkey',
        name: 'Bubble Monkey',
        figure: 46,
        from: 129,
        text: 'It works for bubble gum, and goes up in the air on it.',
    },
    {
        id: 'builder',
        name: 'Brick Road',
        figure: 161,
        from: 127,
        text: 'He builds dungeons and is proud of it. One day he wants to be one.',
    },
    {
        id: 'doctor',
        name: 'Dr. Andonuts',
        figure: 162,
        from: 14,
        text: 'Jeff’s father, whom he hadn’t seen in ten years. His machines fly, though not for long.',
    },
    {
        id: 'saturn',
        name: 'Mr. Saturn',
        figure: 171,
        from: 131,
        text: 'All of them are called that. They live in Saturn Valley, keep nothing for themselves and talk in a way of their own.',
    },
    {
        id: 'talah',
        name: 'Talah Rama',
        figure: 177,
        from: 554,
        text: 'He sits at the end of the monkeys’ caves and knew you would come.',
    },
    {
        id: 'maid',
        name: 'Electra',
        figure: 396,
        from: 141,
        text: 'The maid high up in the Monotoli Building. She has a weakness for yogurt.',
    },
    {
        id: 'monotoli',
        name: 'Mr. Monotoli',
        figure: 164,
        from: 15,
        text: 'The most powerful man in Fourside, for as long as he had the golden statue. Without it he is an old man who is sorry.',
    },
    {
        id: 'poo',
        name: 'Poo',
        figure: 4,
        from: 16,
        text: 'The crown prince of Dalaam, who trained until nothing was left of him but his mind. He wants food from home, and hardly any weapon suits him.',
    },
    {
        id: 'singer',
        name: 'Venus',
        figure: 165,
        from: 186,
        text: 'She sings at the Topolla Theater. What she signs opens a door.',
    },
    {
        id: 'captain',
        name: 'The captain',
        figure: 90,
        from: 217,
        text: 'He sails from Summers, and hadn’t dared to since something was in the sea.',
    },
    {
        id: 'tower',
        name: 'Dungeon Man',
        figure: 41,
        from: [756, 274],
        text: 'The builder got his wish: he is half man and half dungeon, and you have been inside.',
    },
    {
        id: 'reader',
        name: 'The Tenda who took the book',
        figure: 170,
        from: 155,
        text: 'Too shy to say a word, until a book helped. Had something for you after that.',
    },
];

const marksOf = ({ from }: Person): readonly number[] => (from === undefined ? [] : [from].flat());
/** Null for who is at home with him as it begins. */
function metWhen(person: Person): Condition | null {
    const marks = marksOf(person);
    const [only, ...more] = marks.map(everHappened);
    return more.length > 0 ? { any: marks.map(everHappened) } : (only ?? null);
}

/** Once one of the four is in the story, by their number: null for him. */
export const metFriend = (who: number): Condition | null =>
    metWhen(
        need(
            CAST.find(({ name }) => name === PEOPLE[who - 1]),
            `nobody is ${who}`,
        ),
    );

/** Once he has met somebody of the page, by their id there. */
export const metSomebody = (who: string): Condition | null =>
    metWhen(
        need(
            CAST.find(({ id }) => id === who),
            `nobody is ${who}`,
        ),
    );

const entryOf = (person: Person): ReferenceEntry => {
    const { id, name, text, figure } = person;
    const met = metWhen(person);
    return {
        id: `who-${id}`,
        title: name,
        summary: text,
        ...(figure === undefined ? {} : { icon: figureId(figure) }),
        ...(met ? { revealWhen: met } : {}),
    };
};

export const WHO_IS_WHO: ReferenceSection = {
    id: 'who-is-who',
    title: 'Who is who',
    entries: CAST.map(entryOf),
};

/* he himself is the arrow, and of the small people of one name a village is full */
const NOT_MARKED = new Set(['ness', 'saturn']);
/** Who somebody on the Map is, by what they look like. */
export const CAST_BY_FIGURE: ReadonlyMap<
    number,
    { readonly name: string; readonly met: Condition | null; readonly from: readonly number[] }
> = new Map(
    CAST.filter(({ id }) => !NOT_MARKED.has(id)).flatMap(person =>
        person.figure === undefined
            ? []
            : [
                  [
                      person.figure,
                      { name: person.name, met: metWhen(person), from: marksOf(person) },
                  ] as const,
              ],
    ),
);

/** On the Map each has the figure the game draws for them. */
export const CAST_ON_MAP: readonly PinRule[] = CAST.filter(({ id }) => !NOT_MARKED.has(id)).flatMap(
    ({ id, name, figure }) =>
        figure === undefined
            ? []
            : [
                  {
                      id: `figure-of-${id}`,
                      match: { kind: 'npc' as const, label: name },
                      icon: figureId(figure),
                  },
              ],
);

/** Every figure the page shows, by the game's number. */
export const CAST_FIGURES: readonly number[] = CAST.flatMap(({ figure }) => figure ?? []);
