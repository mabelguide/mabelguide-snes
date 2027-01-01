import type { AssetOutput } from '@mabelguide/sdk';
import type { Cartridge } from '../console/rom.js';
import { foeKey, personKey, pictureId } from './actor-keys.js';
import { FOE_SPRITES } from './around.js';
import { TOLD_FOES } from './foe-places.js';
import { PEOPLE_SPRITES } from './people.js';
import { spritePicture } from './sprites.js';

/* The game's own drawings of the enemies and the people, from the player's cartridge, for their cards. */

const pictureOf = (rom: Cartridge, key: string, sprite: number): AssetOutput[] => {
    const picture = spritePicture(rom, sprite);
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
    [...TOLD_FOES].flatMap(foe => pictureOf(rom, foeKey(foe), FOE_SPRITES + foe));
export const peoplePictures = (rom: Cartridge): AssetOutput[] =>
    PEOPLE_SPRITES.flatMap(sprite => pictureOf(rom, personKey(sprite), sprite));
