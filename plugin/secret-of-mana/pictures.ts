import type { AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { foeKey, personKey, pictureId } from './actor-keys.js';
import { TOLD_FOES } from './foe-places.js';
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
    [...TOLD_FOES.keys()].flatMap(kind => pictureOf(rom, foeKey(kind), kind));
export const peoplePictures = (rom: Cartridge): AssetOutput[] =>
    PEOPLE_KINDS.flatMap(kind => pictureOf(rom, personKey(kind), kind));
