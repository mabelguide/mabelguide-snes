import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isValidAssetOutput } from '@mabelguide/sdk';
import { buildPlugin } from '@mabelguide/sdk/build';
import { AssetSandbox, InputSet, loadQuickJs, readPluginManifest } from '@mabelguide/sdk/host';
import { expect, it } from 'vitest';
import { fakeCartridge, fileOf, PALACE } from './a-link-to-the-past/cartridge.fixtures.js';
import { linkToThePastExtractor } from './a-link-to-the-past/extractor.js';
import { GAME_ID } from './a-link-to-the-past/game-id.js';
import { PALACES } from './a-link-to-the-past/palaces.js';
import { madeUpCartridge as fakeEarthbound } from './earthbound/cartridge.fixtures.js';
import { earthboundExtractor } from './earthbound/extractor.js';
import { GAME_ID as EARTHBOUND } from './earthbound/game-id.js';
import { madeUpCartridge as fakeFantasy, TOWN } from './final-fantasy-vi/cartridge.fixtures.js';
import { finalFantasyViExtractor } from './final-fantasy-vi/extractor.js';
import { GAME_ID as FINAL_FANTASY_VI } from './final-fantasy-vi/game-id.js';
import { madeUpCartridge as fakeMarioRpg } from './super-mario-rpg/cartridge.fixtures.js';
import { superMarioRpgExtractor } from './super-mario-rpg/extractor.js';
import { GAME_ID as SUPER_MARIO_RPG } from './super-mario-rpg/game-id.js';
import { madeUpCartridge as fakeMana } from './secret-of-mana/cartridge.fixtures.js';
import { secretOfManaExtractor } from './secret-of-mana/extractor.js';
import { GAME_ID as SECRET_OF_MANA } from './secret-of-mana/game-id.js';
import { superMetroidExtractor } from './super-metroid/extractor.js';
import { GAME_ID as SUPER_METROID } from './super-metroid/game-id.js';
import { livingCartridge } from './super-metroid/living.fixtures.js';
import { PLACES } from './super-metroid/places.js';

/* a world is 4,096 pixels a side, drawn by an interpreter in an interpreter: room for its work */
const BUILD_AND_SANDBOX_TIMEOUT_MS = 180_000;
/* A clock that never moves: this test isn't about the sandbox's time budgets. */
const stillClock = (): number => 0;

