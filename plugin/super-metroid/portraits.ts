import type { AssetOutput } from '@mabelguide/sdk';
import type { Picture } from '../console/tiles.js';
import { ENEMY } from './addresses.js';
import { composed, drawEnemies, layerOf } from './enemy-pictures.js';
import { portraitId, type Portrait } from './picture-ids.js';
import type { Rom } from './rom.js';
import { beingsIn, type Room } from './rooms.js';
import { SLOTS, Stage } from './stage.js';

/*
 * Pictures of who and what is no enemy: for who is who, and for the steps of the story that give her
 * nothing to draw. From the player's cartridge, as the enemies' are.
 */

/** Those who stand in a room as one whole, by their kind. */
const STANDING: ReadonlyMap<number, Portrait> = new Map([
    [0xeebf, 'hatchling'],
    [0xf0ff, 'chozo'],
    [0xe5bf, 'climber'],
    [0xe5ff, 'runner'],
]);
/* her ship is two, one above the other */
const SHIP = [0xd07f, 0xd0bf] as const;
const SHIP_TURNS = 4;

function drawShip(cartridge: Uint8Array, rom: Rom, rooms: readonly Room[]): Picture | undefined {
    for (const room of rooms)
        for (const state of room.states) {
            const kinds = new Set(beingsIn(rom, state).map(b => b.id));
            if (!SHIP.every(kind => kinds.has(kind))) continue;
            const stage = new Stage(cartridge, rom, room, state);
            for (let turn = 0; turn < SHIP_TURNS; turn++) stage.turn();
            const parts = SHIP.map(kind =>
                Array.from({ length: SLOTS }, (_, slot) => slot).find(
                    slot => stage.word(slot, ENEMY.kind) === kind,
                ),
            ).filter(slot => slot !== undefined);
            return composed(parts.map(slot => layerOf(rom, stage, slot, parts[0])));
        }
    return undefined;
}

interface Sources {
    readonly cartridge: Uint8Array;
    readonly rom: Rom;
    readonly rooms: readonly Room[];
    readonly bosses: ReadonlyMap<string, Picture>;
    readonly enemies: ReadonlyMap<string, Picture>;
}

export function portraits({ cartridge, rom, rooms, bosses, enemies }: Sources): AssetOutput[] {
    const standing = drawEnemies(cartridge, rom, rooms, STANDING);
    const drawn: ReadonlyArray<readonly [Portrait, Picture | undefined]> = [
        ...[...STANDING.values()].map(who => [who, standing.get(who)] as const),
        ['leader', bosses.get('ridley')],
        ['brain', bosses.get('mother_brain')],
        ['pirate', enemies.get('pirate-grey')],
        ['ship', drawShip(cartridge, rom, rooms)],
    ];
    return drawn.flatMap(([who, picture]): AssetOutput[] =>
        picture
            ? [
                  {
                      kind: 'image',
                      id: portraitId(who),
                      purpose: 'icon',
                      encoding: { format: 'webp', lossless: true },
                      ...picture,
                  },
              ]
            : [],
    );
}
