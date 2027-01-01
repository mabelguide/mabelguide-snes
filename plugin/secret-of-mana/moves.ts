import type { ReferenceEntry, ReferenceSection } from '@mabelguide/sdk';
import { need } from '../console/need.js';
import { HEROES, SPELLS, WEAPONS } from './names.js';
import { kindKnown } from './held.js';
import { SPELL_WORDS } from './spell-words.js';
import { FORMS_A_KIND, weaponId } from './things.js';

/* What the three can do: a charged blow with each kind of weapon, and every spell. Each is told of once they have it. */

const HOW = ['Hold B,', 'wait for the gauge,', 'then let go'];
/* by the kind's place in the game's own order: what else it does, where it does something */
const ALSO: ReadonlyMap<number, string> = new Map([
    [1, 'It also cuts the bushes in your way.'],
    [2, 'It also breaks the boulders in your way.'],
    [4, 'It also takes you over a gap where a post stands.'],
    [5, 'It strikes from afar.'],
    [6, 'It strikes from afar.'],
    [7, 'It strikes from afar.'],
]);

const charged = (name: string, kind: number): ReferenceEntry => ({
    id: `blow-${kind}`,
    title: `Charged ${name}`,
    icon: weaponId(kind * FORMS_A_KIND),
    ...(ALSO.has(kind) ? { summary: ALSO.get(kind) } : {}),
    sequence: [...HOW],
    revealWhen: kindKnown(kind),
});

const spell = (
    { id, label, spirit, who }: (typeof SPELLS)[number],
    place: number,
): ReferenceEntry => {
    const [, mp, does] = need(SPELL_WORDS[place], `nothing says what ${label} does`);
    const caster = need(HEROES[who - 1], 'nobody casts it');
    return {
        id: `cast-${id}`,
        title: label,
        icon: id,
        badge: `${mp} MP`,
        summary: does,
        sequence: [`In the ${caster}’s ring,`, `under ${spirit}`],
        revealWhen: { has: id },
    };
};

export const BLOWS: ReferenceSection = {
    id: 'blows',
    title: 'Charged Blows',
    defaultOpen: false,
    entries: WEAPONS.map(charged),
};
export const MAGIC: ReferenceSection = {
    id: 'magic',
    title: 'Magic',
    defaultOpen: false,
    entries: SPELLS.map(spell),
};
