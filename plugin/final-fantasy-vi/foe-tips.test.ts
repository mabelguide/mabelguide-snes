import { expect, it } from 'vitest';
import { tipFor } from './foe-tips.js';
import { ROM } from './addresses.js';
import { SPELL_NAMES } from './names.js';
import { Rom } from './rom.js';

const BYTES = 3 * 1024 * 1024;
const FOE_AT = ROM.foes;
const STOP = 0x10;
const SLEEP = 0x80;

/** One enemy's record, and the two spells that hold one back, on a cartridge with nothing else. */
function tipOf(record: Readonly<Record<number, readonly number[]>>): string | undefined {
    const file = new Uint8Array(BYTES);
    const put = (at: number, bytes: readonly number[]): void => file.set(bytes, at - 0xc00000);
    put(ROM.spells + SPELL_NAMES.indexOf('Stop') * 14 + 10, [0, 0, STOP]);
    put(ROM.spells + SPELL_NAMES.indexOf('Sleep') * 14 + 10, [0, SLEEP, 0]);
    for (const [offset, bytes] of Object.entries(record)) put(FOE_AT + Number(offset), bytes);
    return tipFor(new Rom(file), FOE_AT);
}
const [NATURE, BLOCKS, ABSORBS, IMMUNE, WEAK] = [18, 20, 23, 24, 25];
const ALL_BLOCKED = [0xff, 0xff, 0xff];

it.each<[string, Parameters<typeof tipOf>[0], string | undefined]>([
    ['two weak spots', { [WEAK]: [0b101], [BLOCKS]: ALL_BLOCKED }, 'Fire or Bolt hurts it most.'],
    ['one it takes in too is none', { [WEAK]: [3], [ABSORBS]: [1], [BLOCKS]: ALL_BLOCKED }, 'Ice hurts it most. Leave off Fire: that heals it.'],
    ['nor one that does nothing', { [WEAK]: [3], [IMMUNE]: [2], [BLOCKS]: ALL_BLOCKED }, 'Fire hurts it most.'],
    ['undead', { [NATURE]: [0x80] }, 'It is undead: what heals you hurts it.'],
    ['living on MP', { [NATURE]: [0x01] }, 'Take all its MP with Rasp and it falls.'],
    ['held back', { [WEAK]: [1] }, 'Fire hurts it most. Stop holds it back.'],
    ['the next best', { [BLOCKS]: [0, 0, STOP] }, 'Sleep holds it back.'],
    ['nothing at all', { [BLOCKS]: ALL_BLOCKED }, undefined],
    ['only what heals it', { [BLOCKS]: ALL_BLOCKED, [ABSORBS]: [1] }, undefined],
])('FFVI-71: an enemy’s advice is from its own record: %s', (_, record, tip) => {
    expect(tipOf(record)).toBe(tip);
});
