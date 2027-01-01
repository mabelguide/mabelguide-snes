import type { Condition, Manual, ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { CONTROLS } from './controls.js';
import { everJoined, happened } from './flags.js';
import { FOES_REFERENCE } from './foes.js';
import { HOW_TO_PLAY } from './how-to.js';
import { EVERYBODY, PEOPLE } from './names.js';
import { ON_SCREEN } from './on-screen.js';
import { bossPictureId, facePictureId } from './pictures.js';
import { BLITZ, SABIN, SKILLS } from './skills.js';
import { SHIP_AGAIN, TURNED } from './steps.js';

/*
 * A short manual in our own words: what came before, the story as far as it has gone, who is who, the
 * buttons and the screen. Whatever tells of the story waits until the save says it has happened.
 */

/** Once this step of the walkthrough, or any after it, is behind him (guide.ts names them). */
const after = (step: string): Condition => ({ ref: `over-${step}` });

const entry = (
    id: string,
    title: string,
    summary: string,
    revealWhen?: Condition,
): ReferenceEntry => ({ id, title, summary, ...(revealWhen ? { revealWhen } : {}) });

const BACKSTORY: ReferenceSection = {
    id: 'backstory',
    title: 'Before This',
    defaultOpen: false,
    entries: [
        entry(
            'before-war',
            'A war fought with magic',
            'A thousand years ago it left the world in ashes. Afterwards magic was gone, and hardly anybody today believes there was any.',
        ),
        entry(
            'before-machines',
            'Iron and steam',
            'People built everything up again with machines. Narshe digs coal for them, high in the snow.',
        ),
        entry(
            'before-empire',
            'The Empire',
            'One country in the south wants all the others. It has brought magic back as a weapon, and has armour that walks.',
        ),
    ],
};

const SO_FAR: ReferenceSection = {
    id: 'so-far',
    title: 'The Story So Far',
    defaultOpen: false,
    entries: [
        entry(
            'so-far-mine',
            'Three in the snow',
            'The Empire sent two soldiers to Narshe for something found frozen in the mine. With them goes a girl who can use magic. The band on her head makes her obey.',
        ),
        entry(
            'so-far-woke',
            'She woke up free',
            'What lay in the ice answered her, and the two soldiers were gone. An old man took the band off. She knows her name and nearly nothing else.',
            after('ice'),
        ),
        entry(
            'so-far-found',
            'Somebody who looks after her',
            'A treasure hunter and a band of moogles kept the town’s guards off her. He has promised not to leave her until she remembers.',
            after('stand'),
        ),
        entry(
            'so-far-castle',
            'The castle under the sand',
            'The Empire came to Figaro for her and set the castle on fire. The king sent it down into the sand and rode off with you. On the way he saw her use magic.',
            /* the game keeps no mark for the night itself: this is the next one it sets */
            after('harbour'),
        ),
        entry(
            'so-far-hideout',
            'Those who stand against it',
            'The Returners hide in the mountains. Their leader believes that the girl could make the espers and people speak to each other again.',
            after('answer'),
        ),
        entry(
            'so-far-apart',
            'Three ways to Narshe',
            'The river tore you apart. All of you are making for Narshe, each by a road of their own.',
            after('raft'),
        ),
        entry(
            'so-far-poison',
            'Poison in the river',
            'The Empire couldn’t take Doma Castle by force, so Kefka poisoned its water. Only one knight and a few others lived, and his wife and son did not.',
            after('east-castle'),
        ),
        entry(
            'so-far-cliffs',
            'She flew away',
            'Together you kept the Empire from the ice. Then she stood before it again, turned into something else, and flew off to the west.',
            after('cliffs'),
        ),
        entry(
            'so-far-stones',
            'What an esper leaves behind',
            'You found her in Zozo, and with her an esper named Ramuh. An esper that dies becomes a stone, and whoever carries the stone learns its magic. The Empire takes magic from living ones.',
            after('tower'),
        ),
        entry(
            'so-far-airship',
            'Wings of your own',
            'A gambler came to carry off a singer and was tricked instead. His airship is yours to use.',
            after('gambler'),
        ),
        entry(
            'so-far-laboratory',
            'Under the Empire’s capital',
            'Espers were kept in glass there and drained. They gave you their stones rather than go on. Celes stayed behind so that you could get out.',
            after('lab'),
        ),
        entry(
            'so-far-father',
            'Who she is',
            'Terra’s father was an esper and her mother was human. The Empire took her when she was very small.',
            after('return'),
        ),
        entry(
            'so-far-gate',
            'The gate opened',
            'The espers came out all at once, wild with anger, and flew off towards the Empire. They tore your airship out of the sky on the way.',
            after('gate'),
        ),
        entry(
            'so-far-peace',
            'A dinner for peace',
            'The espers had left the capital in ruins. The Emperor said that he was done with war. He asked you to go and find the espers, and to make peace with them.',
            after('dinner'),
        ),
        entry(
            'so-far-lie',
            'It was a lie',
            'You did find them, near Thamasa. Kefka came after you, killed the espers for their stones, and killed General Leo, who stood up to him.',
            after('village-again'),
        ),
        entry(
            'so-far-broken',
            'The world broke',
            'Three statues keep all magic in balance. Kefka threw the Emperor off the floating land and pushed them out of their places. The ground tore open, and the ship went with it.',
            happened(TURNED),
        ),
        entry(
            'so-far-year',
            'A year later',
            'Celes woke on a small island. Kefka rules what is left from a tower of rubble, and burns whatever he dislikes. She has set out to find the others.',
            after('leave-island'),
        ),
        entry(
            'so-far-second-ship',
            'In the air again',
            'Setzer had buried a friend’s airship with her name on the tomb. Now it is yours, and the others can be anywhere.',
            happened(SHIP_AGAIN),
        ),
    ],
};

/** By the game's number for them: what is told of each once they have joined. */
const WHO: readonly string[] = [
    'She was born with magic, and the Empire used her for it. She is learning what she wants herself.',
    'A treasure hunter. Don’t say thief. Once he has said that he will look after somebody, he does.',
    'A knight of Doma Castle, stiff and polite, and lost with any machine.',
    'He works for whoever pays, and leaves when he likes. Only his dog stays with him.',
    'The young king of Figaro. He builds his own weapons, and pays court to every woman he meets.',
    'Edgar’s twin. He left the castle and the crown behind, to train in the mountains.',
    'She was a general of the Empire, and was given her magic there. She turned against it.',
    'An old man of Thamasa who learned his magic from monsters. He would rather nobody knew about the village.',
    'She is ten, paints what she sees so well that it moves, and says what she thinks.',
    'A gambler with the only airship in the world. He decides most things with a coin.',
    'A moogle from Narshe who can talk. He dances.',
    'A boy who grew up among the monsters on the Veldt. He likes dried meat and shiny things.',
    'Nobody knows who is under all that cloth. Gogo does as others do.',
    'A yeti who carves bones. He listens to Mog and to nobody else.',
];

const other = (
    id: string,
    title: string,
    summary: string,
    revealWhen: Condition,
    icon?: string,
): ReferenceEntry => ({ ...entry(id, title, summary, revealWhen), ...(icon ? { icon } : {}) });

const KEFKA = 330;
/* a thing in the shops is called Shadow Edge, and the app keeps back whatever has the name of somebody not met yet in it */
const TITLES: ReadonlyMap<string, string> = new Map([['Shadow', 'Shadow the Mercenary']]);
/** The enemies a page of this manual shows, by the cartridge's numbers. */
export const DRAWN_FOES: readonly number[] = [KEFKA];
const FACE_OF = { banon: 14, leo: 15 } as const;
const faceOf = (who: number): string | undefined => {
    const face = EVERYBODY.get(who)?.face;
    return face === undefined ? undefined : facePictureId(face);
};

const PEOPLE_PAGE: ReferenceSection = {
    id: 'people',
    title: 'Who Is Who',
    defaultOpen: false,
    entries: [
        ...PEOPLE.map((name, who) =>
            other(
                `who-${name.toLowerCase()}`,
                TITLES.get(name) ?? name,
                WHO[who] ?? '',
                /* she is there from the start, and the game marks nobody as joined before this */
                who === 0 ? { any: [everJoined(who), after('ice')] } : everJoined(who),
                faceOf(who),
            ),
        ),
        other(
            'who-kefka',
            'Kefka',
            'He does the Empire’s worst work, and laughs while he does it.',
            after('castle-talk'),
            bossPictureId(KEFKA),
        ),
        other(
            'who-banon',
            'Banon',
            'He leads the Returners, and would risk himself before anybody else.',
            after('answer'),
            faceOf(FACE_OF.banon),
        ),
        other(
            'who-leo',
            'General Leo',
            'The best of the Empire’s generals. He fights fairly, and his soldiers love him.',
            after('east-camp'),
            faceOf(FACE_OF.leo),
        ),
        other(
            'who-cid',
            'Cid',
            'He found out for the Empire how magic is taken from espers. He raised Celes, and is sorry for the rest.',
            after('lab'),
        ),
        other(
            'who-gestahl',
            'Emperor Gestahl',
            'The Empire is his. He found the way into the espers’ land long ago, and wants all of their magic.',
            after('return'),
        ),
    ],
};

export const MANUAL_PAGES: readonly ReferenceSection[] = [
    BACKSTORY,
    SO_FAR,
    PEOPLE_PAGE,
    CONTROLS,
    HOW_TO_PLAY,
    ...SKILLS,
    BLITZ,
];

/** `fights` is the page of the story's fights, which the guide makes from its steps. */
export const manualWith = (fights: string): Manual => ({
    sections: [
        { id: 'story', title: 'Story', kind: 'story', ref: BACKSTORY.id, soFar: SO_FAR.id },
        { id: 'who', title: 'Who is who', kind: 'people', ref: PEOPLE_PAGE.id },
        { id: 'buttons', title: 'Controls', kind: 'controls', ref: CONTROLS.id },
        ON_SCREEN,
        { id: 'play', title: 'How to play', kind: 'people', ref: HOW_TO_PLAY.id },
        { id: 'skills', title: 'What each can do', kind: 'people', ref: 'skills' },
        {
            id: 'blitz',
            title: BLITZ.title,
            kind: 'moves',
            ref: BLITZ.id,
            revealWhen: everJoined(SABIN),
        },
        { id: 'fights', title: 'The story’s fights', kind: 'people', ref: fights },
        { id: 'foes', title: 'Enemies', kind: 'bestiary', ref: FOES_REFERENCE.id },
    ],
});
