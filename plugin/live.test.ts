import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
    catalogueFlagRefs,
    checkCatalogue,
    progressCountProblems,
    spoilerProblems,
} from '@mabelguide/sdk';
import { buildPlugin } from '@mabelguide/sdk/build';
import { inspectPlugin, loadQuickJs, readPluginManifest } from '@mabelguide/sdk/host';
import { expect, it } from 'vitest';
import { FakeGame } from './a-link-to-the-past/running.fixtures.js';
import { FakeGame as FakeEarthbound } from './earthbound/running.fixtures.js';
import { TOLD_NAMES as EARTHBOUND_NAMES } from './earthbound/story.fixtures.js';
import { FakeGame as FakeFantasy } from './final-fantasy-vi/running.fixtures.js';
import { TOLD_NAMES as FANTASY_NAMES } from './final-fantasy-vi/story.fixtures.js';
import { FakeGame as FakeMarioRpg } from './super-mario-rpg/running.fixtures.js';
import { TOLD_NAMES as MARIO_RPG_NAMES } from './super-mario-rpg/story.fixtures.js';
import { FakeGame as FakeMana } from './secret-of-mana/running.fixtures.js';
import { TOLD_NAMES as MANA_NAMES } from './secret-of-mana/story.fixtures.js';
import { FakeGame as FakeMetroid } from './super-metroid/running.fixtures.js';

/** Names a page may say though the pack gates a thing of that name, by game. */
const TOLD_NAMES: Record<string, readonly string[]> = {
    /* said by a question that waits for the fight's own room, which comes later than either page */
    'a-link-to-the-past': ['Agahnim', 'The thief'],
    /* the Power Bombs are a thing of their own: their count doesn't tell of the Bombs */
    'super-metroid': ['Bombs'],
    'final-fantasy-vi': FANTASY_NAMES,
    earthbound: EARTHBOUND_NAMES,
    'super-mario-rpg': MARIO_RPG_NAMES,
    'secret-of-mana': MANA_NAMES,
};

/*
 * Building the bundle and loading it in QuickJS took 4.1-4.4 s for mabelguide-n64 at a load average
 * of 30-50, and ran past vitest's 5 s default twice at about 27 (2026-12-06): this test gets room
 * for its own work, not a raised global default. With six games here it took 29 s at a load of 17 (2027-01-01). It is
 * no budget: how long a plugin may take to open is held by the core.
 */
const BUILD_AND_SANDBOX_TIMEOUT_MS = 120_000;
/*
 * A clock that never moves: this test isn't about the sandbox's time budgets, and on the real
 * clock a first poll slow on a loaded machine was cut off as over its 250 ms budget (2026-12-18).
 * The core holds each budget with its own test. Your guest here must end by itself.
 */
const stillClock = (): number => 0;

