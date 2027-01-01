import type { Manual, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { CONTROLS } from './controls.js';
import { FOES_REFERENCE } from './foes.js';
import { HOW_TO_PLAY } from './how-to.js';
import { lookId } from './looks.js';
import { MOVES } from './moves.js';
import { ON_SCREEN } from './on-screen.js';
import { overStep } from './side-quests.js';
import type { Step } from './steps.js';

/*
 * A short manual in our own words: how things stood, the story as far as he is, who is who, the buttons and the screen.
 * Whatever tells of the story waits until the save is past it.
 */

const entry = (id: string, title: string, summary: string, past?: Step['id']): ReferenceEntry => ({
    id,
    title,
    summary,
    ...(past ? { revealWhen: overStep(past) } : {}),
});

const BACKSTORY: ReferenceSection = {
    id: 'backstory',
    title: 'Before This',
    defaultOpen: false,
    entries: [
        entry(
            'before-kingdom',
            'The kingdom',
            'A friendly land of small people with spotted hats. Toadstool is its princess, and Mario lives a little way out of town.',
        ),
        entry(
            'before-bowser',
            'Bowser, again',
            'The king of the Koopas has carried the princess off more than once, and Mario has brought her back each time.',
        ),
        entry(
            'before-today',
            'Today',
            'She was out among the flowers when he came for her. His Keep is where you begin.',
        ),
    ],
};

const SO_FAR: ReferenceSection = {
    id: 'so-far',
    title: 'The Story So Far',
    defaultOpen: false,
    entries: [
        entry(
            'far-sword',
            'A sword out of the sky',
            'As the king went down, a giant sword fell on the Keep and threw all three of you out. You came down at home, and nobody knew where the others were.',
            'step-keep',
        ),
        entry(
            'far-bridge',
            'No way back',
            'The bridge to the Keep is gone, and the sword still stands in it. The Chancellor asked you to find the princess.',
            'step-chancellor',
        ),
        entry(
            'far-mallow',
            'A frog who can’t jump',
            'A thief took a coin from Mallow, who says that he is a frog, though he can’t jump. When he cries it rains. He came along to get the coin back.',
            'step-robbed',
        ),
        entry(
            'far-first-star',
            'The first star',
            'Strange things on springs had taken the town and the castle. Their leader is beaten, and he left a star behind.',
            'step-siege',
        ),
        entry(
            'far-pond',
            'Not a frog',
            'Frogfucius brought Mallow up, and told him at last that he was found in a basket on the water. His parents must be somewhere, so he goes on with you.',
            'step-sage',
        ),
        entry(
            'far-geno',
            'A doll that walks',
            'Somebody from far above took the shape of a boy’s doll, and calls himself Geno. The sword broke Star Road, and no wish comes true until its seven stars are back. You have two of them.',
            'step-maze',
        ),
        entry(
            'far-third',
            'Under Moleville',
            'The third star lay at the bottom of the mines. The two children who were lost down there are home.',
            'step-cart',
        ),
        entry(
            'far-keepless',
            'A king without a castle',
            'Bowser wants his Keep back, and his army has run away. He says that you have joined him.',
            'step-door',
        ),
        entry(
            'far-wedding',
            'No wedding',
            'The princess had fallen on Booster Tower, and its owner wanted to marry her. You were in time.',
            'step-chapel',
        ),
        entry(
            'far-toadstool',
            'She didn’t stay at home',
            'Toadstool was to wait in the castle. She slipped out without a word and came after you.',
            'step-return',
        ),
        entry(
            'far-fourth',
            'Where wishes lie',
            'All the wishes that can’t come true lie on Star Hill. The fourth star was there among them.',
            'step-star-hill',
        ),
        entry(
            'far-fifth',
            'The wrong villagers',
            'The fifth star was in a ship at the bottom of the sea. The people of Seaside Town weren’t the real ones, and wanted it for the one who sent the sword. You have it back, and the real ones are free.',
            'step-shed',
        ),
        entry(
            'far-monsters',
            'Quiet neighbours',
            'In Monstro Town monsters live in peace. One of them had some friends help you up the cliff.',
            'step-cliff',
        ),
        entry(
            'far-prince',
            'A family again',
            'In Nimbus Land somebody had shut the king and the queen away and called a bird their son. Their real son is Mallow. He told them that he will see it through with you first.',
            'step-throne',
        ),
        entry(
            'far-sixth',
            'The sixth star',
            'It lay in the volcano, and five in bright colours took it from under your nose. Not for long.',
            'step-five',
        ),
        entry(
            'far-back',
            'Back where it began',
            'The last star has to be where the sword came from. A bus from Nimbus Land took you to the Keep.',
            'step-bus',
        ),
        entry(
            'far-sword-down',
            'Through the sword',
            'The sword is beaten, and it was a door. Behind it is the place where all those weapons are made.',
            'step-roof',
        ),
        entry(
            'far-machines',
            'The machines stand still',
            'No more of them come off the belts. Whoever made them is further down, and has the seventh star.',
            'step-chief',
        ),
    ],
};

const who = (
    id: string,
    title: string,
    sprite: number,
    summary: string,
    past?: Step['id'],
): ReferenceEntry => ({ ...entry(`who-${id}`, title, summary, past), icon: lookId(sprite) });

/** Their drawings, by the cartridge's numbers. */
const LOOKS = {
    mario: 0,
    toadstool: 7,
    bowser: 13,
    mallow: 19,
    geno: 25,
    toad: 64,
    chancellor: 70,
    croco: 48,
    frogfucius: 58,
    booster: 50,
    captain: 55,
    monstermama: 165,
    king: 53,
    queen: 54,
    valentina: 507,
} as const;
export const CAST_LOOKS: readonly number[] = Object.values(LOOKS);

const CAST: ReferenceSection = {
    id: 'people',
    title: 'Who Is Who',
    defaultOpen: false,
    entries: [
        who('mario', 'Mario', LOOKS.mario, 'He says little, and shows with his hands what he means. Jumping is what he is known for.'),
        who('toadstool', 'Toadstool', LOOKS.toadstool, 'The princess of the kingdom. She is braver than those around her would like.'),
        who('bowser', 'Bowser', LOOKS.bowser, 'King of the Koopas. He is loud and proud, and his Keep means a lot to him.'),
        who('toad', 'Toad', LOOKS.toad, 'He looks after the princess, and worries. He turns up where somebody needs to be told how things work.'),
        who(
            'chancellor',
            'Chancellor',
            LOOKS.chancellor,
            'He runs the castle while she is away, and is easily frightened.',
            'step-chancellor',
        ),
        who(
            'mallow',
            'Mallow',
            LOOKS.mallow,
            'Small, soft and quick to cry. He can call thunder down, and doesn’t know how strong he is.',
            'step-robbed',
        ),
        who('croco', 'Croco', LOOKS.croco, 'A thief who is proud of his work. Nobody keeps him for long.', 'step-thief'),
        who(
            'frogfucius',
            'Frogfucius',
            LOOKS.frogfucius,
            'The old one of Tadpole Pond. He knows a lot, and likes what comes from the shop in town.',
            'step-sage',
        ),
        who(
            'geno',
            'Geno',
            LOOKS.geno,
            'Somebody from Star Road in the body of a doll. He is calm, and has a task.',
            'step-maze',
        ),
        who(
            'booster',
            'Booster, the owner',
            LOOKS.booster,
            'He lives in his tower with his toys and his Snifits, and has never heard the word no.',
            'step-tower',
        ),
        who(
            'captain',
            'Johnny',
            LOOKS.captain,
            'Captain of the Sunken Ship. He keeps his word, and likes a fair fight.',
            'step-captain',
        ),
        who(
            'monstermama',
            'Monstermama',
            LOOKS.monstermama,
            'She looks after everybody in Monstro Town.',
            'step-landlady',
        ),
        who(
            'valentina',
            'Valentina',
            LOOKS.valentina,
            'She wanted Nimbus Land for herself, and lied to everybody there to have it.',
            'step-throne',
        ),
        who('king', 'King Nimbus', LOOKS.king, 'He rules Nimbus Land, and never stopped looking for his son.', 'step-throne'),
        who('queen', 'Queen Nimbus', LOOKS.queen, 'Mallow’s mother. She knew him at once.', 'step-throne'),
    ],
};

export const MANUAL_PAGES: readonly ReferenceSection[] = [BACKSTORY, SO_FAR, CAST, CONTROLS, HOW_TO_PLAY, MOVES];

export const MANUAL: Manual = {
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: BACKSTORY.id, soFar: SO_FAR.id },
        { id: 'who', title: 'Who is who', kind: 'people', ref: CAST.id },
        { id: 'buttons', title: 'Controls', kind: 'controls', ref: CONTROLS.id },
        ON_SCREEN,
        { id: 'play', title: 'How to play', kind: 'people', ref: HOW_TO_PLAY.id },
        { id: 'moves', title: 'Special moves', kind: 'people', ref: MOVES.id },
        { id: 'foes', title: 'Enemies', kind: 'bestiary', ref: FOES_REFERENCE.id },
    ],
};
