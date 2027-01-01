import fs from 'node:fs';
import path from 'node:path';
import {
    createEvaluationContext,
    evaluate,
    type Condition,
    type GameState,
    type MapLandmark,
} from '@mabelguide/sdk';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { fileOf } from './cartridge.fixtures.js';
import { linkToThePastExtractor } from './extractor.js';
import { PALACES } from './palaces.js';
import { BOSSES, metBoss } from './bosses.js';
import { roomSeen } from './room-flags.js';
import { spotOf } from './spots.js';
import { SWORD_DRAWN, WITCH_HAS_MUSHROOM, WIZARD_BEATEN } from './story.js';
import { pack } from './pack.js';
import { FakeGame } from './running.fixtures.js';

/*
 * A whole game somebody recorded, one work RAM at the end of each chapter, against the dungeons as
 * they are built from the cartridge (.env.local.example).
 */

const ROM = process.env.ALTTP_ROM;
const SNAPSHOTS = process.env.ALTTP_SNAPSHOTS;
/* every dungeon is loaded and drawn: no time budget is under test */
const DUNGEONS_MS = 300_000;
/** the game's own count of the keys left in each dungeon, by its number halved */
const KEYS_LEFT = 0xf37c;
/* The run is the 13-chapter playthrough that comes with snesrev/zelda3. In chapter 10 its player used
 * that program's debugging command to give himself a key. The count is written here because the
 * snapshots hold no trace of it: only the recording's own log has the write, and a count worked out
 * from the difference would make this test agree with anything. */
const GIVEN = { id: 'dungeon-10', from: '10.ram', keys: 1 };
const IN_PLAY = 0x09;

const isKey = (p: MapLandmark) => p.label === 'Small key' || p.holds === 'Holds a small key.';

describe.runIf(ROM && SNAPSHOTS)('a recorded game', () => {
    const folder = SNAPSHOTS ?? '';
    const games = (folder ? fs.readdirSync(folder) : [])
        .filter(name => name.endsWith('.ram'))
        .map(name => {
            const game = new FakeGame();
            game.ram.set(fs.readFileSync(path.join(folder, name)));
            game.ram[0x10] = IN_PLAY;
            return { name, game, state: need(game.state(), `nothing read of ${name}`) };
        });
    const isMet = (condition: Condition | undefined, state: GameState) =>
        evaluate(
            need(condition, 'no condition'),
            state,
            createEvaluationContext(pack.catalogue, state),
        ) === 'met';

    it(
        'ALTTP-36, ALTTP-37, ALTTP-38: keys taken less doors opened is the game’s own count',
        () => {
            const input = [fileOf(fs.readFileSync(need(ROM, 'no cartridge')))];
            let compared = 0;
            for (const { id, number } of PALACES) {
                const place = linkToThePastExtractor()
                    .buildAsset(id, input)
                    .find(o => o.kind === 'location');
                const layers = place?.location.map?.layers ?? [];
                const pins = [...new Map(layers.flatMap(l => l.landmarks).map(p => [p.id, p]))];
                for (const { name, game, state } of games) {
                    const count = (is: (pin: MapLandmark) => boolean) =>
                        pins.filter(([, p]) => is(p) && isMet(p.collectedBy, state)).length;
                    const given = id === GIVEN.id && name >= GIVEN.from ? GIVEN.keys : 0;
                    const left = count(isKey) + given - count(p => p.label === 'Locked door');
                    expect(left, `${id} in ${name}`).toBe(game.ram[KEYS_LEFT + number / 2]);
                    compared++;
                }
            }
            expect(compared).toBeGreaterThan(100);
        },
        DUNGEONS_MS,
    );

    it('ALTTP-70: the heart pieces found, less four for each heart made, is the game’s own count', () => {
        expect(games.length).toBeGreaterThan(10);
        const found = games.map(({ name, game, state }) => {
            const count = state.counters?.heartPiecesFound ?? -1;
            expect(count % 4, name).toBe(game.ram[0xf36b]);
            return count;
        });
        /* it only grows, and the game was played to its last piece */
        expect([...found].sort((a, b) => a - b)).toEqual(found);
        expect(found.at(-1)).toBe(24);
    });

    /* the chapter's end from which the recorded save has each, by what else it has: the rupees given, the powder
     * made, the thief beaten, the swords and the wizard */
    it('ALTTP-39, ALTTP-50, ALTTP-74, ALTTP-75: the save’s words for gifts, the witch, the sword and the fights are the game’s own', () => {
        const from = (condition: Condition | undefined) =>
            games.filter(({ state }) => isMet(condition, state)).map(({ name }) => name)[0];
        const first = (offset: number, least: number) =>
            games.find(({ game }) => (game.ram[0xf000 + offset] ?? 0) >= least)?.name;
        const thief = BOSSES.find(b => b.room === 0xac);
        const isWon = (bit: number) => games.find(({ game }) => ((game.ram[0xf37a] ?? 0) & bit) !== 0)?.name;
        expect(from(WITCH_HAS_MUSHROOM)).toBe(first(0x344, 2));
        expect(from(SWORD_DRAWN)).toBe(first(0x359, 2));
        expect(from(thief && metBoss(thief))).toBe(isWon(0x20));
        expect(from(thief?.shownWhen)).toBe(isWon(0x20));
        /* no recorded save has him in the thief's room before the fight: that its bit is unset there is from the
         * game's code alone, where only the fight's beginning sets it */
        const isEmpty = (state: GameState) => isMet(roomSeen(0xac), state) && !isMet(thief?.shownWhen, state);
        expect(games.filter(({ state }) => isEmpty(state))).toEqual([]);
        expect(from(WIZARD_BEATEN)).toBe(first(0x3c5, 3));
        expect(from(spotOf('giver-light').over)).toBe('03.ram');
        expect(from(spotOf('giver-dark').over)).toBe('07.ram');
        /* the cane past the spikes was fetched with the first glove */
        const glove = games.find(({ game }) => game.ram[0xf351] === 1)?.game.ram[0xf354];
        expect(glove).toBe(1);
    });
});
