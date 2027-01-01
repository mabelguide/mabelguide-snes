import type { AssetOutput } from '@mabelguide/sdk';
import { blankPicture, channelOf, TILE_PX, type Picture } from '../console/tiles.js';
import type { Cartridge } from '../console/rom.js';
import { ROM } from './addresses.js';
import { GIRL, SPELLS } from './names.js';
import { ARMOR, armorId, goodId, GOODS, weaponId, WEAPON_FORMS } from './things.js';

/* The small picture the game's ring has of each thing, weapon and spell, from the player's cartridge. */

const ACROSS = 2;
const PLANES = 3;
const TILE_BYTES = TILE_PX * PLANES;
const PICTURE_BYTES = ACROSS * ACROSS * TILE_BYTES;
const COLOURS = 5;
const CLEAR = 7;
const RGBA = 4;

/* in the game's own list: the spells by spirit, the Sprite's three before the Girl's, then the weapons, and the
 * pieces and things by their numbers */
const A_SPIRIT = 6;
const SHADE = 6;
const SPELLS_IN_ALL = 42;
const SPELL_PICTURE = 0x7f;
const WEAPONS_FROM = 50;
const ARMOR_FROM = 122;
const GOODS_FROM = 185;

/** Each item's place in that list. */
export const RING_PLACES: ReadonlyMap<string, number> = new Map([
    ...SPELLS.map(({ id, who, index }, i) => {
        const nth = SPELLS.slice(0, i).filter(s => s.who === who && s.index === index).length;
        /* the last two spirits have three spells each, and share what would be one's six */
        const from = index > SHADE ? SHADE * A_SPIRIT : index * A_SPIRIT;
        return [id, from + (who === GIRL ? A_SPIRIT / 2 : 0) + nth] as const;
    }),
    ...WEAPON_FORMS.map(({ number }) => [weaponId(number), WEAPONS_FROM + number] as const),
    ...[...ARMOR.keys()].map(piece => [armorId(piece), ARMOR_FROM + piece] as const),
    ...GOODS.map((_, good) => [goodId(good), GOODS_FROM + good] as const),
]);

export function ringPicture(rom: Cartridge, place: number): Picture {
    const entry = ROM.ringPictures + place * 2;
    const number = rom.byte(entry) & (place < SPELLS_IN_ALL ? SPELL_PICTURE : 0xff);
    const colours = ROM.ringColours + rom.byte(entry + 1) * COLOURS * 2;
    const tiles = ROM.ringTiles + number * PICTURE_BYTES;
    const picture = blankPicture(ACROSS * TILE_PX, ACROSS * TILE_PX);
    for (let i = 0; i < picture.width * picture.height; i++) {
        const [x, y] = [i % picture.width, Math.floor(i / picture.width)];
        const tile = Math.floor(y / TILE_PX) * ACROSS + Math.floor(x / TILE_PX);
        const row = tiles + tile * TILE_BYTES + (y % TILE_PX) * PLANES;
        const bit = TILE_PX - 1 - (x % TILE_PX);
        const dot = [0, 1, 2].reduce(
            (all, plane) => all | (((rom.byte(row + plane) >> bit) & 1) << plane),
            0,
        );
        if (dot === CLEAR || dot === 0 || dot > COLOURS) continue;
        const colour = rom.word(colours + (dot - 1) * 2);
        picture.pixels.set([0, 1, 2].map(c => channelOf(colour, c)).concat(255), i * RGBA);
    }
    return picture;
}

export const itemPictures = (rom: Cartridge): AssetOutput[] =>
    [...RING_PLACES].map(([id, place]) => ({
        kind: 'image',
        id,
        purpose: 'icon',
        encoding: { format: 'webp', lossless: true },
        ...ringPicture(rom, place),
    }));
