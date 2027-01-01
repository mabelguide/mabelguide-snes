import { describe, expect, it } from 'vitest';
import { Cartridge, hirom } from '../console/rom.js';
import { tipFor } from './foe-tips.js';

const AT = 0xc00100;
const ICE = 0x10;
const THUNDER = 0x20;
const FIRE = 0x40;
const JUMP = 0x80;

interface Made {
    readonly hp?: number;
    readonly defense?: number;
    readonly magicDefense?: number;
    readonly nothing?: number;
    readonly weak?: number;
}
function tipOf({ hp = 20, defense = 10, magicDefense = 10, nothing = 0, weak = 0 }: Made): string | undefined {
    const rom = new Uint8Array(0x10000);
    rom.set([hp, 0, 9, 99, defense, 88, magicDefense, 0, 0, 0, 0, 0, nothing, weak], AT - 0xc00000);
    return tipFor(new Cartridge(rom, hirom), AT);
}

describe('how to beat an enemy', () => {
    it.each<[string, Made, string | undefined]>([
        ['one thing it is weak to', { weak: FIRE }, 'Fire hurts it twice as much.'],
        ['jumps alone', { weak: JUMP }, 'Jumps hurt it twice as much.'],
        ['several', { weak: ICE | THUNDER | FIRE }, 'Ice, thunder or fire hurts it twice as much.'],
        ['several with jumps', { weak: FIRE | JUMP }, 'Fire or jumps hurt it twice as much.'],
        ['what does nothing', { nothing: ICE }, 'Leave off ice: it does nothing.'],
        ['several that do nothing', { nothing: ICE | JUMP }, 'Leave off ice and jumps: they do nothing.'],
        [
            'both',
            { weak: FIRE, nothing: JUMP },
            'Fire hurts it twice as much. Leave off jumps: they do nothing.',
        ],
        /* what does nothing wins over what it is weak to */
        ['both of one thing', { weak: FIRE, nothing: FIRE }, 'Leave off fire: it does nothing.'],
        ['far more defense', { defense: 25 }, 'It is hard against blows and soft against special moves.'],
        ['far more magic defense', { magicDefense: 25 }, 'It is hard against special moves and soft against blows.'],
        ['a little more', { defense: 24 }, undefined],
        [
            'more defense, and no element hurts it',
            { defense: 25, nothing: 0xf0 },
            'Leave off ice, thunder, fire and jumps: they do nothing.',
        ],
        ['no HP', { hp: 0, weak: FIRE }, 'Blows do nothing to it. Use special moves.'],
    ])('SMRPG-32: %s', (_, made, tip) => {
        expect(tipOf(made)).toBe(tip);
    });
});
