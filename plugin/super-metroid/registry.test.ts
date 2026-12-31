import { readFileSync } from 'node:fs';
import { GameManifestSchema } from '@mabelguide/sdk';
import { expect, it } from 'vitest';
import { GAME_ID } from './game-id.js';
import { PLACES } from './places.js';

/* without this file the app has no map of a game to show, however many were built */
it('SMETROID-01: names every place for the app, before and after its map is built', () => {
    const file = new URL(`../registry/games/${GAME_ID}/manifest.json`, import.meta.url);
    const { gameId, locations } = GameManifestSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(gameId).toBe(GAME_ID);
    const names = Object.fromEntries(Object.entries(locations).map(([id, l]) => [id, l.name]));
    expect(names).toEqual(Object.fromEntries(PLACES.map(({ id, name }) => [id, name])));
});