/* The extractor as the core runs it: bundled, in the asset sandbox, reading the file by range. */
it(
    'ALTTP-01, SMETROID-01, FFVI-01, EB-01, SMRPG-01, MANA-01: lists each game’s maps and builds one in the sandbox from the file on disk',
    async () => {
        const out = fs.mkdtempSync(path.join(os.tmpdir(), 'snes-assets-'));
        await buildPlugin({ srcDir: path.resolve(__dirname), outDir: out, testedWith: ['test'] });
        const read = readPluginManifest(out);
        if ('problem' in read) throw new Error(read.problem);
        const assetsFile = read.manifest.assets?.file;
        if (assetsFile === undefined) throw new Error('the build made no assets bundle');

        const gameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'snes-files-'));
        const cartridge = path.join(gameDir, 'game.sfc');
        fs.writeFileSync(cartridge, fakeCartridge());
        const quickJs = await loadQuickJs();
        /* a file is measured once, when it is opened: each cartridge is its own */
        const open = (file: string) => {
            const inputs = new InputSet([file], gameDir);
            const sandbox = new AssetSandbox(quickJs, {
                name: 'snes',
                code: fs.readFileSync(path.join(out, assetsFile), 'utf8'),
                inputs,
                log: () => {},
                now: stillClock,
            });
            const close = () => {
                sandbox.dispose();
                inputs.close();
            };
            return { sandbox, close };
        };
        const { sandbox, close } = open(cartridge);
        try {
            expect(sandbox.games()).toEqual([
                GAME_ID,
                SUPER_METROID,
                FINAL_FANTASY_VI,
                EARTHBOUND,
                SUPER_MARIO_RPG,
                SECRET_OF_MANA,
            ]);
            expect(sandbox.list(GAME_ID, 'folder').assets.map(a => a.id)).toEqual([
                'item-pictures',
                'enemies',
                'on-screen',
                'light-world',
                'dark-world',
                ...PALACES.map(p => p.id),
            ]);
            const kindsOf = (id: string) => sandbox.build(GAME_ID, id).outputs.map(o => o.kind);
            expect(kindsOf('light-world')).toEqual(['floorplan', 'location', 'image']);
            expect(kindsOf(PALACE.id)).toContain('floorplan');
        } finally {
            close();
        }

        const metroid = path.join(gameDir, 'metroid.sfc');
        fs.writeFileSync(metroid, livingCartridge().bytes);
        const other = open(metroid);
        try {
            const { assets } = other.sandbox.list(SUPER_METROID, 'folder');
            expect(assets.map(a => a.id)).toEqual(['item-pictures', 'title', 'lists', 'enemies', 'on-screen', ...PLACES.map(p => p.id)]);
            const enemies = other.sandbox.build(SUPER_METROID, 'enemies').outputs;
            expect(enemies.map(o => o.kind)).toEqual(['image', 'image', 'notes']);
            const { outputs } = other.sandbox.build(SUPER_METROID, 'crateria');
            expect(outputs.map(o => o.kind).sort()).toEqual([
                'floorplan',
                'image',
                'location',
                'mesh',
            ]);
        } finally {
            other.close();
        }

        const fantasy = path.join(gameDir, 'fantasy.sfc');
        fs.writeFileSync(fantasy, fakeFantasy());
        const last = open(fantasy);
        try {
            const { assets } = last.sandbox.list(FINAL_FANTASY_VI, 'folder');
            expect(assets.map(a => a.id)).toEqual(expect.arrayContaining(['world-1', 'world-2']));
            const { outputs } = last.sandbox.build(FINAL_FANTASY_VI, `map-${TOWN}`);
            expect(new Set(outputs.map(o => o.kind))).toContain('floorplan');
        } finally {
            last.close();
        }

        const eagle = path.join(gameDir, 'eagle.sfc');
        fs.writeFileSync(eagle, fakeEarthbound());
        const newest = open(eagle);
        try {
            const { assets } = newest.sandbox.list(EARTHBOUND, 'folder');
            expect(assets.map(a => a.id)).toEqual(['place-8', 'place-81', 'enemies', 'manual', 'steps']);
            const { outputs } = newest.sandbox.build(EARTHBOUND, 'place-8');
            expect(outputs.map(o => o.kind).sort()).toEqual(['floorplan', 'image', 'location']);
        } finally {
            newest.close();
        }

        const star = path.join(gameDir, 'star.sfc');
        fs.writeFileSync(star, fakeMarioRpg());
        const fifth = open(star);
        try {
            const { assets } = fifth.sandbox.list(SUPER_MARIO_RPG, 'folder');
            expect(assets.map(a => a.id)).toEqual(expect.arrayContaining(['enemies', 'marios-pad']));
            const kinds = (id: string) => [
                ...new Set(fifth.sandbox.build(SUPER_MARIO_RPG, id).outputs.map(o => o.kind)),
            ];
            expect(kinds('marios-pad').sort()).toEqual(['floorplan', 'image', 'location']);
            expect(kinds('enemies')).toEqual(['notes']);
            expect(kinds('lists')).toEqual(['notes']);
        } finally {
            fifth.close();
        }

        const mana = path.join(gameDir, 'mana.sfc');
        fs.writeFileSync(mana, fakeMana());
        const flown = open(mana);
        try {
            const { assets } = flown.sandbox.list(SECRET_OF_MANA, 'folder');
            expect(assets.map(a => a.id)).toEqual(
                expect.arrayContaining(['below-the-falls', 'world']),
            );
            const { outputs } = flown.sandbox.build(SECRET_OF_MANA, 'below-the-falls');
            expect(new Set(outputs.map(o => o.kind))).toEqual(
                new Set(['floorplan', 'image', 'location']),
            );
        } finally {
            flown.close();
        }
    },
    BUILD_AND_SANDBOX_TIMEOUT_MS,
);

/* Outside the sandbox, an output straight from buildAsset is held to what the core takes. */
it('makes what the core takes', () => {
    const outputs = ['dark-world', PALACE.id].flatMap(id =>
        linkToThePastExtractor().buildAsset(id, [fileOf(fakeCartridge())]),
    );
    outputs.push(...superMetroidExtractor().buildAsset('crateria', [fileOf(livingCartridge().bytes)]));
    outputs.push(...finalFantasyViExtractor().buildAsset(`map-${TOWN}`, [fileOf(fakeFantasy())]));
    outputs.push(...earthboundExtractor().buildAsset('place-81', [fileOf(fakeEarthbound())]));
    for (const id of ['lists', 'enemies', 'marios-pad'])
        outputs.push(...superMarioRpgExtractor().buildAsset(id, [fileOf(fakeMarioRpg())]));
    outputs.push(...secretOfManaExtractor().buildAsset('world', [fileOf(fakeMana())]));
    expect(outputs.length).toBeGreaterThan(30);
    expect(outputs.every(isValidAssetOutput)).toBe(true);
});
