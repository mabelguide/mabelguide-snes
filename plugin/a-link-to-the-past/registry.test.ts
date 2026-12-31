import { readFileSync } from 'node:fs';
import { GameManifestSchema } from '@mabelguide/sdk';
import { expect, it } from 'vitest';
import { PALACES } from './palaces.js';
import { WORLDS } from './places.js';
import { GAME_ID } from './game-id.js';

/* without this file the app has no map of a game to show, however many were built */
it('ALTTP-01, ALTTP-30: names every place for the app, before and after its map is built', () => {
    const file = new URL(`../registry/games/${GAME_ID}/manifest.json`, import.meta.url);
    const { gameId, locations } = GameManifestSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(gameId).toBe(GAME_ID);
    const names = Object.fromEntries(Object.entries(locations).map(([id, l]) => [id, l.name]));
    const places = [...WORLDS, ...PALACES].map(({ id, name }) => [id, name]);
    expect(names).toEqual(Object.fromEntries(places));
});
