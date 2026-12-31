import { readFileSync } from 'node:fs';
import { GameManifestSchema } from '@mabelguide/sdk';
import { expect, it } from 'vitest';
import { GAME_ID } from './game-id.js';
import { MENUS, WORLD_IDS } from './places.js';

/* without this file the app has no map of a game to show, however many were built. A room's name
 * comes with its map, from the player's cartridge */
it('FFVI-01, FFVI-06: names both worlds alike for the app, and no room', () => {
    const file = new URL(`../registry/games/${GAME_ID}/manifest.json`, import.meta.url);
    const { gameId, locations } = GameManifestSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(gameId).toBe(GAME_ID);
    const names = Object.fromEntries(Object.entries(locations).map(([id, l]) => [id, l.name]));
    const worlds = Object.fromEntries(WORLD_IDS.map(id => [id, 'World Map']));
    expect(names).toEqual({ ...worlds, [MENUS]: 'Menus' });
});