/* The plugin as the core runs it: built, checked and loaded in the core's own sandbox. */
it(
    'reads the game in the sandbox, and ALTTP-23: without the half that draws',
    async () => {
        const out = fs.mkdtempSync(path.join(os.tmpdir(), 'snes-'));
        await buildPlugin({
            srcDir: path.resolve(__dirname),
            outDir: out,
            testedWith: ['test'],
        });
        /* the interpreter's own refusal, in the half that draws and not in the running one */
        const says = (file: string) =>
            fs.readFileSync(path.join(out, file), 'utf8').includes('a loading routine ran');
        expect([says('assets.js'), says('live.js')]).toEqual([true, false]);
        const read = readPluginManifest(out);
        if ('problem' in read) throw new Error(read.problem);
        const plugin = inspectPlugin(await loadQuickJs(), out, read.manifest, {
            coreVersion: 'test',
            log: () => {},
            now: stillClock,
        });
        if (typeof plugin === 'string') throw new Error(plugin);
        const game = new FakeGame({ save: { 0x35c: 2, 0x37a: 1 } });
        const state = plugin.live.sources[0]?.createSession(game.memory)?.poll();
        expect(state?.counters).toMatchObject({ hearts: 2.5, heartsMax: 3, crystals: 1 });
        /* a condition on a flag the decoder never sends reads "not tracked" for good, and nothing
         * else reports it: in play, with every read working, the state carries every one. Name here
         * the flags sent only elsewhere (one map's own), each with its test */
        const played = plugin.live.packs.find(p => p.id === plugin.live.sources[0]?.gameId);
        if (!state || !played) throw new Error('no state, or no pack for the source');
        const { flags, flagSets = {} } = state;
        expect([...catalogueFlagRefs(played.catalogue)].filter(f => !(f in flags))).toEqual([]);
        expect(played.catalogue.flagSets.filter(s => !(s in flagSets))).toEqual([]);

        const metroid = plugin.live.sources.find(s => s.gameId === 'super-metroid');
        const metroidPack = plugin.live.packs.find(p => p.id === 'super-metroid');
        const seen = metroid?.createSession(new FakeMetroid().memory)?.poll();
        if (!seen || !metroidPack) throw new Error('no state, or no pack, for Super Metroid');
        expect(seen).toMatchObject({ locationId: 'crateria', counters: { energy: 99 } });
        const refs = [...catalogueFlagRefs(metroidPack.catalogue)];
        expect(refs.filter(f => !(f in seen.flags))).toEqual([]);
        expect(metroidPack.catalogue.flagSets.filter(s => !(s in (seen.flagSets ?? {})))).toEqual(
            [],
        );

        const fantasy = plugin.live.sources.find(s => s.gameId === 'final-fantasy-vi');
        const fantasyPack = plugin.live.packs.find(p => p.id === 'final-fantasy-vi');
        const town = new FakeFantasy();
        const reading = fantasy?.createSession(town.memory);
        /* a place counts once the game's clock has moved in it */
        reading?.poll();
        town.tick();
        const there = reading?.poll();
        if (!there || !fantasyPack) throw new Error('no state, or no pack, for Final Fantasy VI');
        expect(there.locationId).toMatch(/^map-/);
        const asked = [...catalogueFlagRefs(fantasyPack.catalogue)];
        expect(asked.filter(f => !(f in there.flags))).toEqual([]);
        expect(fantasyPack.catalogue.flagSets.filter(s => !(s in (there.flagSets ?? {})))).toEqual(
            [],
        );
        const earthbound = plugin.live.sources.find(s => s.gameId === 'earthbound');
        const earthboundPack = plugin.live.packs.find(p => p.id === 'earthbound');
        const onett = new FakeEarthbound();
        const walk = earthbound?.createSession(onett.memory);
        /* a place counts once nothing has changed for most of a second */
        walk?.poll();
        onett.tick(60);
        const all = walk?.poll();
        if (!all || !earthboundPack) throw new Error('no state, or no pack, for EarthBound');
        const told = [...catalogueFlagRefs(earthboundPack.catalogue)];
        expect(told.filter(f => !(f in all.flags))).toEqual([]);
        expect(earthboundPack.catalogue.flagSets.filter(s => !(s in (all.flagSets ?? {})))).toEqual(
            [],
        );
        const mana = plugin.live.sources.find(s => s.gameId === 'secret-of-mana');
        const manaPack = plugin.live.packs.find(p => p.id === 'secret-of-mana');
        const stream = mana?.createSession(new FakeMana().memory)?.poll();
        if (!stream || !manaPack) throw new Error('no state, or no pack, for Secret of Mana');
        expect(stream).toMatchObject({ locationId: 'below-the-falls', counters: { hero1_hp: 40 } });
        const named = [...catalogueFlagRefs(manaPack.catalogue)];
        expect(named.filter(f => !(f in stream.flags))).toEqual([]);
        expect(manaPack.catalogue.flagSets.filter(s => !(s in (stream.flagSets ?? {})))).toEqual(
            [],
        );
        const marioRpg = plugin.live.sources.find(s => s.gameId === 'super-mario-rpg');
        const marioRpgPack = plugin.live.packs.find(p => p.id === 'super-mario-rpg');
        const pad = new FakeMarioRpg();
        const standing = marioRpg?.createSession(pad.memory)?.poll();
        if (!standing || !marioRpgPack) throw new Error('no state, or no pack, for Super Mario RPG');
        const wants = [...catalogueFlagRefs(marioRpgPack.catalogue)];
        expect(wants.filter(f => !(f in standing.flags))).toEqual([]);
        expect(marioRpgPack.catalogue.flagSets.filter(s => !(s in (standing.flagSets ?? {})))).toEqual([]);
        /* a pack that lists things but never sends what is held reads "isn't reporting its items" for good */
        expect(stream.inventory).toBeDefined();
        /* the pack contract: every condition, slot and counter names something the catalogue has */
        for (const pack of plugin.live.packs) expect(checkCatalogue(pack.catalogue)).toEqual([]);
        /* always-drawn text (a chip, a title) names nothing the pack gates with revealWhen: the
         * core's spoiler level would hold the gated thing back and the text would give it away */
        for (const pack of plugin.live.packs) {
            const allowedNames = TOLD_NAMES[pack.id] ?? [];
            expect(spoilerProblems(pack.catalogue, { allowedNames })).toEqual([]);
        }
        /* design rule 12: a count toward a whole opens the checklist of what's left */
        for (const pack of plugin.live.packs)
            expect(progressCountProblems(pack.catalogue)).toEqual([]);
    },
    BUILD_AND_SANDBOX_TIMEOUT_MS,
);
