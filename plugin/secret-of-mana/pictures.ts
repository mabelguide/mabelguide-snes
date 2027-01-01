import type { AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { foeKey, personKey, pictureId } from './actor-keys.js';
import { FOUGHT } from './boss-fights.js';
import { TOLD_FOES } from './foe-places.js';
import { need } from '../console/need.js';
import { CAST_KINDS } from './cast.js';
import { KEPT_LOOKS } from './kept-pictures.js';
import { LOOK_KINDS, lookId } from './looks.js';
import { PEOPLE_KINDS } from './people.js';
import { spritePicture } from './sprites.js';

/* The game's own drawings of the enemies and the people, from the player's cartridge, for their cards. */

const pictureOf = (rom: Cartridge, key: string, kind: number): AssetOutput[] => {
    const picture = spritePicture(rom, kind);
    return picture === null
        ? []
        : [
              {
                  kind: 'image',
                  id: pictureId(key),
                  purpose: 'actor',
                  encoding: { format: 'webp', lossless: true },
                  ...picture,
              },
          ];
};

export const foePictures = (rom: Cartridge): AssetOutput[] =>
    [...TOLD_FOES.keys(), ...FOUGHT.keys()].flatMap(kind => pictureOf(rom, foeKey(kind), kind));
export const peoplePictures = (rom: Cartridge): AssetOutput[] =>
    PEOPLE_KINDS.flatMap(kind => pictureOf(rom, personKey(kind), kind));

/** Those that stand for a step, a page or somebody in Ref, each once. */
export const lookPictures = (rom: Cartridge): AssetOutput[] =>
    [...new Set([...LOOK_KINDS, ...CAST_KINDS, ...KEPT_LOOKS])].map(kind => ({
        kind: 'image',
        id: lookId(kind),
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...need(spritePicture(rom, kind), `kind ${kind} has no drawing`),
    }));
