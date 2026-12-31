import { readFileSync } from 'node:fs';
import { GameManifestSchema } from '@mabelguide/sdk';
import { expect, it } from 'vitest';
import { GAME_ID } from './game-id.js';
import { MENUS } from './places.js';

/* without this file the app has no map of a game to show, however many were built. A place's name
 * comes with its map, from the player's cartridge */
it('MANA-01: the game is known to the app, and no place of it by name', () => {
    const file = new URL(`../registry/games/${GAME_ID}/manifest.json`, import.meta.url);
    const { gameId, locations } = GameManifestSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(gameId).toBe(GAME_ID);
    expect(Object.entries(locations).map(([id, { name }]) => [id, name])).toEqual([
        [MENUS, 'Menus'],
    ]);
});
